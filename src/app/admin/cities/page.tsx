import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";

import { requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { db } from "@/lib/db";
import { cities } from "@/lib/db/schema";
import {
  deleteCityAction,
  saveCityAction,
  toggleCityActiveAction,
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

export const metadata: Metadata = { title: "Cities" };

export default async function AdminCitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  await requirePermission(PERMISSIONS.citiesManage);
  const { edit } = await searchParams;
  const rows = await db.select().from(cities).orderBy(asc(cities.name));
  const editing = edit ? rows.find((city) => city.id === edit) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cities & delivery"
        description="Control where you deliver and the delivery fee per city."
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <Card className="overflow-hidden">
          <div className="divide-y divide-slate-100">
            {rows.map((city) => (
              <div
                key={city.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">{city.name}</p>
                    <Badge
                      tone={
                        city.isActive
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-slate-100 text-slate-600 ring-slate-200"
                      }
                    >
                      {city.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    Delivery {formatMoney(city.deliveryFee)}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Link
                    href={`/admin/cities?edit=${city.id}`}
                    className="rounded-md px-2 py-1 text-xs font-medium text-teal-700 hover:bg-teal-50"
                  >
                    Edit
                  </Link>
                  <form action={toggleCityActiveAction}>
                    <input type="hidden" name="cityId" value={city.id} />
                    <button
                      type="submit"
                      className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      {city.isActive ? "Disable" : "Enable"}
                    </button>
                  </form>
                  <form action={deleteCityAction}>
                    <input type="hidden" name="cityId" value={city.id} />
                    <button
                      type="submit"
                      className="rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            ))}
            {rows.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500">
                No cities yet.
              </p>
            ) : null}
          </div>
        </Card>

        <Card className="h-fit p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {editing ? "Edit city" : "New city"}
            </h2>
            {editing ? (
              <Link
                href="/admin/cities"
                className="text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                Cancel
              </Link>
            ) : null}
          </div>
          <ActionForm action={saveCityAction} className="mt-4">
            {editing ? <input type="hidden" name="cityId" value={editing.id} /> : null}
            <Field label="City name" htmlFor="name">
              <input
                id="name"
                name="name"
                required
                defaultValue={editing?.name ?? ""}
                className={inputClass}
              />
            </Field>
            <Field label="Delivery fee" htmlFor="deliveryFee">
              <input
                id="deliveryFee"
                name="deliveryFee"
                required
                inputMode="decimal"
                defaultValue={editing?.deliveryFee ?? "0.00"}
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
            <SubmitButton>{editing ? "Save city" : "Create city"}</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}
