import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { requireUser } from "@/lib/auth/guards";
import { getCartSummary } from "@/lib/cart";
import { db } from "@/lib/db";
import {
  coupons,
  paymentMethods,
  userAddresses,
} from "@/lib/db/schema";
import { getAppliedCouponCode } from "@/app/actions/cart";
import { CheckoutForm } from "@/components/cart/checkout-form";
import { PageHeader } from "@/components/ui/primitives";
import { calculateDiscount } from "@/lib/money";
import { listCities } from "@/lib/catalog";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  const cart = await getCartSummary(user.id);

  if (cart.lines.length === 0) redirect("/cart");
  if (cart.hasUnavailable) redirect("/cart");

  const [cities, addresses, methods, couponCode] = await Promise.all([
    listCities(),
    db.select().from(userAddresses).where(eq(userAddresses.userId, user.id)),
    db
      .select()
      .from(paymentMethods)
      .where(eq(paymentMethods.isActive, true)),
    getAppliedCouponCode(),
  ]);

  const defaultAddress =
    addresses.find((address) => address.isDefault) ?? addresses[0] ?? null;

  let discountPreview = "0.00";
  let usableCouponCode: string | null = null;
  if (couponCode) {
    const [coupon] = await db
      .select()
      .from(coupons)
      .where(eq(coupons.code, couponCode))
      .limit(1);
    const now = new Date();
    if (
      coupon &&
      coupon.isActive &&
      coupon.startsAt <= now &&
      coupon.expiresAt >= now &&
      Number(cart.subtotal) >= Number(coupon.minOrderAmount)
    ) {
      discountPreview = calculateDiscount(
        cart.subtotal,
        coupon.discountType as "percentage" | "fixed",
        coupon.discountAmount,
        coupon.maxDiscountAmount,
      );
      usableCouponCode = coupon.code;
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Checkout"
        description="Delivery details, payment method, and order summary"
      />
      <div className="mt-6">
        <CheckoutForm
          cities={cities}
          addresses={addresses.map((address) => ({
            id: address.id,
            fullName: address.fullName,
            phoneNumber: address.phoneNumber,
            address: address.address,
            cityId: address.cityId,
          }))}
          paymentMethods={methods.map((method) => ({
            id: method.id,
            name: method.name,
            description: method.description,
          }))}
          subtotal={cart.subtotal}
          couponCode={usableCouponCode}
          discountPreview={discountPreview}
          defaults={{
            customerName: defaultAddress?.fullName ?? user.fullName,
            customerPhone:
              defaultAddress?.phoneNumber ?? user.phoneNumber ?? "",
            cityId: defaultAddress?.cityId ?? cities[0]?.id ?? "",
            address: defaultAddress?.address ?? "",
          }}
        />
      </div>
    </div>
  );
}
