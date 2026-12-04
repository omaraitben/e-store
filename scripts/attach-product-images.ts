import { readdir } from "node:fs/promises";
import path from "node:path";

import { and, eq } from "drizzle-orm";

import { db } from "../src/lib/db";
import { productImages, products } from "../src/lib/db/schema";

const IMAGES_DIR = path.join(process.cwd(), "public/products");
const PLACEHOLDER_IMAGE_URL = "/product-placeholder.svg";

/** Strip the last extension from a file name. */
function baseName(fileName: string): string {
  return fileName.replace(/\.[^./]+$/, "");
}

/** Collapse whitespace/casing so file names match product names regardless of
 *  spacing or capitalization. */
function normalize(label: string): string {
  return label.replace(/\s+/g, " ").trim().toLowerCase();
}

/** A browser-usable public URL cannot contain control characters (e.g. the
 *  embedded newline in "Ceramic Pour-Over Coffee Set\n.jpeg"). Files failing
 *  this check are reported instead of stored as broken imageUrl values. */
function isUrlSafe(fileName: string): boolean {
  return /^[\x20-\x7E]*$/.test(fileName);
}

async function main() {
  console.log("Scanning public/products for image files...");
  const files = (await readdir(IMAGES_DIR)).filter(
    (file) => !file.startsWith("."),
  );

  const byProductName = new Map<string, string>();
  const unsafeFiles: string[] = [];
  const duplicateFiles: string[] = [];
  for (const file of files) {
    if (!isUrlSafe(file)) {
      unsafeFiles.push(file);
      continue;
    }
    const name = normalize(baseName(file));
    if (byProductName.has(name)) {
      duplicateFiles.push(file);
      continue;
    }
    byProductName.set(name, file);
  }

  const allProducts = await db.select().from(products);
  const matchedFiles = new Set<string>();

  let attached = 0;
  let noMatchingImage = 0;
  let alreadyHasImage = 0;

  for (const product of allProducts) {
    const file = byProductName.get(normalize(product.name));
    if (!file) {
      noMatchingImage++;
      continue;
    }

    matchedFiles.add(file);

    const existing = await db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, product.id));

    // Never clobber images a seller already uploaded.
    const hasRealImage = existing.some(
      (image) => image.imageUrl !== PLACEHOLDER_IMAGE_URL,
    );
    if (hasRealImage) {
      alreadyHasImage++;
      continue;
    }

    // Replace seed placeholder rows with the real product image.
    await db
      .delete(productImages)
      .where(
        and(
          eq(productImages.productId, product.id),
          eq(productImages.imageUrl, PLACEHOLDER_IMAGE_URL),
        ),
      );

    await db.insert(productImages).values({
      productId: product.id,
      imageUrl: `/products/${file}`,
      position: 0,
      isPrimary: true,
    });

    attached++;
    console.log(`  ${product.name} → /products/${file}`);
  }

  const unmatchedFiles = files.filter(
    (file) =>
      !unsafeFiles.includes(file) &&
      !duplicateFiles.includes(file) &&
      !matchedFiles.has(file),
  );

  console.log("\nAttach product images complete:");
  console.log(`  images attached   : ${attached}`);
  console.log(`  already had image : ${alreadyHasImage}`);
  console.log(`  no image file     : ${noMatchingImage}`);
  console.log(`  unsafe names (skipped): ${unsafeFiles.length}`);
  for (const file of unsafeFiles) {
    console.log(`    - "${file}"  (rename to remove control characters)`);
  }
  console.log(`  duplicate names   : ${duplicateFiles.length}`);
  for (const file of duplicateFiles) {
    console.log(`    - "${file}"`);
  }
  console.log(`  no matching product: ${unmatchedFiles.length}`);
  for (const file of unmatchedFiles) {
    console.log(`    - "${file}"`);
  }

  const count = await db
    .select({ count: productImages.id })
    .from(productImages);
  console.log(`\nTotal product_images rows: ${count.length}`);
}

main().catch(async (error) => {
  console.error(error);
  process.exit(1);
});
