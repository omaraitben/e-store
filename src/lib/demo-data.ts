import type { Category, Product } from "@/lib/types";

/** Demo catalog used for the local fallback store and `npm run sheets:setup`. */
export const DEMO_CATEGORIES: Category[] = [
  { id: "cat-electronics", slug: "electronics", name: "Electronics" },
  { id: "cat-fashion", slug: "fashion", name: "Fashion" },
  { id: "cat-home-living", slug: "home-living", name: "Home & Living" },
  { id: "cat-beauty", slug: "beauty", name: "Beauty" },
  { id: "cat-sports", slug: "sports", name: "Sports" },
  { id: "cat-books", slug: "books", name: "Books" },
];

const img = (file: string) => `/products/${encodeURIComponent(file)}`;
const now = "2026-01-01T00:00:00.000Z";

export const DEMO_PRODUCTS: Product[] = [
  {
    id: "prod-headphones",
    slug: "wireless-noise-cancelling-headphones",
    name: "Wireless Noise-Cancelling Headphones",
    description:
      "Over-ear headphones with active noise cancellation, 30-hour battery life and a comfortable memory-foam fit.",
    price: "899.00",
    compareAtPrice: "1099.00",
    categorySlug: "electronics",
    imageUrl: img("Wireless Noise-Cancelling Headphones.jpeg"),
    stock: 45,
    active: true,
    createdAt: now,
  },
  {
    id: "prod-watch",
    slug: "smart-fitness-watch",
    name: "Smart Fitness Watch",
    description:
      "Track workouts, heart rate and sleep with a bright always-on display and seven-day battery life.",
    price: "649.00",
    compareAtPrice: null,
    categorySlug: "electronics",
    imageUrl: img("Smart Fitness Watch.jpeg"),
    stock: 27,
    active: true,
    createdAt: now,
  },
  {
    id: "prod-tshirt",
    slug: "classic-cotton-t-shirt",
    name: "Classic Cotton T-Shirt",
    description:
      "Soft 100% organic cotton t-shirt with a relaxed fit. A wardrobe staple that gets better with every wash.",
    price: "129.00",
    compareAtPrice: "169.00",
    categorySlug: "fashion",
    imageUrl: img("Classic Cotton T-Shirt.jpeg"),
    stock: 145,
    active: true,
    createdAt: now,
  },
  {
    id: "prod-bag",
    slug: "leather-crossbody-bag",
    name: "Leather Crossbody Bag",
    description:
      "Handcrafted full-grain leather bag with an adjustable strap and suede-lined interior.",
    price: "459.00",
    compareAtPrice: null,
    categorySlug: "fashion",
    imageUrl: img("Leather Crossbody Bag.jpeg"),
    stock: 12,
    active: true,
    createdAt: now,
  },
  {
    id: "prod-coffee",
    slug: "ceramic-pour-over-coffee-set",
    name: "Ceramic Pour-Over Coffee Set",
    description:
      "Matte ceramic dripper and carafe set for a clean, balanced cup of coffee every morning.",
    price: "349.00",
    compareAtPrice: null,
    categorySlug: "home-living",
    imageUrl: img("Ceramic Pour-Over Coffee Set.jpeg"),
    stock: 18,
    active: true,
    createdAt: now,
  },
  {
    id: "prod-lamp",
    slug: "minimalist-desk-lamp",
    name: "Minimalist Desk Lamp",
    description:
      "Adjustable LED desk lamp with three colour temperatures and a touch dimmer.",
    price: "279.00",
    compareAtPrice: "329.00",
    categorySlug: "home-living",
    imageUrl: img("Minimalist Desk Lamp.jpeg"),
    stock: 22,
    active: true,
    createdAt: now,
  },
  {
    id: "prod-serum",
    slug: "hydrating-face-serum",
    name: "Hydrating Face Serum",
    description:
      "Lightweight hyaluronic acid serum that plumps and hydrates without a greasy finish.",
    price: "189.00",
    compareAtPrice: null,
    categorySlug: "beauty",
    imageUrl: img("Hydrating Face Serum.jpeg"),
    stock: 30,
    active: true,
    createdAt: now,
  },
  {
    id: "prod-yoga",
    slug: "yoga-mat-pro",
    name: "Yoga Mat Pro",
    description:
      "Non-slip 6mm yoga mat made from natural rubber with excellent grip and cushioning.",
    price: "219.00",
    compareAtPrice: null,
    categorySlug: "sports",
    imageUrl: img("Yoga Mat Pro.webp"),
    stock: 20,
    active: true,
    createdAt: now,
  },
  {
    id: "prod-shoes",
    slug: "running-shoes",
    name: "Running Shoes",
    description:
      "Responsive everyday running shoes with a breathable knit upper and durable rubber outsole.",
    price: "799.00",
    compareAtPrice: "949.00",
    categorySlug: "sports",
    imageUrl: img("Running Shoes.jpeg"),
    stock: 16,
    active: true,
    createdAt: now,
  },
  {
    id: "prod-book",
    slug: "the-art-of-calm",
    name: "The Art of Calm",
    description:
      "A practical guide to slowing down, building focus and finding calm in a busy world.",
    price: "149.00",
    compareAtPrice: null,
    categorySlug: "books",
    imageUrl: img("The Art of Calm.jpeg"),
    stock: 25,
    active: true,
    createdAt: now,
  },
];
