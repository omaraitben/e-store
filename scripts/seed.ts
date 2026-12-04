import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

import { db, sqlClient } from "../src/lib/db";
import {
  carts,
  categories,
  cities,
  coupons,
  paymentMethods,
  permissions,
  productCategories,
  productImages,
  productVariants,
  products,
  rolePermissions,
  roles,
  sellers,
  userRoles,
  users,
} from "../src/lib/db/schema";
import { env } from "../src/lib/env";
import {
  ALL_PERMISSIONS,
  ROLE_DESCRIPTIONS,
  ROLE_NAMES,
  ROLE_PERMISSIONS,
  type RoleName,
} from "../src/lib/permissions";

type SeedVariant = {
  sku: string;
  attributes: Record<string, string>;
  priceOverride?: string;
  stockQuantity: number;
};

type SeedProduct = {
  name: string;
  slug: string;
  description: string;
  basePrice: string;
  category: string;
  image: string;
  featured?: boolean;
  variants: SeedVariant[];
};

const CATEGORY_SEED = [
  { name: "Electronics", slug: "electronics", description: "Devices and gadgets" },
  { name: "Fashion", slug: "fashion", description: "Clothing and accessories" },
  { name: "Home & Living", slug: "home-living", description: "Home essentials and decor" },
  { name: "Beauty", slug: "beauty", description: "Skincare and cosmetics" },
  { name: "Sports", slug: "sports", description: "Fitness and outdoor gear" },
  { name: "Books", slug: "books", description: "Books and stationery" },
];

const CITY_SEED = [
  { name: "Casablanca", deliveryFee: "30.00" },
  { name: "Rabat", deliveryFee: "35.00" },
  { name: "Marrakech", deliveryFee: "40.00" },
  { name: "Fes", deliveryFee: "45.00" },
  { name: "Tangier", deliveryFee: "40.00" },
  { name: "Agadir", deliveryFee: "50.00" },
];

const PRODUCT_SEED: SeedProduct[] = [
  {
    name: "Wireless Noise-Cancelling Headphones",
    slug: "wireless-noise-cancelling-headphones",
    description:
      "Over-ear headphones with active noise cancellation, 30-hour battery life and a comfortable memory-foam fit.",
    basePrice: "899.00",
    category: "electronics",
    image: "Wireless Noise-Cancelling Headphones.jpeg",
    featured: true,
    variants: [
      { sku: "HP-NC-BLK", attributes: { color: "Black" }, stockQuantity: 25 },
      { sku: "HP-NC-WHT", attributes: { color: "White" }, stockQuantity: 20 },
    ],
  },
  {
    name: "Smart Fitness Watch",
    slug: "smart-fitness-watch",
    description:
      "Track workouts, heart rate and sleep with a bright always-on display and seven-day battery life.",
    basePrice: "649.00",
    category: "electronics",
    image: "Smart Fitness Watch.jpeg",
    featured: true,
    variants: [
      { sku: "WATCH-BLK", attributes: { color: "Black" }, stockQuantity: 15 },
      { sku: "WATCH-BLU", attributes: { color: "Blue" }, stockQuantity: 12 },
    ],
  },
  {
    name: "Classic Cotton T-Shirt",
    slug: "classic-cotton-t-shirt",
    description:
      "Soft 100% organic cotton t-shirt with a relaxed fit. A wardrobe staple that gets better with every wash.",
    basePrice: "129.00",
    category: "fashion",
    image: "Classic Cotton T-Shirt.jpeg",
    variants: [
      { sku: "TSHIRT-S", attributes: { size: "S", color: "White" }, stockQuantity: 40 },
      { sku: "TSHIRT-M", attributes: { size: "M", color: "White" }, stockQuantity: 50 },
      { sku: "TSHIRT-L", attributes: { size: "L", color: "White" }, stockQuantity: 35 },
      { sku: "TSHIRT-XL", attributes: { size: "XL", color: "White" }, stockQuantity: 20 },
    ],
  },
  {
    name: "Leather Crossbody Bag",
    slug: "leather-crossbody-bag",
    description:
      "Handcrafted full-grain leather bag with an adjustable strap and suede-lined interior.",
    basePrice: "459.00",
    category: "fashion",
    image: "Leather Crossbody Bag.jpeg",
    variants: [
      { sku: "BAG-CROSS-BRN", attributes: { color: "Brown" }, stockQuantity: 12 },
    ],
  },
  {
    name: "Ceramic Pour-Over Coffee Set",
    slug: "ceramic-pour-over-coffee-set",
    description:
      "Matte ceramic dripper and carafe set for a clean, balanced cup of coffee every morning.",
    basePrice: "349.00",
    category: "home-living",
    image: "Ceramic Pour-Over Coffee Set.jpeg",
    variants: [
      { sku: "COFFEE-SET-WHT", attributes: { color: "White" }, stockQuantity: 18 },
    ],
  },
  {
    name: "Minimalist Desk Lamp",
    slug: "minimalist-desk-lamp",
    description:
      "Adjustable LED desk lamp with three colour temperatures and a touch dimmer.",
    basePrice: "279.00",
    category: "home-living",
    image: "Minimalist Desk Lamp.jpeg",
    featured: true,
    variants: [
      { sku: "LAMP-BLK", attributes: { color: "Black" }, stockQuantity: 22 },
    ],
  },
  {
    name: "Hydrating Face Serum",
    slug: "hydrating-face-serum",
    description:
      "Lightweight hyaluronic acid serum that plumps and hydrates without a greasy finish.",
    basePrice: "189.00",
    category: "beauty",
    image: "Hydrating Face Serum.jpeg",
    variants: [
      { sku: "SERUM-30ML", attributes: { size: "30ml" }, stockQuantity: 40 },
    ],
  },
  {
    name: "Yoga Mat Pro",
    slug: "yoga-mat-pro",
    description:
      "Non-slip 6mm yoga mat made from natural rubber with excellent grip and cushioning.",
    basePrice: "219.00",
    category: "sports",
    image: "Yoga Mat Pro.webp",
    variants: [
      { sku: "YOGA-CHAR", attributes: { color: "Charcoal" }, stockQuantity: 30 },
      { sku: "YOGA-TEAL", attributes: { color: "Teal" }, stockQuantity: 24 },
    ],
  },
  {
    name: "Running Shoes",
    slug: "running-shoes",
    description:
      "Responsive everyday running shoes with a breathable knit upper and durable rubber outsole.",
    basePrice: "799.00",
    category: "sports",
    image: "Running Shoes.jpeg",
    variants: [
      { sku: "SHOE-40", attributes: { size: "40" }, stockQuantity: 10 },
      { sku: "SHOE-41", attributes: { size: "41" }, stockQuantity: 14 },
      { sku: "SHOE-42", attributes: { size: "42" }, stockQuantity: 14 },
      { sku: "SHOE-43", attributes: { size: "43" }, stockQuantity: 8 },
    ],
  },
  {
    name: "The Art of Calm",
    slug: "the-art-of-calm",
    description:
      "A practical guide to slowing down, building focus and finding calm in a busy world.",
    basePrice: "149.00",
    category: "books",
    image: "The Art of Calm.jpeg",
    variants: [
      { sku: "BOOK-CALM", attributes: { format: "Hardcover" }, stockQuantity: 35 },
    ],
  },
];

const DEMO_USERS = [
  {
    email: "customer@example.com",
    username: "customer",
    fullName: "Demo Customer",
    password: "Customer123!",
    role: "user" as RoleName,
  },
  {
    email: "seller@example.com",
    username: "seller",
    fullName: "Demo Seller",
    password: "Seller123!",
    role: "seller" as RoleName,
  },
  {
    email: "board@example.com",
    username: "boardmanager",
    fullName: "Demo Board Manager",
    password: "Board123!",
    role: "board_manager" as RoleName,
  },
  {
    email: "panel@example.com",
    username: "paneladmin",
    fullName: "Demo Panel Admin",
    password: "Panel123!",
    role: "panel_admin" as RoleName,
  },
];

async function ensureRole(name: string) {
  await db
    .insert(roles)
    .values({ name, description: ROLE_DESCRIPTIONS[name as RoleName] })
    .onConflictDoNothing({ target: roles.name });
  const [row] = await db.select().from(roles).where(eq(roles.name, name));
  return row;
}

async function ensureUser(input: {
  email: string;
  username: string;
  fullName: string;
  password: string;
}) {
  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.email, input.email));
  if (existing) return existing;

  const passwordHash = await bcrypt.hash(input.password, 12);
  const [created] = await db
    .insert(users)
    .values({
      email: input.email,
      username: input.username,
      fullName: input.fullName,
      passwordHash,
      emailVerifiedAt: new Date(),
    })
    .returning();
  return created;
}

async function assignRole(userId: string, roleId: string) {
  await db
    .insert(userRoles)
    .values({ userId, roleId })
    .onConflictDoNothing();
}

async function main() {
  console.log("Seeding database...");

  const roleRows = new Map<string, { id: string; name: string }>();
  for (const name of ROLE_NAMES) {
    const row = await ensureRole(name);
    roleRows.set(name, row);
  }

  const permissionRows = new Map<string, string>();
  for (const permission of ALL_PERMISSIONS) {
    await db
      .insert(permissions)
      .values({
        name: permission.name,
        description: permission.description,
      })
      .onConflictDoNothing({ target: permissions.name });
    const [row] = await db
      .select()
      .from(permissions)
      .where(eq(permissions.name, permission.name));
    permissionRows.set(permission.name, row.id);
  }

  for (const [roleName, permissionNames] of Object.entries(ROLE_PERMISSIONS)) {
    const role = roleRows.get(roleName);
    if (!role) continue;
    for (const permissionName of permissionNames) {
      const permissionId = permissionRows.get(permissionName);
      if (!permissionId) continue;
      await db
        .insert(rolePermissions)
        .values({ roleId: role.id, permissionId })
        .onConflictDoNothing();
    }
  }

  for (const city of CITY_SEED) {
    await db
      .insert(cities)
      .values(city)
      .onConflictDoNothing({ target: cities.name });
  }

  for (const category of CATEGORY_SEED) {
    await db
      .insert(categories)
      .values(category)
      .onConflictDoNothing({ target: categories.slug });
  }

  await db
    .insert(paymentMethods)
    .values([
      {
        name: "Cash on delivery",
        description: "Pay in cash when the order is delivered.",
      },
      {
        name: "Bank transfer",
        description: "Transfer the total to the seller's bank account.",
      },
    ])
    .onConflictDoNothing({ target: paymentMethods.name });

  await db
    .insert(coupons)
    .values({
      code: "WELCOME10",
      discountType: "percentage",
      discountAmount: "10",
      minOrderAmount: "100",
      maxDiscountAmount: "50",
      usageLimit: 100,
      perUserLimit: 1,
      startsAt: new Date("2024-01-01T00:00:00Z"),
      expiresAt: new Date("2030-12-31T23:59:59Z"),
      isActive: true,
    })
    .onConflictDoNothing({ target: coupons.code });

  const admin = await ensureUser({
    email: env.ADMIN_EMAIL,
    username: env.ADMIN_USERNAME,
    fullName: env.ADMIN_NAME,
    password: env.ADMIN_PASSWORD,
  });
  await assignRole(admin.id, roleRows.get("admin")!.id);
  await db
    .insert(carts)
    .values({ userId: admin.id })
    .onConflictDoNothing({ target: carts.userId });

  for (const demo of DEMO_USERS) {
    const user = await ensureUser(demo);
    await assignRole(user.id, roleRows.get(demo.role)!.id);
    await db
      .insert(carts)
      .values({ userId: user.id })
      .onConflictDoNothing({ target: carts.userId });
  }

  const [sellerUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, "seller@example.com"));

  let [seller] = await db
    .select()
    .from(sellers)
    .where(eq(sellers.userId, sellerUser.id));

  if (!seller) {
    [seller] = await db
      .insert(sellers)
      .values({
        userId: sellerUser.id,
        storeName: "Atlas Store",
        storeDescription:
          "Curated everyday essentials, from audio gear to home goods.",
        whatsappNumber: "+212600000001",
        isActive: true,
      })
      .returning();
  }

  const categoryRows = await db.select().from(categories);
  const categoryBySlug = new Map(categoryRows.map((c) => [c.slug, c.id]));

  for (const seed of PRODUCT_SEED) {
    await db
      .insert(products)
      .values({
        sellerId: seller.id,
        name: seed.name,
        slug: seed.slug,
        description: seed.description,
        basePrice: seed.basePrice,
        isActive: true,
        isFeatured: seed.featured ?? false,
      })
      .onConflictDoNothing({ target: products.slug });

    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.slug, seed.slug));

    const [existingImage] = await db
      .select({ id: productImages.id })
      .from(productImages)
      .where(eq(productImages.productId, product.id))
      .limit(1);

    if (!existingImage) {
      await db.insert(productImages).values({
        productId: product.id,
        imageUrl: `/products/${seed.image}`,
        position: 0,
        isPrimary: true,
      });
    }

    const categoryId = categoryBySlug.get(seed.category);
    if (categoryId) {
      await db
        .insert(productCategories)
        .values({ productId: product.id, categoryId })
        .onConflictDoNothing();
    }

    for (const variant of seed.variants) {
      await db
        .insert(productVariants)
        .values({
          productId: product.id,
          sku: variant.sku,
          attributes: variant.attributes,
          priceOverride: variant.priceOverride ?? null,
          stockQuantity: variant.stockQuantity,
          isActive: true,
        })
        .onConflictDoNothing({ target: productVariants.sku });
    }
  }

  console.log("Seed complete.");
  console.log("Demo accounts (development only):");
  console.log(`  admin:    ${env.ADMIN_EMAIL} / ${env.ADMIN_PASSWORD}`);
  for (const demo of DEMO_USERS) {
    console.log(`  ${demo.role}: ${demo.email} / ${demo.password}`);
  }
  await sqlClient.end();
}

main().catch(async (error) => {
  console.error(error);
  await sqlClient.end();
  process.exit(1);
});
