export type Role = "admin" | "customer";

export type Category = {
  id: string;
  slug: string;
  name: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  /** Unit price as decimal string, e.g. "899.00" */
  price: string;
  compareAtPrice: string | null;
  categorySlug: string;
  imageUrl: string;
  stock: number;
  active: boolean;
  createdAt: string;
};

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
];

export type OrderItem = {
  productId: string;
  name: string;
  price: string;
  quantity: number;
  lineTotal: string;
};

export type Order = {
  id: string;
  customerEmail: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  notes: string;
  status: OrderStatus;
  subtotal: string;
  deliveryFee: string;
  total: string;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
};

export type Review = {
  id: string;
  productId: string;
  customerEmail: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  approved: boolean;
  createdAt: string;
};

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  price: string;
  imageUrl: string;
  quantity: number;
};
