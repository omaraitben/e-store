/**
 * Typed store API on top of the Google Sheets backend (`sheets.ts`, with a
 * local JSON fallback for development).
 * Server-only. The single admin is also the seller: every product
 * belongs to the one store, there is no per-seller isolation anymore.
 */
import { slugify } from "@/lib/slug";
import {
  deleteRowById,
  insertRow,
  listRows,
  updateRowById,
  type RowRecord,
} from "@/lib/sheets";
import type {
  Category,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Review,
} from "@/lib/types";
import { fromCents, toCents } from "@/lib/money";

const bool = (v: string | undefined) => v === "true" || v === "1";

function toProduct(r: RowRecord): Product {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description ?? "",
    price: r.price || "0.00",
    compareAtPrice: r.compareAtPrice ? r.compareAtPrice : null,
    categorySlug: r.categorySlug ?? "",
    imageUrl: r.imageUrl ?? "",
    stock: Number.parseInt(r.stock ?? "0", 10) || 0,
    active: bool(r.active),
    createdAt: r.createdAt ?? "",
  };
}

function toCategory(r: RowRecord): Category {
  return { id: r.id, slug: r.slug, name: r.name };
}

function toOrder(r: RowRecord): Order {
  let items: OrderItem[] = [];
  try {
    items = JSON.parse(r.items || "[]") as OrderItem[];
  } catch {
    items = [];
  }
  return {
    id: r.id,
    customerEmail: r.customerEmail,
    customerName: r.customerName,
    phone: r.phone,
    city: r.city,
    address: r.address,
    notes: r.notes ?? "",
    status: (r.status as OrderStatus) || "pending",
    subtotal: r.subtotal || "0.00",
    deliveryFee: r.deliveryFee || "0.00",
    total: r.total || "0.00",
    items,
    createdAt: r.createdAt ?? "",
    updatedAt: r.updatedAt ?? "",
  };
}

function toReview(r: RowRecord): Review {
  return {
    id: r.id,
    productId: r.productId,
    customerEmail: r.customerEmail,
    authorName: r.authorName,
    rating: Number.parseInt(r.rating ?? "0", 10) || 0,
    title: r.title ?? "",
    body: r.body ?? "",
    approved: bool(r.approved),
    createdAt: r.createdAt ?? "",
  };
}

export const productRecord = (p: Product): RowRecord => ({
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
});

const orderRecord = (o: Order): RowRecord => ({
  id: o.id,
  customerEmail: o.customerEmail,
  customerName: o.customerName,
  phone: o.phone,
  city: o.city,
  address: o.address,
  notes: o.notes,
  status: o.status,
  subtotal: o.subtotal,
  deliveryFee: o.deliveryFee,
  total: o.total,
  items: JSON.stringify(o.items),
  createdAt: o.createdAt,
  updatedAt: o.updatedAt,
});

/* ---------------- Products ---------------- */

export async function listProducts(opts?: {
  activeOnly?: boolean;
  categorySlug?: string;
  query?: string;
}): Promise<Product[]> {
  const rows = await listRows("Products");
  let products = rows.map(toProduct);
  if (opts?.activeOnly) products = products.filter((p) => p.active);
  if (opts?.categorySlug)
    products = products.filter((p) => p.categorySlug === opts.categorySlug);
  if (opts?.query) {
    const q = opts.query.toLowerCase();
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q),
    );
  }
  return products.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const all = await listRows("Products");
  const found = all.map(toProduct).find((p) => p.slug === slug);
  return found ?? null;
}

export async function createProduct(
  input: Omit<Product, "id" | "slug" | "createdAt"> & { slug?: string },
): Promise<Product> {
  const existing = (await listRows("Products")).map(toProduct);
  let slug = slugify(input.slug || input.name) || "product";
  if (existing.some((p) => p.slug === slug)) {
    slug = `${slug}-${Math.floor(Math.random() * 9000 + 1000)}`;
  }
  const product: Product = {
    ...input,
    id: crypto.randomUUID(),
    slug,
    createdAt: new Date().toISOString(),
  };
  await insertRow("Products", productRecord(product));
  return product;
}

export async function updateProduct(product: Product): Promise<void> {
  await updateRowById("Products", productRecord(product));
}

export async function deleteProduct(id: string): Promise<void> {
  await deleteRowById("Products", id);
}

/* ---------------- Categories ---------------- */

export async function listCategories(): Promise<Category[]> {
  const rows = await listRows("Categories");
  return rows.map(toCategory).sort((a, b) => a.name.localeCompare(b.name));
}

export async function createCategory(name: string): Promise<Category> {
  const slug = slugify(name) || "category";
  const category: Category = { id: crypto.randomUUID(), slug, name };
  await insertRow("Categories", category);
  return category;
}

export async function deleteCategory(id: string): Promise<void> {
  await deleteRowById("Categories", id);
}

/* ---------------- Orders ---------------- */

export type NewOrderInput = {
  customerEmail: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  notes: string;
  items: { productId: string; quantity: number }[];
  deliveryFee: string;
};

/**
 * Prices and stock are always re-read from the store — client-supplied
 * prices are never trusted. Stock is decremented per item.
 */
export async function createOrder(input: NewOrderInput): Promise<Order> {
  const products = (await listRows("Products")).map(toProduct);
  const items: OrderItem[] = [];
  let subtotalCents = 0;

  for (const line of input.items) {
    const product = products.find((p) => p.id === line.productId && p.active);
    if (!product) throw new Error("A product in your cart is no longer available");
    if (line.quantity < 1 || line.quantity > product.stock) {
      throw new Error(`Only ${product.stock} x "${product.name}" available`);
    }
    const lineCents = toCents(product.price) * line.quantity;
    subtotalCents += lineCents;
    items.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity: line.quantity,
      lineTotal: fromCents(lineCents),
    });
  }

  const now = new Date().toISOString();
  const order: Order = {
    id: crypto.randomUUID(),
    customerEmail: input.customerEmail,
    customerName: input.customerName,
    phone: input.phone,
    city: input.city,
    address: input.address,
    notes: input.notes,
    status: "pending",
    subtotal: fromCents(subtotalCents),
    deliveryFee: input.deliveryFee,
    total: fromCents(subtotalCents + toCents(input.deliveryFee)),
    items,
    createdAt: now,
    updatedAt: now,
  };
  await insertRow("Orders", orderRecord(order));

  for (const item of items) {
    const product = products.find((p) => p.id === item.productId)!;
    await updateProduct({ ...product, stock: product.stock - item.quantity });
  }
  return order;
}

export async function listOrders(customerEmail?: string): Promise<Order[]> {
  const rows = await listRows("Orders");
  let orders = rows.map(toOrder);
  if (customerEmail)
    orders = orders.filter((o) => o.customerEmail === customerEmail);
  return orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getOrder(id: string): Promise<Order | null> {
  const rows = await listRows("Orders");
  return rows.map(toOrder).find((o) => o.id === id) ?? null;
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus,
): Promise<void> {
  const order = await getOrder(id);
  if (!order) throw new Error("Order not found");
  await updateRowById("Orders", {
    ...orderRecord(order),
    status,
    updatedAt: new Date().toISOString(),
  });
}

/* ---------------- Reviews ---------------- */

export async function listReviews(
  productId?: string,
  approvedOnly = false,
): Promise<Review[]> {
  const rows = await listRows("Reviews");
  let reviews = rows.map(toReview);
  if (productId) reviews = reviews.filter((r) => r.productId === productId);
  if (approvedOnly) reviews = reviews.filter((r) => r.approved);
  return reviews.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createReview(input: {
  productId: string;
  customerEmail: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
}): Promise<Review> {
  const review: Review = {
    ...input,
    id: crypto.randomUUID(),
    approved: false,
    createdAt: new Date().toISOString(),
  };
  await insertRow("Reviews", {
    id: review.id,
    productId: review.productId,
    customerEmail: review.customerEmail,
    authorName: review.authorName,
    rating: String(review.rating),
    title: review.title,
    body: review.body,
    approved: "false",
    createdAt: review.createdAt,
  });
  return review;
}

export async function setReviewApproved(
  id: string,
  approved: boolean,
): Promise<void> {
  const rows = await listRows("Reviews");
  const found = rows.map(toReview).find((r) => r.id === id);
  if (!found) return;
  await updateRowById("Reviews", {
    id: found.id,
    productId: found.productId,
    customerEmail: found.customerEmail,
    authorName: found.authorName,
    rating: String(found.rating),
    title: found.title,
    body: found.body,
    approved: String(approved),
    createdAt: found.createdAt,
  });
}

export async function deleteReview(id: string): Promise<void> {
  await deleteRowById("Reviews", id);
}
