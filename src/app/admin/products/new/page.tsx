import { createProductAction } from "@/app/actions/admin";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader } from "@/components/ui/primitives";
import { listCategories } from "@/lib/store";

export const metadata = { title: "New product" };

export default async function NewProductPage() {
  const categories = await listCategories();
  return (
    <div>
      <PageHeader title="New product" description="The product is appended to the Google Sheet." />
      <div className="mt-6">
        <ProductForm action={createProductAction} categories={categories} />
      </div>
    </div>
  );
}
