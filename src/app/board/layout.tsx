import Link from "next/link";

import { requirePermission } from "@/lib/auth/guards";
import { hasPermission } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/permissions";
import { logoutAction } from "@/app/actions/auth";

export default async function BoardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePermission(PERMISSIONS.reviewsView);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/board" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sm font-black text-white">
              B
            </span>
            <span className="text-sm font-bold text-slate-900">Moderation board</span>
          </Link>
          <nav className="flex gap-1">
            <Link
              href="/board"
              className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Reviews
            </Link>
            <Link
              href="/board?tab=reports"
              className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Reports
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/"
              className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Store
            </Link>
            {hasPermission(user, PERMISSIONS.analyticsView) ? (
              <Link
                href="/admin"
                className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Admin
              </Link>
            ) : null}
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
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
