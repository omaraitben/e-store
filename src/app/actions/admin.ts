"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/slug";
import {
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  deleteReview,
  listProducts,
  setReviewApproved,
  updateOrderStatus,
  updateProduct,
} from "@/lib/store";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/types";

const priceSchema = z
  .string()
  .regex(/^\d+(\.\d{1,2})?$/, "Invalid price")
  .transform((v) => Number(v).toFixed(2));

const productSchema = z.object({
  name: z.string().trim().min(2).max(200),
  description: z.string().trim().max(5000).default(""),
  price: priceSchema,
  compareAtPrice: z
    .string()
    .regex(/^\d*(\.\d{1,2})?$/)
    .optional()
    .transform((v) => (v ? Number(v).toFixed(2) : null)),
  categorySlug: z.string().trim().min(1),
  imageUrl: z.string().trim().max(2000).default(""),
  stock: z.coerce.number().int().min(0).max(1_000_000),
  active: z.literal("on").optional(),
});

function parseProduct(formData: FormData) {
  return productSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    price: formData.get("price"),
    compareAtPrice: formData.get("compareAtPrice") ?? "",
    categorySlug: formData.get("categorySlug"),
    imageUrl: formData.get("imageUrl") ?? "",
    stock: formData.get("stock"),
    active: formData.get("active") ?? undefined,
  });
}

export async function createProductAction(formData: FormData) {
  await requireAdmin();
  const parsed = parseProduct(formData);
  if (!parsed.success) redirect("/admin/products/new?error=1");
  const d = parsed.data;
  const product = await createProduct({
    name: d.name,
    description: d.description,
    price: d.price,
    compareAtPrice: d.compareAtPrice ?? null,
    categorySlug: d.categorySlug,
    imageUrl: d.imageUrl,
    stock: d.stock,
    active: Boolean(d.active),
  });
  revalidatePath("/admin/products");
  revalidatePath("/products");
  redirect(`/admin/products/${product.id}/edit?saved=1`);
}

export async function updateProductAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const parsed = parseProduct(formData);
  const products = await listProducts();
  const existing = products.find((p) => p.id === id);
  if (!existing || !parsed.success) redirect("/admin/products?error=1");
  const d = parsed.data!;
  await updateProduct({
    ...existing,
    name: d.name,
    slug: slugify(d.name) || existing.slug,
    description: d.description,
    price: d.price,
    compareAtPrice: d.compareAtPrice ?? null,
    categorySlug: d.categorySlug,
    imageUrl: d.imageUrl,
    stock: d.stock,
    active: Boolean(d.active),
  });
  revalidatePath("/admin/products");
  revalidatePath("/products");
  redirect(`/admin/products/${id}/edit?saved=1`);
}

export async function deleteProductAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id) await deleteProduct(id);
  revalidatePath("/admin/products");
  revalidatePath("/products");
}

export async function createCategoryAction(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (name.length >= 2) await createCategory(name);
  revalidatePath("/admin/categories");
  revalidatePath("/categories");
}

export async function deleteCategoryAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id) await deleteCategory(id);
  revalidatePath("/admin/categories");
  revalidatePath("/categories");
}

export async function updateOrderStatusAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("orderId") ?? "");
  const status = String(formData.get("status") ?? "") as OrderStatus;
  if (id && ORDER_STATUSES.includes(status)) {
    await updateOrderStatus(id, status);
  }
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/admin/orders");
  revalidatePath(`/orders/${id}`);
}

export async function moderateReviewAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("reviewId") ?? "");
  const action = String(formData.get("action") ?? "");
  if (!id) return;
  if (action === "approve") await setReviewApproved(id, true);
  if (action === "reject") await setReviewApproved(id, false);
  if (action === "delete") await deleteReview(id);
  revalidatePath("/admin/reviews");
}
