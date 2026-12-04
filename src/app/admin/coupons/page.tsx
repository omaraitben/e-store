import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";

import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { db } from "@/lib/db";
import { coupons } from "@/lib/db/schema";
import {
  saveCouponAction,
  toggleCouponActiveAction,
} from "@/app/actions/admin";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import {
  Badge,
  Card,
  Field,
  PageHeader,
  inputClass,
} from "@/components/ui/primitives";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Coupons" };

function dateInput(value: Date | null) {
  if (!value) return "";
  return value.toISOString().slice(0, 16);
}

export default async function AdminCouponsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  await requirePermission(PERMISSIONS.couponsManage);
  const { edit } = await searchParams;
  const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
  const editing = edit ? rows.find((coupon) => coupon.id === edit) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Coupons"
        description="Percentage or fixed discounts applied at checkout."
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_390px]">
        <Card className="overflow-hidden">
          <div className="divide-y divide-slate-100">
            {rows.map((coupon) => (
              <div
                key={coupon.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-mono text-sm font-bold text-slate-900">
                      {coupon.code}
                    </p>
                    <Badge
                      tone={
                        coupon.isActive
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-slate-100 text-slate-600 ring-slate-200"
                      }
                    >
                      {coupon.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    {coupon.discountType === "percentage"
                      ? `${Number(coupon.discountAmount).toFixed(0)}% off`
                      : `${formatMoney(coupon.discountAmount)} off`}{" "}
                    · min {formatMoney(coupon.minOrderAmount)} · expires{" "}
                    {formatDate(coupon.expiresAt)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {coupon.usageLimit ? `${coupon.usageLimit} total uses` : "Unlimited total"} ·{" "}
                    {coupon.perUserLimit ? `${coupon.perUserLimit} per user` : "No per-user limit"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Link
                    href={`/admin/coupons?edit=${coupon.id}`}
                    className="rounded-md px-2 py-1 text-xs font-medium text-teal-700 hover:bg-teal-50"
                  >
                    Edit
                  </Link>
                  <form action={toggleCouponActiveAction}>
                    <input type="hidden" name="couponId" value={coupon.id} />
                    <button
                      type="submit"
                      className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      {coupon.isActive ? "Disable" : "Enable"}
                    </button>
                  </form>
                </div>
              </div>
            ))}
            {rows.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500">
                No coupons yet.
              </p>
            ) : null}
          </div>
        </Card>

        <Card className="h-fit p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {editing ? "Edit coupon" : "New coupon"}
            </h2>
            {editing ? (
              <Link
                href="/admin/coupons"
                className="text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                Cancel
              </Link>
            ) : null}
          </div>
          <ActionForm action={saveCouponAction} className="mt-4">
            {editing ? <input type="hidden" name="couponId" value={editing.id} /> : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Code" htmlFor="code">
                <input
                  id="code"
                  name="code"
                  required
                  defaultValue={editing?.code ?? ""}
                  placeholder="WELCOME10"
                  className={inputClass}
                />
              </Field>
              <Field label="Type" htmlFor="discountType">
                <select
                  id="discountType"
                  name="discountType"
                  defaultValue={editing?.discountType ?? "percentage"}
                  className={inputClass}
                >
                  <option value="percentage">Percentage</option>
                  <option value="fixed">Fixed amount</option>
                </select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Discount amount" htmlFor="discountAmount">
                <input
                  id="discountAmount"
                  name="discountAmount"
                  required
                  inputMode="decimal"
                  defaultValue={editing?.discountAmount ?? ""}
                  className={inputClass}
                />
              </Field>
              <Field label="Minimum order" htmlFor="minOrderAmount">
                <input
                  id="minOrderAmount"
                  name="minOrderAmount"
                  inputMode="decimal"
                  defaultValue={editing?.minOrderAmount ?? "0"}
                  className={inputClass}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Max discount" htmlFor="maxDiscountAmount" hint="Optional">
                <input
                  id="maxDiscountAmount"
                  name="maxDiscountAmount"
                  inputMode="decimal"
                  defaultValue={editing?.maxDiscountAmount ?? ""}
                  className={inputClass}
                />
              </Field>
              <Field label="Usage limit" htmlFor="usageLimit" hint="Optional">
                <input
                  id="usageLimit"
                  name="usageLimit"
                  type="number"
                  min={1}
                  defaultValue={editing?.usageLimit ?? ""}
                  className={inputClass}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Per-user limit" htmlFor="perUserLimit" hint="Optional">
                <input
                  id="perUserLimit"
                  name="perUserLimit"
                  type="number"
                  min={1}
                  defaultValue={editing?.perUserLimit ?? ""}
                  className={inputClass}
                />
              </Field>
              <label className="flex items-end gap-2 pb-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  name="isActive"
                  defaultChecked={editing?.isActive ?? true}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
                Active
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Starts at" htmlFor="startsAt">
                <input
                  id="startsAt"
                  name="startsAt"
                  type="datetime-local"
                  required
                  defaultValue={dateInput(editing?.startsAt ?? null)}
                  className={inputClass}
                />
              </Field>
              <Field label="Expires at" htmlFor="expiresAt">
                <input
                  id="expiresAt"
                  name="expiresAt"
                  type="datetime-local"
                  required
                  defaultValue={dateInput(editing?.expiresAt ?? null)}
                  className={inputClass}
                />
              </Field>
            </div>
            <SubmitButton>{editing ? "Save coupon" : "Create coupon"}</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}
