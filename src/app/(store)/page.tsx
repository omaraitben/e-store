import Link from "next/link";
import { ArrowRight, Banknote, MessageCircle, Truck } from "lucide-react";

import { ProductCard } from "@/components/products/product-card";
import { buttonClass } from "@/components/ui/button";
import { listCategories, listProducts } from "@/lib/store";

export const metadata = { title: "Home" };

export default async function HomePage() {
  const [products, categories] = await Promise.all([
    listProducts({ activeOnly: true }),
    listCategories(),
  ]);
  const featured = products.slice(0, 6);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <section className="overflow-hidden rounded-3xl bg-teal-800 px-6 py-12 text-white sm:px-10">
        <p className="text-sm font-semibold uppercase tracking-widest text-teal-200">
          Single-store shop
        </p>
        <h1 className="mt-3 max-w-2xl text-3xl font-bold sm:text-4xl">
          Quality products, cash on delivery
        </h1>
        <p className="mt-3 max-w-xl text-teal-100">
          Browse the catalog, place your order, and confirm it with us on
          WhatsApp. Simple and fast.
        </p>
        <div className="mt-6">
          <Link href="/products" className={buttonClass("secondary", "lg")}>
            Browse products <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          { icon: Truck, title: "Fast delivery", text: "Delivered to your city, pay when you receive." },
          { icon: Banknote, title: "Cash on delivery", text: "No prepayment needed." },
          { icon: MessageCircle, title: "WhatsApp confirmation", text: "Confirm your order directly with the store." },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <Icon className="h-6 w-6 text-teal-700" />
            <h2 className="mt-2 font-semibold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">{text}</p>
          </div>
        ))}
      </section>

      {categories.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-xl font-bold text-slate-900">Categories</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/products?category=${c.slug}`}
                className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-teal-600 hover:text-teal-700"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-10">
        <div className="flex items-end justify-between">
          <h2 className="text-xl font-bold text-slate-900">Featured products</h2>
          <Link href="/products" className="text-sm font-semibold text-teal-700 hover:underline">
            View all
          </Link>
        </div>
        {featured.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
            No products yet. The admin can add products from the dashboard.
          </p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
