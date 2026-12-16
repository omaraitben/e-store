import { NextResponse } from "next/server";

import { sheetsConfigured } from "@/lib/env";
import { listCategories, listProducts } from "@/lib/store";

export async function GET() {
  try {
    const [products, categories] = await Promise.all([
      listProducts(),
      listCategories(),
    ]);
    return NextResponse.json({
      ok: true,
      backend: sheetsConfigured ? "google-sheets" : "local-fallback (private/store.json)",
      products: products.length,
      categories: categories.length,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        backend: sheetsConfigured ? "google-sheets" : "local-fallback",
        error: err instanceof Error ? err.message : "unknown error",
      },
      { status: 503 },
    );
  }
}
