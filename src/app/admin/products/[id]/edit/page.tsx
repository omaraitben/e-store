import { notFound } from "next/navigation";

import { updateProductAction } from "@/app/actions/admin";
import { ProductForm } from "@/components/admin/product-form";
import { Alert, PageHeader } from "@/components/ui/primitives";
import { listCategories, listProducts } from "@/lib/store";

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const { saved } = await searchParams;
  const [products, categories] = await Promise.all([
    listProducts(),
    listCategories(),
  ]);
  const product = products.find((p) => p.id === id);
  if (!product) notFound();

  return (
    <div>
      <PageHeader title="Edit product" description={product.name} />
      {saved ? (
        <div className="mt-4 max-w-2xl">
          <Alert tone="success">Product saved.</Alert>
        </div>
      ) : null}
      <div className="mt-6">
        <ProductForm
          action={updateProductAction}
          categories={categories}
          product={product}
        />
      </div>
    </div>
  );
}
