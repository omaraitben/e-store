"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { fromCents } from "@/lib/money";
import { createOrder, createReview, updateOrderStatus } from "@/lib/store";

const cartLineSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(999),
});

const checkoutSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().min(5).max(300),
  notes: z.string().trim().max(500).default(""),
  items: z.array(cartLineSchema).min(1),
});

export async function checkoutAction(_prev: unknown, formData: FormData) {
  const user = await requireUser("/checkout");

  let items: unknown;
  try {
    items = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return { error: "Your cart could not be read. Please try again." };
  }

  const parsed = checkoutSchema.safeParse({
    customerName: formData.get("customerName"),
    phone: formData.get("phone"),
    city: formData.get("city"),
    address: formData.get("address"),
    notes: formData.get("notes") ?? "",
    items,
  });
  if (!parsed.success) {
    return { error: "Please fill in all delivery details correctly." };
  }

  let orderId: string;
  try {
    const order = await createOrder({
      customerEmail: user.email,
      customerName: parsed.data.customerName,
      phone: parsed.data.phone,
      city: parsed.data.city,
      address: parsed.data.address,
      notes: parsed.data.notes,
      items: parsed.data.items,
      deliveryFee: fromCents(Math.round(env.DELIVERY_FEE * 100)),
    });
    orderId = order.id;
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : "Could not place your order.",
    };
  }

  revalidatePath("/orders");
  revalidatePath("/products");
  redirect(`/orders/${orderId}?placed=1`);
}

export async function cancelOrderAction(formData: FormData) {
  const user = await requireUser("/orders");
  const id = String(formData.get("orderId") ?? "");
  if (!id) return;
  const { getOrder } = await import("@/lib/store");
  const order = await getOrder(id);
  if (!order) return;
  // Customers can only cancel their own pending orders; admin cancels any.
  if (user.role !== "admin" && order.customerEmail !== user.email) return;
  if (order.status !== "pending") return;
  await updateOrderStatus(id, "cancelled");
  revalidatePath(`/orders/${id}`);
  revalidatePath("/orders");
  revalidatePath("/admin/orders");
}

const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(2).max(120),
  body: z.string().trim().min(5).max(2000),
});

export async function createReviewAction(formData: FormData) {
  const user = await requireUser("/products");
  const parsed = reviewSchema.safeParse({
    productId: formData.get("productId"),
    rating: formData.get("rating"),
    title: formData.get("title"),
    body: formData.get("body"),
  });
  if (!parsed.success) return;
  await createReview({
    productId: parsed.data.productId,
    customerEmail: user.email,
    authorName: user.name,
    rating: parsed.data.rating,
    title: parsed.data.title,
    body: parsed.data.body,
  });
  revalidatePath("/admin/reviews");
}
