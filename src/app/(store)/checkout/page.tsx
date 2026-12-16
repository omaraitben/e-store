import { CheckoutForm } from "@/components/cart/checkout-form";
import { requireUser } from "@/lib/auth";
import { env } from "@/lib/env";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-bold text-slate-900">Checkout</h1>
      <p className="mt-1 text-sm text-slate-500">
        Ordering as {user.email}. Prices are verified on the server.
      </p>
      <div className="mt-6">
        <CheckoutForm deliveryFee={env.DELIVERY_FEE} defaultName={user.name} />
      </div>
    </div>
  );
}
