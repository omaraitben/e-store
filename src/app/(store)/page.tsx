import Link from "next/link";
import {
  ArrowRight,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";

import { ProductCard } from "@/components/products/product-card";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import { listCategories, listProducts } from "@/lib/catalog";

export default async function HomePage() {
  const [featured, newest, categories] = await Promise.all([
    listProducts({ featured: true, sort: "newest", page: 1, pageSize: 4 }),
    listProducts({ sort: "newest", page: 1, pageSize: 8 }),
    listCategories(),
  ]);

  return (
    <div>
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-teal-950 via-slate-900 to-slate-800">
        <div
          aria-hidden="true"
          className="animate-float-slow absolute -right-24 -top-24 h-80 w-80 rounded-full bg-teal-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-float-slow absolute -bottom-32 right-1/3 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl [animation-delay:1.5s]"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-2xl">
            <p className="animate-fade-up inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-teal-200 ring-1 ring-white/15 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              Multi-vendor marketplace
            </p>
            <h1 className="animate-fade-up mt-5 text-4xl font-black tracking-tight text-white [animation-delay:60ms] sm:text-6xl">
              Everything you need, from sellers you can{" "}
              <span className="bg-gradient-to-r from-teal-300 to-emerald-300 bg-clip-text text-transparent">
                talk to.
              </span>
            </h1>
            <p className="animate-fade-up mt-5 max-w-xl text-base leading-7 text-slate-300 [animation-delay:120ms]">
              Browse independent stores, order from several sellers at once, and
              confirm each order directly with the seller on WhatsApp.
            </p>
            <form
              action="/products"
              className="animate-fade-up mt-8 flex max-w-xl flex-col gap-2 [animation-delay:180ms] sm:flex-row"
            >
              <div className="relative flex-1">
                <ShoppingBag className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  name="q"
                  placeholder="What are you looking for?"
                  aria-label="Search products"
                  className="w-full rounded-xl border border-transparent bg-white py-3.5 pl-11 pr-4 text-sm text-slate-900 shadow-xl shadow-slate-950/20 outline-none transition focus:ring-4 focus:ring-teal-300/40"
                />
              </div>
              <button
                type="submit"
                className={buttonClass("primary", "lg", "group shrink-0")}
              >
                Search products
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </button>
            </form>
            <div className="animate-fade-up mt-6 flex flex-wrap gap-2 [animation-delay:240ms]">
              <Link href="/products?sort=price_asc&inStock=on" className="rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white ring-1 ring-white/20 transition hover:bg-white/20">
                Under budget
              </Link>
              <Link href="/products?sort=popular" className="rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white ring-1 ring-white/20 transition hover:bg-white/20">
                Most popular
              </Link>
              <Link href="/products?featured=on" className="rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white ring-1 ring-white/20 transition hover:bg-white/20">
                Featured
              </Link>
            </div>
            <div className="animate-fade-up mt-10 flex flex-wrap gap-5 text-xs text-slate-300 [animation-delay:300ms]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-teal-300" />
                Verified sellers
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-teal-300" />
                Tracked delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageCircle className="h-4 w-4 text-teal-300" />
                Direct WhatsApp updates
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Shop by category
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Find products grouped by what you need.
            </p>
          </div>
          <Link href="/categories" className="text-sm font-semibold text-teal-700 hover:text-teal-800">
            View all
          </Link>
        </div>
        {categories.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">No categories yet.</p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className="group rounded-2xl border border-slate-200/80 bg-white p-4 text-center text-sm font-semibold text-slate-800 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-teal-300 hover:text-teal-800 hover:shadow-md"
              >
                <span className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 text-slate-500 ring-1 ring-slate-100 transition group-hover:bg-teal-50 group-hover:text-teal-700 group-hover:ring-teal-100">
                  <Store className="h-4 w-4" />
                </span>
                {category.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      {featured.items.length > 0 ? (
        <section className="bg-white py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Featured products
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Hand-picked picks from our sellers.
                </p>
              </div>
              <Link href="/products?featured=on" className="text-sm font-semibold text-teal-700 hover:text-teal-800">
                See more
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {featured.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              New arrivals
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              The latest products added to the marketplace.
            </p>
          </div>
          <Link href="/products?sort=newest" className="text-sm font-semibold text-teal-700 hover:text-teal-800">
            Browse all
          </Link>
        </div>
        {newest.items.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="No products yet"
              description="Once sellers publish products, they will appear here."
            />
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {newest.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-lg">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100 transition group-hover:scale-105">
              <ShoppingBag className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-semibold text-slate-900">
              One checkout, many sellers
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Your cart is split into one order per seller so every store manages
              its own fulfilment.
            </p>
          </div>
          <div className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-lg">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100 transition group-hover:scale-105">
              <MessageCircle className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-semibold text-slate-900">
              Confirm with WhatsApp
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Open a prepared message for each seller. Sending it never marks an
              order paid or confirmed.
            </p>
          </div>
          <div className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-lg">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-100 transition group-hover:scale-105">
              <Truck className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-semibold text-slate-900">Track every step</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Follow status changes per seller order, from pending to delivered.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
