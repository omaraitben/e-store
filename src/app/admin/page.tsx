import type { Metadata } from "next";
import Link from "next/link";

import { requireStaff } from "@/lib/auth/guards";
import { hasPermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/permissions";
import { getAdminStats } from "@/lib/admin";
import { notifyAllUsersAction } from "@/app/actions/admin";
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
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Admin dashboard" };

export default async function AdminDashboardPage() {
  const user = await requireStaff();
  const stats = await getAdminStats();

  const quickLinks = [
    { href: "/admin/sellers", label: "Review sellers", permission: PERMISSIONS.sellersManage },
    { href: "/admin/orders", label: "Orders", permission: PERMISSIONS.ordersView },
    { href: "/admin/products", label: "Products", permission: PERMISSIONS.productsModerate },
    { href: "/admin/users", label: "Users", permission: PERMISSIONS.usersManage },
    { href: "/board", label: "Moderation board", permission: PERMISSIONS.reviewsView },
    { href: "/admin/roles", label: "Roles", permission: PERMISSIONS.rolesManage },
  ].filter((link) => hasPermission(user, link.permission));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform overview"
        description="Marketplace health, orders, sellers and moderation queues."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Gross order value"
          value={formatMoney(stats.revenue)}
          hint={`${stats.orders} order(s) total`}
        />
        <StatCard
          label="Users"
          value={stats.users}
          hint={`${stats.sellers} seller store(s)`}
        />
        <StatCard
          label="Products"
          value={stats.products}
          hint="Active and inactive (not deleted)"
        />
        <StatCard
          label="Moderation"
          value={stats.pendingReviews + stats.pendingReports}
          hint={`${stats.pendingReviews} reviews · ${stats.pendingReports} reports`}
        />
      </div>

      {stats.pendingSellers > 0 ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-medium text-amber-900">
            {stats.pendingSellers} seller application(s) are waiting for activation.
          </p>
          {hasPermission(user, PERMISSIONS.sellersManage) ? (
            <Link href="/admin/sellers?status=pending" className={buttonClass("secondary", "sm")}>
              Review applications
            </Link>
          ) : null}
        </Card>
      ) : null}

      <Card className="p-5">
        <h2 className="text-base font-bold text-slate-900">Quick actions</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {quickLinks.map((link) => (
            <Link key={link.href} href={link.href} className={buttonClass("secondary", "sm")}>
              {link.label}
            </Link>
          ))}
        </div>
      </Card>

      {hasPermission(user, PERMISSIONS.notificationsManage) ? (
        <Card className="max-w-2xl p-5">
          <h2 className="text-base font-bold text-slate-900">Broadcast notification</h2>
          <p className="text-xs text-slate-500">
            Sends an in-app notification to every user account.
          </p>
          <ActionForm action={notifyAllUsersAction} className="mt-4">
            <Field label="Title" htmlFor="title">
              <input id="title" name="title" required maxLength={200} className={inputClass} />
            </Field>
            <Field label="Message" htmlFor="message">
              <textarea
                id="message"
                name="message"
                required
                rows={3}
                className={inputClass}
              />
            </Field>
            <SubmitButton variant="secondary">Send notification</SubmitButton>
          </ActionForm>
        </Card>
      ) : null}
    </div>
  );
}
