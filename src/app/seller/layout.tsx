import Link from "next/link";
import { ExternalLink, LayoutDashboard, LogOut, Package } from "lucide-react";

import { requireSeller } from "@/lib/auth/guards";
import { hasRole } from "@/lib/auth/session";
import { logoutAction } from "@/app/actions/auth";
import { Alert } from "@/components/ui/primitives";

export default async function SellerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireSeller();
  const staff = hasRole(user, "admin") || hasRole(user, "panel_admin");

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/seller" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-600 to-emerald-700 text-sm font-black text-white">
              S
            </span>
            <span className="text-sm font-bold text-slate-900">
              {user.seller.storeName}
            </span>
          </Link>
          <span className="hidden text-sm text-slate-400 sm:inline">/</span>
          <span className="text-sm text-slate-600">Seller workspace</span>
          <div className="ml-auto flex items-center gap-2">
            {staff ? (
              <Link
                href="/admin"
                className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Admin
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
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </form>
          </div>
        </div>
        <div className="border-t border-slate-100">
          <nav className="mx-auto flex max-w-7xl gap-0.5 overflow-x-auto px-4 py-1.5 sm:px-6 lg:px-8">
            <Link
              href="/seller/products"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <Package className="h-4 w-4" />
              Products
            </Link>
            <Link
              href={`/products?seller=${user.seller.id}`}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <ExternalLink className="h-4 w-4" />
              View storefront
            </Link>
            {staff ? (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <LayoutDashboard className="h-4 w-4" />
                Admin panel
              </Link>
            ) : null}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {!user.seller.isActive ? (
          <Alert tone="warning">
            Your store is pending activation. You can review this workspace, but
            you cannot add or change products until a platform administrator
            activates your store.
          </Alert>
        ) : null}
        {children}
      </main>
    </div>
  );
}
