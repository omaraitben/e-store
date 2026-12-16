/**
 * Server-only data backend.
 *
 * Primary: Google Sheets (one tab per table, row 1 = headers).
 * Fallback (no GOOGLE_* env configured, local dev only):
 * `private/store.json`, seeded with the demo catalog.
 *
 * This module uses Node APIs (fs/crypto) so it can never be bundled
 * into a Client Component — the client cannot reach it or its data file.
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { SignJWT, importPKCS8 } from "jose";

import { DEMO_CATEGORIES, DEMO_PRODUCTS } from "@/lib/demo-data";
import { env, googleServiceAccount, sheetsConfigured } from "@/lib/env";

export { sheetsConfigured };

export const TABS = {
  Products: [
    "id", "slug", "name", "description", "price", "compareAtPrice",
    "categorySlug", "imageUrl", "stock", "active", "createdAt",
  ],
  Categories: ["id", "slug", "name"],
  Orders: [
    "id", "customerEmail", "customerName", "phone", "city", "address",
    "notes", "status", "subtotal", "deliveryFee", "total", "items",
    "createdAt", "updatedAt",
  ],
  Reviews: [
    "id", "productId", "customerEmail", "authorName", "rating", "title",
    "body", "approved", "createdAt",
  ],
} as const;

export type TabName = keyof typeof TABS;
export type RowRecord = Record<string, string>;

const STORE_FILE = path.join(process.cwd(), "private", "store.json");
const TMP_STORE_FILE = path.join(tmpdir(), "estore", "store.json");
let writableStoreFile: string | null = null;

function toRow(tab: TabName, rec: RowRecord): string[] {
  return TABS[tab].map((h) => rec[h] ?? "");
}

function seedLocalStore(): Record<TabName, string[][]> {
  return {
    Products: [
      [...TABS.Products],
      ...DEMO_PRODUCTS.map((p) =>
        toRow("Products", p as unknown as RowRecord),
      ),
    ],
    Categories: [
      [...TABS.Categories],
      ...DEMO_CATEGORIES.map((c) => toRow("Categories", c)),
    ],
    Orders: [[...TABS.Orders]],
    Reviews: [[...TABS.Reviews]],
  };
}

function isReadOnlyFsError(err: unknown): boolean {
  const code = (err as NodeJS.ErrnoException | null)?.code;
  return code === "EROFS" || code === "EACCES" || code === "EPERM";
}

async function writeStoreFile(
  file: string,
  data: Record<TabName, string[][]>,
) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(data, null, 2), "utf8");
}

async function loadLocal(): Promise<Record<TabName, string[][]>> {
  const candidates = writableStoreFile
    ? [writableStoreFile, STORE_FILE]
    : [STORE_FILE, TMP_STORE_FILE];
  for (const file of candidates) {
    try {
      const raw = await readFile(file, "utf8");
      return JSON.parse(raw) as Record<TabName, string[][]>;
    } catch {
      // try next location
    }
  }
  return seedLocalStore();
}

async function saveLocal(data: Record<TabName, string[][]>) {
  const file = writableStoreFile ?? STORE_FILE;
  try {
    await writeStoreFile(file, data);
  } catch (err) {
    if (isReadOnlyFsError(err) && file !== TMP_STORE_FILE) {
      console.warn(
        `Store file at ${file} is read-only; falling back to ${TMP_STORE_FILE}`,
      );
      writableStoreFile = TMP_STORE_FILE;
      await writeStoreFile(TMP_STORE_FILE, data);
      return;
    }
    throw err;
  }
}

/* ---------------- Google Sheets transport ---------------- */

let cachedToken: { token: string; expiresAt: number } | null = null;

async function accessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.token;
  }
  const sa = googleServiceAccount();
  if (!sa) throw new Error("Google service account is not configured");
  const key = await importPKCS8(sa.private_key.replace(/\\n/g, "\n"), "RS256");
  const jwt = await new SignJWT({
    scope: "https://www.googleapis.com/auth/spreadsheets",
  })
    .setProtectedHeader({ alg: "RS256" })
    .setIssuer(sa.client_email)
    .setSubject(sa.client_email)
    .setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(key);

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  if (!res.ok) {
    throw new Error(`Google token exchange failed (${res.status}): ${await res.text()}`);
  }
  const body = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = {
    token: body.access_token,
    expiresAt: Date.now() + body.expires_in * 1000,
  };
  return cachedToken.token;
}

async function sheetsFetch(pathname: string, init?: RequestInit) {
  const token = await accessToken();
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${env.GOOGLE_SHEET_ID}${pathname}`,
    {
      ...init,
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    },
  );
  if (!res.ok) {
    throw new Error(
      `Google Sheets ${init?.method ?? "GET"} ${pathname} failed (${res.status}): ${await res.text()}`,
    );
  }
  return res.status === 204 ? null : res.json();
}

const valuesPath = (range: string) =>
  `/values/${encodeURIComponent(range)}`;

/* ---------------- Table operations ---------------- */

export async function listRows(tab: TabName): Promise<RowRecord[]> {
  let rows: string[][];
  if (sheetsConfigured) {
    const data = (await sheetsFetch(
      `${valuesPath(`${tab}!A:Z`)}?valueRenderOption=UNFORMATTED_VALUE`,
    )) as { values?: unknown[][] } | null;
    rows = (data?.values ?? []) as string[][];
  } else {
    rows = (await loadLocal())[tab] ?? [[...TABS[tab]]];
  }
  const headers = TABS[tab];
  return rows
    .slice(1)
    .filter((r) => r && r[0])
    .map((r) => {
      const rec: RowRecord = {};
      headers.forEach((h, i) => {
        rec[h] = String(r[i] ?? "");
      });
      return rec;
    });
}

export async function insertRow(tab: TabName, rec: RowRecord): Promise<void> {
  const row = toRow(tab, rec);
  if (sheetsConfigured) {
    await sheetsFetch(
      `${valuesPath(`${tab}!A1`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      { method: "POST", body: JSON.stringify({ values: [row] }) },
    );
    return;
  }
  const data = await loadLocal();
  data[tab].push(row);
  await saveLocal(data);
}

export async function updateRowById(
  tab: TabName,
  rec: RowRecord,
): Promise<void> {
  if (sheetsConfigured) {
    const rows = await listRows(tab);
    const idx = rows.findIndex((r) => r.id === rec.id);
    if (idx === -1) throw new Error(`${tab} row ${rec.id} not found`);
    const sheetRow = idx + 2; // header is row 1
    const lastCol = String.fromCharCode(64 + TABS[tab].length);
    await sheetsFetch(
      `${valuesPath(`${tab}!A${sheetRow}:${lastCol}${sheetRow}`)}?valueInputOption=RAW`,
      {
        method: "PUT",
        body: JSON.stringify({
          range: `${tab}!A${sheetRow}:${lastCol}${sheetRow}`,
          values: [toRow(tab, rec)],
        }),
      },
    );
    return;
  }
  const data = await loadLocal();
  const idx = data[tab].findIndex((r, i) => i > 0 && r[0] === rec.id);
  if (idx === -1) throw new Error(`${tab} row ${rec.id} not found`);
  data[tab][idx] = toRow(tab, rec);
  await saveLocal(data);
}

export async function deleteRowById(tab: TabName, id: string): Promise<void> {
  if (sheetsConfigured) {
    const rows = await listRows(tab);
    const idx = rows.findIndex((r) => r.id === id);
    if (idx === -1) return;
    const sheetRow = idx + 2;
    const lastCol = String.fromCharCode(64 + TABS[tab].length);
    await sheetsFetch(
      `${valuesPath(`${tab}!A${sheetRow}:${lastCol}${sheetRow}`)}:clear`,
      { method: "POST", body: "{}" },
    );
    return;
  }
  const data = await loadLocal();
  data[tab] = data[tab].filter((r, i) => i === 0 || r[0] !== id);
  await saveLocal(data);
}

/**
 * Create any missing tabs (Products, Categories, Orders, Reviews).
 * A brand-new Google Sheet only has a default "Sheet1" tab, and reading
 * `Products!A1` on it fails — the tabs must exist before headers/rows.
 * Sheets only; a no-op in local-fallback mode.
 */
export async function ensureSheetTabs(
  only?: TabName[],
): Promise<string[]> {
  if (!sheetsConfigured) return [];
  const meta = (await sheetsFetch("")) as {
    sheets?: { properties?: { title?: string } }[];
  } | null;
  const existing = new Set(
    (meta?.sheets ?? [])
      .map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t)),
  );
  const wanted = only ?? (Object.keys(TABS) as TabName[]);
  const missing = wanted.filter((t) => !existing.has(t));
  if (missing.length === 0) return [];
  await sheetsFetch(":batchUpdate", {
    method: "POST",
    body: JSON.stringify({
      requests: missing.map((title) => ({
        addSheet: { properties: { title } },
      })),
    }),
  });
  return missing;
}

/** Create the header row of every tab when empty. Sheets only. */
export async function ensureSheetHeaders(
  only?: TabName[],
): Promise<void> {
  if (!sheetsConfigured) return;
  await ensureSheetTabs(only);
  const tabs = only ?? (Object.keys(TABS) as TabName[]);
  for (const tab of tabs) {
    const data = (await sheetsFetch(
      valuesPath(`${tab}!A1:${String.fromCharCode(64 + TABS[tab].length)}1`),
    )) as { values?: unknown[][] } | null;
    if (!data?.values?.length) {
      await sheetsFetch(
        `${valuesPath(`${tab}!A1`)}?valueInputOption=RAW`,
        {
          method: "PUT",
          body: JSON.stringify({
            range: `${tab}!A1`,
            values: [[...TABS[tab]]],
          }),
        },
      );
    }
  }
}
