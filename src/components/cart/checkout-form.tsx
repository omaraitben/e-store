"use client";

import { useActionState, useState } from "react";

import { placeOrderAction } from "@/app/actions/checkout";
import { FormFeedback } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { formatMoney } from "@/lib/money";

type City = { id: string; name: string; deliveryFee: string };
type Address = {
  id: string;
  fullName: string;
  phoneNumber: string;
  address: string;
  cityId: string | null;
};
type PaymentMethod = { id: string; name: string; description: string | null };

export function CheckoutForm({
  cities,
  addresses,
  paymentMethods,
  subtotal,
  couponCode,
  discountPreview,
  defaults,
}: {
  cities: City[];
  addresses: Address[];
  paymentMethods: PaymentMethod[];
  subtotal: string;
  couponCode: string | null;
  discountPreview: string;
  defaults: {
    customerName: string;
    customerPhone: string;
    cityId: string;
    address: string;
  };
}) {
  const [state, formAction] = useActionState(placeOrderAction, undefined);
  const [cityId, setCityId] = useState(defaults.cityId || cities[0]?.id || "");
  const [customerName, setCustomerName] = useState(defaults.customerName);
  const [customerPhone, setCustomerPhone] = useState(defaults.customerPhone);
  const [address, setAddress] = useState(defaults.address);
  const [coupon, setCoupon] = useState(couponCode ?? "");
  const [selectedAddress, setSelectedAddress] = useState("");

  const city = cities.find((item) => item.id === cityId);
  const deliveryFee = city?.deliveryFee ?? "0.00";
  const discount = discountPreview;
  const total = Math.max(
    0,
    Number(subtotal) - Number(discount) + Number(deliveryFee),
  ).toFixed(2);

  function applySavedAddress(id: string) {
    setSelectedAddress(id);
    const saved = addresses.find((item) => item.id === id);
    if (!saved) return;
    setCustomerName(saved.fullName);
    setCustomerPhone(saved.phoneNumber);
    setAddress(saved.address);
    if (saved.cityId) setCityId(saved.cityId);
  }

  return (
    <form action={formAction} className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <FormFeedback state={state} />

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-bold text-slate-900">Customer and delivery</h2>

          {addresses.length > 0 ? (
            <div className="mt-4">
              <label htmlFor="savedAddress" className="mb-1.5 block text-sm font-medium text-slate-700">
                Use a saved address
              </label>
              <select
                id="savedAddress"
                value={selectedAddress}
                onChange={(event) => applySavedAddress(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Enter a new address</option>
                {addresses.map((saved) => (
                  <option key={saved.id} value={saved.id}>
                    {saved.fullName} — {saved.address}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="customerName" className="mb-1.5 block text-sm font-medium text-slate-700">
                Full name
              </label>
              <input
                id="customerName"
                name="customerName"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="customerPhone" className="mb-1.5 block text-sm font-medium text-slate-700">
                Phone number
              </label>
              <input
                id="customerPhone"
                name="customerPhone"
                value={customerPhone}
                onChange={(event) => setCustomerPhone(event.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="cityId" className="mb-1.5 block text-sm font-medium text-slate-700">
              City
            </label>
            <select
              id="cityId"
              name="cityId"
              value={cityId}
              onChange={(event) => setCityId(event.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {cities.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} — delivery {formatMoney(item.deliveryFee)}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4">
            <label htmlFor="address" className="mb-1.5 block text-sm font-medium text-slate-700">
              Delivery address
            </label>
            <textarea
              id="address"
              name="address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              required
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="mt-4">
            <label htmlFor="customerNote" className="mb-1.5 block text-sm font-medium text-slate-700">
              Note to sellers (optional)
            </label>
            <textarea
              id="customerNote"
              name="customerNote"
              rows={2}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-bold text-slate-900">Payment method</h2>
          <p className="mt-1 text-xs text-slate-500">
            This is not an online payment. Payment is arranged directly with the
            seller; a WhatsApp message never proves payment.
          </p>
          <div className="mt-3 space-y-2">
            {paymentMethods.length === 0 ? (
              <p className="text-sm text-slate-600">No payment methods configured.</p>
            ) : (
              paymentMethods.map((method, index) => (
                <label
                  key={method.id}
                  className="flex items-start gap-3 rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                >
                  <input
                    type="radio"
                    name="paymentMethodId"
                    value={method.id}
                    defaultChecked={index === 0}
                    className="mt-0.5 h-4 w-4 text-teal-700"
                  />
                  <span>
                    <span className="font-medium text-slate-800">{method.name}</span>
                    {method.description ? (
                      <span className="block text-xs text-slate-500">
                        {method.description}
                      </span>
                    ) : null}
                  </span>
                </label>
              ))
            )}
          </div>
        </section>
      </div>

      <aside className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:sticky lg:top-24">
        <h2 className="text-lg font-bold text-slate-900">Order summary</h2>
        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Subtotal</span>
          <span className="font-semibold text-slate-900">{formatMoney(subtotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Delivery ({city?.name ?? "—"})</span>
          <span className="font-semibold text-slate-900">{formatMoney(deliveryFee)}</span>
        </div>
        {Number(discount) > 0 ? (
          <div className="flex justify-between text-sm text-emerald-700">
            <span>Coupon discount</span>
            <span className="font-semibold">-{formatMoney(discount)}</span>
          </div>
        ) : null}

        <div>
          <label htmlFor="couponCode" className="mb-1.5 block text-sm font-medium text-slate-700">
            Coupon code
          </label>
          <input
            id="couponCode"
            name="couponCode"
            value={coupon}
            onChange={(event) => setCoupon(event.target.value.toUpperCase())}
            placeholder="Optional"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
          />
          <p className="mt-1 text-xs text-slate-500">
            Coupons are revalidated and recalculated on the server.
          </p>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700">Total</span>
            <span className="text-xl font-black text-slate-900">
              {formatMoney(total)}
            </span>
          </div>
        </div>

        <SubmitButton className="w-full" pendingLabel="Placing order...">
          Place order
        </SubmitButton>
        <p className="text-xs text-slate-500">
          You will get one parent order and a separate seller order for each
          store. Stock is deducted immediately and restored if a seller rejects
          or the order is cancelled.
        </p>
      </aside>
    </form>
  );
}
