import { LoaderCircle, Sparkles } from "lucide-react";

import { cn } from "@/lib/cn";

export function PageLoading({
  label = "Loading",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8",
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <div className="overflow-hidden rounded-full bg-slate-200/70">
        <div className="animate-progress-slide h-1 w-1/3 rounded-full bg-gradient-to-r from-teal-500 via-emerald-500 to-teal-500" />
      </div>

      <div className="mt-6 flex items-center gap-2 text-sm font-medium text-slate-500">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-100">
          <LoaderCircle className="h-4 w-4 animate-spin" />
        </span>
        <span>{label}...</span>
        <Sparkles className="h-3.5 w-3.5 text-teal-500" />
      </div>

      <div className="mt-8 space-y-6">
        <div className="space-y-3">
          <div className="skeleton h-8 w-56 rounded-xl" />
          <div className="skeleton h-4 w-80 max-w-full rounded" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
            >
              <div className="skeleton aspect-square w-full rounded-xl" />
              <div className="skeleton mt-4 h-4 w-3/4 rounded" />
              <div className="skeleton mt-2 h-4 w-1/2 rounded" />
              <div className="mt-4 flex items-center justify-between">
                <div className="skeleton h-5 w-20 rounded" />
                <div className="skeleton h-5 w-16 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
