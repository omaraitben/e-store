import Link from "next/link";
import { Compass, Home } from "lucide-react";

import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-200">
        <Compass className="h-7 w-7" />
      </span>
      <p className="mt-5 text-sm font-semibold uppercase tracking-widest text-teal-700">
        404
      </p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-sm text-slate-600">
        The page you are looking for may have been moved or no longer exists.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/" className={buttonClass("primary", "md")}>
          <Home className="h-4 w-4" />
          Back home
        </Link>
        <Link href="/products" className={buttonClass("secondary", "md")}>
          Browse products
        </Link>
      </div>
    </div>
  );
}
