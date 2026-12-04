import { z } from "zod";

const phoneRegex = /^\+?[0-9][0-9\s-]{6,19}$/;
const moneyRegex = /^\d+(\.\d{1,2})?$/;

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(160),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(60)
    .regex(/^[a-zA-Z0-9_]+$/, "Use letters, numbers and underscores only"),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phoneNumber: z
    .string()
    .trim()
    .regex(phoneRegex, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200)
    .regex(/[A-Za-z]/, "Include at least one letter")
    .regex(/[0-9]/, "Include at least one number"),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your email or username"),
  password: z.string().min(1, "Enter your password"),
});

export const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  phoneNumber: z
    .string()
    .trim()
    .regex(phoneRegex, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Za-z]/, "Include at least one letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const addressSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  phoneNumber: z.string().trim().regex(phoneRegex, "Enter a valid phone number"),
  cityId: z.string().uuid("Choose a city"),
  address: z.string().trim().min(5, "Enter a delivery address").max(1000),
  additionalInformation: z.string().trim().max(1000).optional(),
  isDefault: z.boolean().optional(),
});

export const sellerOnboardingSchema = z.object({
  storeName: z.string().trim().min(2).max(160),
  storeDescription: z.string().trim().max(2000).optional(),
  whatsappNumber: z
    .string()
    .trim()
    .regex(phoneRegex, "Enter a valid international WhatsApp number"),
});

export const storeSettingsSchema = sellerOnboardingSchema.extend({
  whatsappEnabled: z.boolean().optional(),
  logoUrl: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const variantInputSchema = z.object({
  id: z.string().uuid().optional(),
  sku: z
    .string()
    .trim()
    .min(1, "SKU is required")
    .max(100)
    .regex(/^[A-Za-z0-9._-]+$/, "SKU contains invalid characters"),
  attributes: z.record(z.string(), z.string()).default({}),
  priceOverride: z
    .string()
    .trim()
    .regex(moneyRegex, "Enter a valid price")
    .optional()
    .or(z.literal("")),
  stockQuantity: z.coerce.number().int().min(0).max(1_000_000),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, "Product name is required").max(200),
  description: z.string().trim().min(1, "Description is required").max(10000),
  basePrice: z
    .string()
    .trim()
    .regex(moneyRegex, "Enter a valid price")
    .refine((value) => Number(value) > 0, "Price must be greater than zero"),
  categoryIds: z.array(z.string().uuid()).min(1, "Choose at least one category"),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  variants: z
    .array(variantInputSchema)
    .min(1, "At least one variant is required"),
});

export const inventoryAdjustmentSchema = z.object({
  variantId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1).max(1_000_000),
  operation: z.enum(["add", "remove"]),
  reason: z.string().trim().max(500).optional(),
});

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Enter the customer name").max(160),
  customerPhone: z
    .string()
    .trim()
    .regex(phoneRegex, "Enter a valid phone number"),
  cityId: z.string().uuid("Choose a delivery city"),
  address: z.string().trim().min(5, "Enter a delivery address").max(1000),
  customerNote: z.string().trim().max(1000).optional().or(z.literal("")),
  couponCode: z.string().trim().max(60).optional().or(z.literal("")),
  paymentMethodId: z
    .string()
    .uuid()
    .optional()
    .or(z.literal("")),
});

export const reviewSchema = z.object({
  orderItemId: z.string().uuid(),
  rating: z.coerce.number().int().min(1, "Choose a rating").max(5),
  title: z.string().trim().max(160).optional().or(z.literal("")),
  comment: z.string().trim().min(3, "Write a short review").max(4000),
});

export const reviewReportSchema = z.object({
  reviewId: z.string().uuid(),
  reason: z.string().trim().min(3, "Explain the problem").max(1000),
});

export const moderationSchema = z.object({
  reviewId: z.string().uuid(),
  action: z.enum(["approve", "reject", "hide", "restore"]),
  reason: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const sellerOrderStatusSchema = z.object({
  sellerOrderId: z.string().uuid(),
  status: z.enum([
    "confirmed",
    "rejected",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
  ]),
  reason: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  parentId: z.string().uuid().optional().or(z.literal("")),
});

export const citySchema = z.object({
  name: z.string().trim().min(2).max(120),
  deliveryFee: z
    .string()
    .trim()
    .regex(moneyRegex, "Enter a valid delivery fee"),
  isActive: z.boolean().optional(),
});

export const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(3)
    .max(60)
    .regex(/^[A-Z0-9_-]+$/, "Use uppercase letters, numbers, _ or -"),
  discountType: z.enum(["percentage", "fixed"]),
  discountAmount: z
    .string()
    .trim()
    .regex(moneyRegex, "Enter a valid discount")
    .refine((value) => Number(value) > 0, "Discount must be positive"),
  minOrderAmount: z.string().trim().regex(moneyRegex).default("0"),
  maxDiscountAmount: z
    .string()
    .trim()
    .regex(moneyRegex)
    .optional()
    .or(z.literal("")),
  usageLimit: z.coerce.number().int().min(1).optional(),
  perUserLimit: z.coerce.number().int().min(1).optional(),
  startsAt: z.string().min(1, "Choose a start date"),
  expiresAt: z.string().min(1, "Choose an end date"),
  isActive: z.boolean().optional(),
});

export const paymentMethodSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  isActive: z.boolean().optional(),
});

export const rolePermissionsSchema = z.object({
  roleId: z.string().uuid(),
  permissionIds: z.array(z.string().uuid()),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type ProductInput = z.infer<typeof productSchema>;
