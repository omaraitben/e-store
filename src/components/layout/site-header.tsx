import Link from "next/link";
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserRound,
} from "lucide-react";

import { getCurrentUser, hasRole } from "@/lib/auth/session";
import { sqlClient } from "@/lib/db";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/cn";

async function getHeaderCounts(userId: string) {
  const [cartRows, notificationRows] = await Promise.all([
    sqlClient.unsafe<{ count: string }[]>(
      `select coalesce(sum(ci.quantity), 0)::text as count
       from cart_items ci join carts c on c.id = ci.cart_id
       where c.user_id = $1`,
      [userId],
    ),
    sqlClient.unsafe<{ count: string }[]>(
      `select count(*)::text as count from notifications
       where user_id = $1 and is_read = false`,
      [userId],
    ),
  ]);
  return {
    cartCount: Number(cartRows[0]?.count ?? 0),
    unreadCount: Number(notificationRows[0]?.count ?? 0),
  };
}

const navLink =
  "rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900";
const iconButton =
  "relative rounded-full p-2.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95";
const dropdownLink =
  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-100 hover:text-slate-900";

export async function SiteHeader() {
  const user = await getCurrentUser();
  const counts = user
    ? await getHeaderCounts(user.id)
    : { cartCount: 0, unreadCount: 0 };
  const staff = user
    ? hasRole(user, "admin") ||
      hasRole(user, "panel_admin") ||
      hasRole(user, "board_manager")
    : false;
  const staffHref =
    user &&
    hasRole(user, "board_manager") &&
    !hasRole(user, "admin") &&
    !hasRole(user, "panel_admin")
      ? "/board"
      : "/admin";

  return (
    <header
      style={{ viewTransitionName: "site-header" }}
      className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white shadow-lg shadow-teal-700/20 transition duration-300 group-hover:scale-105 group-hover:shadow-teal-700/30">
            <ShoppingBag className="h-5 w-5" />
          </span>
          <span className="text-lg font-black tracking-tight text-slate-900">
            Souq
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex">
          <Link className={navLink} href="/products">
            Products
          </Link>
          <Link className={navLink} href="/categories">
            Categories
          </Link>
        </nav>

        <form
          action="/products"
          className="relative ml-auto hidden max-w-sm flex-1 items-center md:flex"
        >
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            name="q"
            placeholder="Search products, stores..."
            aria-label="Search products"
            className="h-10 w-full rounded-full border border-slate-200 bg-slate-50 pl-9 pr-24 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-100"
          />
          <button
            type="submit"
            className="absolute right-1 inline-flex h-8 items-center rounded-full bg-slate-900 px-3 text-xs font-semibold text-white transition hover:bg-slate-800 active:scale-95"
          >
            Search
          </button>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-2">
          {user ? (
            <>
              {staff ? (
                <Link className={cn(navLink, "hidden lg:inline-flex")} href={staffHref}>
                  Staff
                </Link>
              ) : null}
              {user.seller ? (
                <Link className={cn(navLink, "hidden lg:inline-flex")} href="/seller">
                  Seller
                </Link>
              ) : null}
              <Link
                href="/notifications"
                className={iconButton}
                aria-label={`Notifications${counts.unreadCount > 0 ? `, ${counts.unreadCount} unread` : ""}`}
              >
                <Bell className="h-5 w-5" />
                {counts.unreadCount > 0 ? (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {counts.unreadCount > 99 ? "99+" : counts.unreadCount}
                  </span>
                ) : null}
              </Link>
              <Link
                href="/cart"
                className={iconButton}
                aria-label={`Cart${counts.cartCount > 0 ? `, ${counts.cartCount} items` : ""}`}
              >
                <ShoppingBag className="h-5 w-5" />
                {counts.cartCount > 0 ? (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-700 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {counts.cartCount > 99 ? "99+" : counts.cartCount}
                  </span>
                ) : null}
              </Link>
              <details className="group relative hidden sm:block">
                <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full px-1.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 [&::-webkit-details-marker]:hidden">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-slate-800 to-slate-600 text-xs font-bold text-white">
                    {user.fullName.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden max-w-24 truncate lg:inline">
                    {user.username}
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-400 transition group-open:rotate-180" />
                </summary>
                <div className="absolute right-0 mt-2 w-56 origin-top-right animate-dropdown-in rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10">
                  <Link className={dropdownLink} href="/account">
                    <UserRound className="h-4 w-4 text-slate-400" />
                    Profile
                  </Link>
                  <Link className={dropdownLink} href="/orders">
                    <Package className="h-4 w-4 text-slate-400" />
                    My orders
                  </Link>
                  {user.seller ? (
                    <Link className={dropdownLink} href="/seller">
                      <Store className="h-4 w-4 text-slate-400" />
                      Seller dashboard
                    </Link>
                  ) : null}
                  <Link className={dropdownLink} href="/account/addresses">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    Addresses
                  </Link>
                  {staff ? (
                    <Link className={dropdownLink} href={staffHref}>
                      {staffHref === "/board" ? (
                        <ShieldCheck className="h-4 w-4 text-slate-400" />
                      ) : (
                        <LayoutDashboard className="h-4 w-4 text-slate-400" />
                      )}
                      Staff dashboard
                    </Link>
                  ) : null}
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-600 transition hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </form>
                </div>
              </details>
            </>
          ) : (
            <>
              <Link className={navLink} href="/login">
                Sign in
              </Link>
              <Link
                className="inline-flex h-9 items-center rounded-full bg-teal-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 active:scale-95"
                href="/register"
              >
                Create account
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="border-t border-slate-100 px-4 py-2 md:hidden">
        <div className="flex items-center gap-1 overflow-x-auto">
          <Link className={navLink} href="/products">
            Products
          </Link>
          <Link className={navLink} href="/categories">
            Categories
          </Link>
          {user ? (
            <>
              <Link className={navLink} href="/orders">
                Orders
              </Link>
              <Link className={navLink} href="/account">
                Account
              </Link>
              {user.seller ? (
                <Link className={navLink} href="/seller">
                  Seller
                </Link>
              ) : null}
              <Link className={navLink} href="/cart">
                Cart {counts.cartCount > 0 ? `(${counts.cartCount})` : ""}
              </Link>
              {staff ? (
                <Link className={navLink} href={staffHref}>
                  Staff
                </Link>
              ) : null}
              <form action={logoutAction}>
                <button className={navLink} type="submit">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link className={navLink} href="/login">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white/80">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-teal-600 to-emerald-700 text-white">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <p className="text-sm font-bold text-slate-900">
              Souq — multi-vendor marketplace
            </p>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Every order is split per seller and confirmed inside the app.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
          <Link href="/products" className="transition hover:text-teal-800">
            Shop
          </Link>
          <Link href="/categories" className="transition hover:text-teal-800">
            Categories
          </Link>
          <Link href="/orders" className="transition hover:text-teal-800">
            Orders
          </Link>
          <Link href="/account" className="transition hover:text-teal-800">
            My account
          </Link>
        </nav>
      </div>
    </footer>
  );
}
