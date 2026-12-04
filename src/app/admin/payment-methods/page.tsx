import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";

import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { db } from "@/lib/db";
import { paymentMethods } from "@/lib/db/schema";
import {
  savePaymentMethodAction,
  togglePaymentMethodActiveAction,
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

export const metadata: Metadata = { title: "Payment methods" };

export default async function AdminPaymentMethodsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  await requirePermission(PERMISSIONS.paymentMethodsManage);
  const { edit } = await searchParams;
  const rows = await db
    .select()
    .from(paymentMethods)
    .orderBy(asc(paymentMethods.name));
  const editing = edit ? rows.find((method) => method.id === edit) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payment methods"
        description="Manual payment options shown at checkout. Payments are confirmed outside the app."
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <Card className="overflow-hidden">
          <div className="divide-y divide-slate-100">
            {rows.map((method) => (
              <div
                key={method.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">{method.name}</p>
                    <Badge
                      tone={
                        method.isActive
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-slate-100 text-slate-600 ring-slate-200"
                      }
                    >
                      {method.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  {method.description ? (
                    <p className="text-xs text-slate-500">{method.description}</p>
                  ) : null}
                </div>
                <div className="flex items-center gap-1">
                  <Link
                    href={`/admin/payment-methods?edit=${method.id}`}
                    className="rounded-md px-2 py-1 text-xs font-medium text-teal-700 hover:bg-teal-50"
                  >
                    Edit
                  </Link>
                  <form action={togglePaymentMethodActiveAction}>
                    <input type="hidden" name="methodId" value={method.id} />
                    <button
                      type="submit"
                      className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      {method.isActive ? "Disable" : "Enable"}
                    </button>
                  </form>
                </div>
              </div>
            ))}
            {rows.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500">
                No payment methods yet.
              </p>
            ) : null}
          </div>
        </Card>

        <Card className="h-fit p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {editing ? "Edit method" : "New method"}
            </h2>
            {editing ? (
              <Link
                href="/admin/payment-methods"
                className="text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                Cancel
              </Link>
            ) : null}
          </div>
          <ActionForm action={savePaymentMethodAction} className="mt-4">
            {editing ? <input type="hidden" name="methodId" value={editing.id} /> : null}
            <Field label="Name" htmlFor="name">
              <input
                id="name"
                name="name"
                required
                defaultValue={editing?.name ?? ""}
                placeholder="Cash on delivery"
                className={inputClass}
              />
            </Field>
            <Field label="Description" htmlFor="description">
              <textarea
                id="description"
                name="description"
                rows={3}
                defaultValue={editing?.description ?? ""}
                className={inputClass}
              />
            </Field>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={editing?.isActive ?? true}
                className="h-4 w-4 rounded border-slate-300 text-teal-700"
              />
              Available at checkout
            </label>
            <SubmitButton>{editing ? "Save method" : "Create method"}</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}
