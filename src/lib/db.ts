/**
 * Server-only local JSON data store.
 *
 * Every table (Products, Categories, Orders, Reviews) is an array of flat
 * string records persisted in `private/store.json`. That folder lives
 * outside `public/` and `src/`, is read only through Node's `fs` here, and
 * the browser cannot reach it (`GET /private/store.json` → 404).
 *
 * This module uses Node APIs, so it can never be bundled into a Client
 * Component. The file is created with the demo catalog on first use and can
 * be edited by hand; writes are serialized and atomic (temp file + rename).
 */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import { DEMO_CATEGORIES, DEMO_PRODUCTS } from "@/lib/demo-data";

export const TABLES = ["Products", "Categories", "Orders", "Reviews"] as const;
export type TableName = (typeof TABLES)[number];
export type RowRecord = Record<string, string>;
export type StoreData = Record<TableName, RowRecord[]>;

const PRIVATE_DIR = path.join(process.cwd(), "private");
const STORE_FILE = path.join(PRIVATE_DIR, "store.json");

/* ---------------- Seed + normalization ---------------- */

function seedStore(): StoreData {
  return {
    Products: DEMO_PRODUCTS.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      price: p.price,
      compareAtPrice: p.compareAtPrice ?? "",
      categorySlug: p.categorySlug,
      imageUrl: p.imageUrl,
      stock: String(p.stock),
      active: String(p.active),
      createdAt: p.createdAt,
    })),
    Categories: DEMO_CATEGORIES.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
    })),
    Orders: [],
    Reviews: [],
  };
}

function normalizeRows(rows: unknown): RowRecord[] {
  if (!Array.isArray(rows)) return [];
  const out: RowRecord[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object" || Array.isArray(row)) continue;
    const rec: RowRecord = {};
    for (const [key, value] of Object.entries(row)) {
      rec[key] = value == null ? "" : String(value);
    }
    out.push(rec);
  }
  return out;
}

/* ---------------- File I/O ---------------- */

let writeQueue: Promise<unknown> = Promise.resolve();

/** Serialize read-modify-write cycles so concurrent requests never interleave. */
function serialize<T>(fn: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(fn, fn);
  writeQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

async function writeStore(data: StoreData): Promise<void> {
  await mkdir(PRIVATE_DIR, { recursive: true });
  const tmp = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await rename(tmp, STORE_FILE);
}

async function readStore(): Promise<StoreData> {
  let raw: string;
  try {
    raw = await readFile(STORE_FILE, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    const seeded = seedStore();
    await writeStore(seeded);
    return seeded;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("private/store.json contains invalid JSON");
  }
  const source = (
    parsed && typeof parsed === "object" ? parsed : {}
  ) as Record<string, unknown>;
  const data = {} as StoreData;
  for (const table of TABLES) data[table] = normalizeRows(source[table]);
  return data;
}

async function mutate<T>(fn: (data: StoreData) => T): Promise<T> {
  return serialize(async () => {
    const data = await readStore();
    const result = fn(data);
    await writeStore(data);
    return result;
  });
}

/* ---------------- Table operations ---------------- */

export async function listRows(table: TableName): Promise<RowRecord[]> {
  const data = await readStore();
  return (data[table] ?? []).map((rec) => ({ ...rec }));
}

export async function insertRow(
  table: TableName,
  rec: RowRecord,
): Promise<void> {
  await mutate((data) => {
    data[table].push({ ...rec });
  });
}

export async function updateRowById(
  table: TableName,
  rec: RowRecord,
): Promise<void> {
  await mutate((data) => {
    const idx = data[table].findIndex((r) => r.id === rec.id);
    if (idx === -1) throw new Error(`${table} row ${rec.id} not found`);
    data[table][idx] = { ...rec };
  });
}

export async function deleteRowById(
  table: TableName,
  id: string,
): Promise<void> {
  await mutate((data) => {
    data[table] = data[table].filter((r) => r.id !== id);
  });
}

/**
 * Create `private/store.json` with the demo catalog if it does not exist.
 * Returns true when the file was created. Never touches an existing file.
 */
export async function ensureStore(): Promise<boolean> {
  return serialize(async () => {
    try {
      await readFile(STORE_FILE, "utf8");
      return false;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
      await writeStore(seedStore());
      return true;
    }
  });
}
