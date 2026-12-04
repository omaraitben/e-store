import type { Metadata } from "next";
import Link from "next/link";

import { getCurrentUser, hasRole } from "@/lib/auth/session";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Access denied" };

export default async function ForbiddenPage() {
  const user = await getCurrentUser();
  const homeHref = !user
    ? "/"
    : hasRole(user, "board_manager") && !hasRole(user, "admin")
      ? "/board"
      : "/account";

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-2xl">
        🔒
      </span>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Access denied</h1>
      <p className="mt-2 text-sm text-slate-600">
        Your account does not have permission to open this page. If you believe
        this is a mistake, contact a platform administrator.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href={homeHref} className={buttonClass("primary", "md")}>
          Go to my dashboard
        </Link>
        <Link href="/" className={buttonClass("secondary", "md")}>
          Back to store
        </Link>
      </div>
    </div>
  );
}
