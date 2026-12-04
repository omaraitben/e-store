import type { Metadata } from "next";
import Link from "next/link";

import { requireActiveSeller } from "@/lib/auth/guards";
import { listCategories } from "@/lib/catalog";
import { ProductForm } from "@/components/seller/product-form";
import { PageHeader } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "New product" };

export default async function NewSellerProductPage() {
  await requireActiveSeller();
  const categories = await listCategories();

  return (
    <div className="space-y-5">
      <div>
        <Link href="/seller/products" className="text-sm font-medium text-teal-700 hover:text-teal-800">
          ← Back to products
        </Link>
      </div>
      <PageHeader
        title="New product"
        description="Add product details, categories, variants and images."
      />
      <ProductForm
        categories={categories.map((category) => ({
          id: category.id,
          name: category.name,
        }))}
        submitLabel="Create product"
      />
    </div>
  );
}
