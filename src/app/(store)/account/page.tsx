import type { Metadata } from "next";
import Link from "next/link";

import { requireUser } from "@/lib/auth/guards";
import { getAccountStats } from "@/lib/account";
import {
  changePasswordAction,
  updateProfileAction,
} from "@/app/actions/auth";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import {
  Card,
  Field,
  PageHeader,
  StatCard,
  inputClass,
} from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const user = await requireUser("/account");
  const stats = await getAccountStats(user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My account"
        description={`Signed in as ${user.email}`}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Orders" value={stats.orderCount} />
        <StatCard label="Completed" value={stats.deliveredCount} />
        <StatCard label="Reviews" value={stats.reviewCount} />
        <StatCard label="Addresses" value={stats.addressCount} />
      </div>

      <Card className="p-5">
        <h2 className="text-base font-bold text-slate-900">Profile</h2>
        <ActionForm action={updateProfileAction} className="mt-4">
          <Field label="Full name" htmlFor="fullName">
            <input
              id="fullName"
              name="fullName"
              required
              defaultValue={user.fullName}
              className={inputClass}
            />
          </Field>
          <Field label="Phone number" htmlFor="phoneNumber">
            <input
              id="phoneNumber"
              name="phoneNumber"
              defaultValue={user.phoneNumber ?? ""}
              placeholder="+212600000000"
              className={inputClass}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Username
              </label>
              <input
                value={user.username}
                disabled
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Email
              </label>
              <input value={user.email} disabled className={inputClass} />
            </div>
          </div>
          <SubmitButton>Save profile</SubmitButton>
        </ActionForm>
      </Card>

      <Card className="p-5">
        <h2 className="text-base font-bold text-slate-900">Change password</h2>
        <ActionForm action={changePasswordAction} className="mt-4">
          <Field label="Current password" htmlFor="currentPassword">
            <input
              id="currentPassword"
              name="currentPassword"
              type="password"
              required
              autoComplete="current-password"
              className={inputClass}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="New password" htmlFor="newPassword">
              <input
                id="newPassword"
                name="newPassword"
                type="password"
                required
                autoComplete="new-password"
                className={inputClass}
              />
            </Field>
            <Field label="Confirm new password" htmlFor="confirmPassword">
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                autoComplete="new-password"
                className={inputClass}
              />
            </Field>
          </div>
          <SubmitButton variant="secondary">Change password</SubmitButton>
        </ActionForm>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Link href="/account/addresses" className={buttonClass("secondary", "sm")}>
          Manage addresses
        </Link>
        <Link href="/orders" className={buttonClass("secondary", "sm")}>
          My orders
        </Link>
      </div>
    </div>
  );
}
