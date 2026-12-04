import Link from "next/link";

import { requireStaff } from "@/lib/auth/guards";
import { hasPermission } from "@/lib/auth/session";
import { PERMISSIONS, type PermissionName } from "@/lib/permissions";
import { logoutAction } from "@/app/actions/auth";

const items: { href: string; label: string; permission?: PermissionName }[] = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/users", label: "Users", permission: PERMISSIONS.usersManage },
  { href: "/admin/sellers", label: "Sellers", permission: PERMISSIONS.sellersManage },
  { href: "/admin/products", label: "Products", permission: PERMISSIONS.productsModerate },
  { href: "/admin/orders", label: "Orders", permission: PERMISSIONS.ordersView },
  { href: "/admin/reviews", label: "Reviews", permission: PERMISSIONS.reviewsModerate },
  { href: "/admin/categories", label: "Categories", permission: PERMISSIONS.categoriesManage },
  { href: "/admin/cities", label: "Cities", permission: PERMISSIONS.citiesManage },
  { href: "/admin/coupons", label: "Coupons", permission: PERMISSIONS.couponsManage },
  {
    href: "/admin/payment-methods",
    label: "Payment methods",
    permission: PERMISSIONS.paymentMethodsManage,
  },
  { href: "/admin/roles", label: "Roles & permissions", permission: PERMISSIONS.rolesManage },
  { href: "/admin/analytics", label: "Analytics", permission: PERMISSIONS.analyticsView },
  { href: "/admin/audit", label: "Audit log", permission: PERMISSIONS.auditLogsView },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireStaff();
  const visibleItems = items.filter(
    (item) => !item.permission || hasPermission(user, item.permission),
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sm font-black text-white">
              A
            </span>
            <span className="text-sm font-bold text-slate-900">Admin panel</span>
          </Link>
          <span className="hidden text-sm text-slate-400 sm:inline">/</span>
          <span className="text-sm text-slate-600">{user.username}</span>
          <div className="ml-auto flex items-center gap-2">
            {hasPermission(user, PERMISSIONS.reviewsView) ? (
              <Link
                href="/board"
                className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Board
              </Link>
            ) : null}
            <Link
              href="/"
              className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Store
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-md px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
        <div className="border-t border-slate-100">
          <nav className="mx-auto flex max-w-7xl gap-0.5 overflow-x-auto px-4 py-1.5 sm:px-6 lg:px-8">
            {visibleItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
