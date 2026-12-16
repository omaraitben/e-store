"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-widest text-red-600">
        Server error
      </p>
      <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900">
        Something went wrong
      </h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        We couldn&apos;t load this page right now. Please try again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-8 inline-flex items-center rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
      >
        Try again
      </button>
    </div>
  );
}
