import Link from "next/link";

import { Badge } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireUser("/account");
  const isAdmin = user.role === "admin";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold text-slate-900">Account</h1>
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-700 text-lg font-bold text-white">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-slate-900">{user.name}</p>
            <p className="text-sm text-slate-500">{user.email}</p>
          </div>
          <Badge tone={isAdmin ? "bg-teal-50 text-teal-700 ring-teal-200" : "bg-slate-100 text-slate-700 ring-slate-200"}>
            {isAdmin ? "Admin / Seller" : "Customer"}
          </Badge>
        </div>
        <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Phone</dt>
            <dd className="font-medium text-slate-800">{user.phone ?? "—"}</dd>
          </div>
          {isAdmin && user.whatsapp ? (
            <div>
              <dt className="text-slate-500">Store WhatsApp</dt>
              <dd className="font-medium text-slate-800">{user.whatsapp}</dd>
            </div>
          ) : null}
        </dl>
        <p className="mt-6 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
          Accounts are fixed by the store owner in a server-only file. There is
          no self-registration and the admin cannot create other admins.
        </p>
        <div className="mt-5 flex gap-2">
          <Link href="/orders" className={buttonClass("secondary", "md")}>My orders</Link>
          {isAdmin ? (
            <Link href="/admin" className={buttonClass("primary", "md")}>Admin dashboard</Link>
          ) : null}
        </div>
      </section>
    </div>
  );
}
