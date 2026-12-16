import Link from "next/link";
import { LayoutDashboard, LogIn, LogOut, Store } from "lucide-react";

import { logoutAction } from "@/app/actions/auth";
import { CartBadge } from "@/components/cart/cart-badge";
import { buttonClass } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";

export async function SiteHeader() {
  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-white">
            <Store className="h-5 w-5" />
          </span>
          Souq
        </Link>

        <nav className="ml-4 hidden items-center gap-1 text-sm font-medium text-slate-600 md:flex">
          <Link href="/products" className="rounded-lg px-3 py-2 hover:bg-slate-100">
            Products
          </Link>
          <Link href="/categories" className="rounded-lg px-3 py-2 hover:bg-slate-100">
            Categories
          </Link>
          {user ? (
            <Link href="/orders" className="rounded-lg px-3 py-2 hover:bg-slate-100">
              My orders
            </Link>
          ) : null}
          {user ? (
            <Link href="/account" className="rounded-lg px-3 py-2 hover:bg-slate-100">
              Account
            </Link>
          ) : null}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <CartBadge />
          {isAdmin ? (
            <Link
              href="/admin"
              className={buttonClass("secondary", "sm")}
            >
              <LayoutDashboard className="h-4 w-4" />
              Admin
            </Link>
          ) : null}
          {user ? (
            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </form>
          ) : (
            <Link href="/login" className={buttonClass("primary", "sm")}>
              <LogIn className="h-4 w-4" />
              Log in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row">
        <p className="font-semibold text-slate-700">Souq — single-store shop</p>
        <p>Cash on delivery · Orders confirmed via WhatsApp</p>
      </div>
    </footer>
  );
}
