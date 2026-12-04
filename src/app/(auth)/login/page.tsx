import type { Metadata } from "next";
import Link from "next/link";

import { loginAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/forms/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Card } from "@/components/ui/primitives";
import { requireGuest } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  await requireGuest();
  const { next } = await searchParams;

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sign in</h1>
      <p className="mt-1 text-sm text-slate-600">
        Welcome back. Sign in to manage your cart and orders.
      </p>

      <ActionForm action={loginAction} className="mt-6">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <div>
          <label htmlFor="identifier" className="mb-1.5 block text-sm font-medium text-slate-700">
            Email or username
          </label>
          <input
            id="identifier"
            name="identifier"
            autoComplete="username"
            required
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
          />
        </div>
        <SubmitButton className="w-full" pendingLabel="Signing in...">
          Sign in
        </SubmitButton>
      </ActionForm>

      <p className="mt-6 text-sm text-slate-600">
        New to Souq?{" "}
        <Link href="/register" className="font-semibold text-teal-700 hover:text-teal-800">
          Create an account
        </Link>
      </p>

      <div className="mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
        <p className="font-semibold text-slate-600">Development demo accounts</p>
        <p className="mt-1">admin@example.com / Admin123!</p>
        <p>customer@example.com / Customer123!</p>
      </div>
    </Card>
  );
}
