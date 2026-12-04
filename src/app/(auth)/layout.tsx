import Link from "next/link";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-lg font-black text-white">
              S
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Souq
            </span>
          </Link>
          <Link href="/products" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            Continue shopping
          </Link>
        </div>
      </div>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
