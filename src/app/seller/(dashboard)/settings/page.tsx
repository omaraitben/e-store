import type { Metadata } from "next";
import { eq } from "drizzle-orm";

import { requireSeller } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { sellers } from "@/lib/db/schema";
import { updateStoreSettingsAction } from "@/app/actions/seller";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import {
  Badge,
  Card,
  Field,
  PageHeader,
  inputClass,
} from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Store settings" };

export default async function SellerSettingsPage() {
  const { seller } = await requireSeller();
  const [record] = await db
    .select()
    .from(sellers)
    .where(eq(sellers.id, seller.id))
    .limit(1);

  if (!record) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Store settings"
        description="Update the information customers see on your seller orders."
        action={
          <Badge
            tone={
              record.isActive
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                : "bg-amber-50 text-amber-700 ring-amber-200"
            }
          >
            {record.isActive ? "Active" : "Pending activation"}
          </Badge>
        }
      />

      <Card className="max-w-3xl p-5">
        <ActionForm action={updateStoreSettingsAction}>
          <Field label="Store name" htmlFor="storeName">
            <input
              id="storeName"
              name="storeName"
              required
              minLength={2}
              maxLength={160}
              defaultValue={record.storeName}
              className={inputClass}
            />
          </Field>
          <Field label="Store description" htmlFor="storeDescription">
            <textarea
              id="storeDescription"
              name="storeDescription"
              rows={4}
              maxLength={2000}
              defaultValue={record.storeDescription ?? ""}
              className={inputClass}
            />
          </Field>
          <Field
            label="WhatsApp number"
            htmlFor="whatsappNumber"
            hint="International format. Buyers use this number to contact you about orders."
          >
            <input
              id="whatsappNumber"
              name="whatsappNumber"
              required
              defaultValue={record.whatsappNumber}
              className={inputClass}
            />
          </Field>
          <Field label="Logo image URL" htmlFor="logoUrl">
            <input
              id="logoUrl"
              name="logoUrl"
              defaultValue={record.logoUrl ?? ""}
              placeholder="/uploads/logo.png or https://..."
              className={inputClass}
            />
          </Field>
          <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3">
            <input
              type="checkbox"
              name="whatsappEnabled"
              defaultChecked={record.whatsappEnabled}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700"
            />
            <span className="text-sm">
              <span className="font-medium text-slate-800">
                Show WhatsApp contact for orders
              </span>
              <span className="mt-0.5 block text-xs text-slate-500">
                Communication only — orders are still confirmed inside the dashboard.
              </span>
            </span>
          </label>
          <SubmitButton>Save settings</SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}
