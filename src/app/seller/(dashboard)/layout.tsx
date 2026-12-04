import Link from "next/link";
import { notFound } from "next/navigation";

import { requireSeller } from "@/lib/auth/guards";
import { logoutAction } from "@/app/actions/auth";
import { Alert } from "@/components/ui/primitives";
import { SELLER_PORTAL_ENABLED } from "@/lib/features";

const navItems = [
  { href: "/seller", label: "Dashboard" },
  { href: "/seller/products", label: "Products" },
  { href: "/seller/orders", label: "Orders" },
  { href: "/seller/reviews", label: "Reviews" },
  { href: "/seller/analytics", label: "Analytics" },
  { href: "/seller/settings", label: "Settings" },
];

export default async function SellerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!SELLER_PORTAL_ENABLED) notFound();
  const { user, seller } = await requireSeller();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-sm font-black text-white">
              S
            </span>
            <span className="text-sm font-bold text-slate-900">Souq Seller</span>
          </Link>
          <span className="hidden text-sm text-slate-400 sm:inline">/</span>
          <span className="max-w-48 truncate text-sm font-semibold text-slate-700">
            {seller.storeName}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/"
              className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              View store
            </Link>
            <span className="hidden text-sm text-slate-500 md:inline">
              {user.username}
            </span>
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
          <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-1.5 sm:px-6 lg:px-8">
            {navItems.map((item) => (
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

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {!seller.isActive ? (
          <div className="mb-5">
            <Alert tone="warning">
              Your seller account is awaiting admin activation. You can prepare
              your store settings, but products and orders are disabled until
              activation.
            </Alert>
          </div>
        ) : null}
        {children}
      </main>
    </div>
  );
}
