/**
 * Google Sheets init (run with `npm run sheets:init`, which loads `.env`
 * via tsx --env-file). There is NO plain Google "API key" — this app
 * authenticates as a service account. Before running:
 *   1. Create a Google Sheet, copy its ID into GOOGLE_SHEET_ID (.env).
 *   2. Create a service account, download its JSON key.
 *   3. Share the sheet with the service account email (Editor).
 *   4. Set GOOGLE_CREDENTIALS_JSON (or email+key vars) in .env.
 *
 * What it does (idempotent — safe to re-run, never duplicates by id):
 *   1. Creates the Products / Categories / Orders / Reviews tabs if missing
 *      (a new sheet only has "Sheet1"), then writes each tab's header row.
 *   2. Seeds any missing demo categories and demo products
 *      (`src/lib/demo-data.ts`).
 *
 * Flags:
 *   --products-only   Only ensure the Products tab/header and seed products.
 *
 * Aliases: `npm run sheets:setup`, `npm run products:init`.
 * To add your own products afterwards: edit them directly in the sheet,
 * or use the admin UI (/admin/products/new — admin only, see secrets.txt).
 * There is no user registration: only the two test accounts in
 * `private/users.json` exist.
 */
import { env, googleServiceAccount, sheetsConfigured } from "../src/lib/env";
import { ensureSheetHeaders, ensureSheetTabs, insertRow } from "../src/lib/sheets";
import { listCategories, listProducts, productRecord } from "../src/lib/store";
import { DEMO_CATEGORIES, DEMO_PRODUCTS } from "../src/lib/demo-data";

const productsOnly = process.argv.includes("--products-only");

function assertConfigured() {
  if (sheetsConfigured) return;
  const missing: string[] = [];
  if (!env.GOOGLE_SHEET_ID) missing.push("GOOGLE_SHEET_ID");
  if (!googleServiceAccount()) {
    if (env.GOOGLE_SERVICE_ACCOUNT_EMAIL && !env.GOOGLE_PRIVATE_KEY)
      missing.push("GOOGLE_PRIVATE_KEY (service account email is set, but no key exists yet — create a JSON key for it in Google Cloud Console)");
    else if (env.GOOGLE_PRIVATE_KEY && !env.GOOGLE_SERVICE_ACCOUNT_EMAIL)
      missing.push("GOOGLE_SERVICE_ACCOUNT_EMAIL");
    else
      missing.push("GOOGLE_CREDENTIALS_JSON (or GOOGLE_SERVICE_ACCOUNT_EMAIL + GOOGLE_PRIVATE_KEY)");
  }
  console.error(
    `Google Sheets is not configured yet. Missing in .env: ${missing.join(", ")}.\n` +
      "1. Create a Google Sheet -> GOOGLE_SHEET_ID is the id in its URL\n" +
      "   (https://docs.google.com/spreadsheets/d/<GOOGLE_SHEET_ID>/edit).\n" +
      "2. Create a service account, download its JSON key, share the sheet\n" +
      "   with the service account email as Editor.\n" +
      "3. Paste the whole key JSON (one line) into GOOGLE_CREDENTIALS_JSON,\n" +
      "   or set GOOGLE_SERVICE_ACCOUNT_EMAIL + GOOGLE_PRIVATE_KEY. See .env.example.\n" +
      "Until then the app falls back to private/store.json (local dev only).",
  );
  process.exit(1);
}

async function main() {
  assertConfigured();
  console.log(`Using sheet: ${env.GOOGLE_SHEET_ID}`);

  // 1. Tabs + headers (Products only with --products-only).
  const created = await ensureSheetTabs(productsOnly ? ["Products"] : undefined);
  if (created.length)
    console.log(`Created tab(s): ${created.join(", ")}.`);
  await ensureSheetHeaders(productsOnly ? ["Products"] : undefined);
  console.log(
    productsOnly
      ? "Products header ensured."
      : "Headers ensured for Products, Categories, Orders, Reviews.",
  );

  // 2. Seed missing demo categories (full init only — products reference
  //    categorySlug as a plain string, so products-only works without them).
  if (!productsOnly) {
    const existingIds = new Set((await listCategories()).map((c) => c.id));
    const missing = DEMO_CATEGORIES.filter((c) => !existingIds.has(c.id));
    for (const c of missing) await insertRow("Categories", c);
    console.log(
      `Categories: seeded ${missing.length}, already present ${DEMO_CATEGORIES.length - missing.length}.`,
    );
  }

  // 3. Seed missing demo products (by id — re-running never duplicates).
  const existingIds = new Set((await listProducts()).map((p) => p.id));
  const missing = DEMO_PRODUCTS.filter((p) => !existingIds.has(p.id));
  for (const p of missing) await insertRow("Products", productRecord(p));
  console.log(
    `Products: seeded ${missing.length}, already present ${DEMO_PRODUCTS.length - missing.length}.`,
  );

  console.log("Done. Start the app with: npm run dev");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
