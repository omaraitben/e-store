"use client";

import { useActionState } from "react";

import { loginAction } from "@/app/actions/auth";
import { buttonClass } from "@/components/ui/button";
import { Alert, Field, inputClass } from "@/components/ui/primitives";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(loginAction, {});

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">Log in</h1>
      <p className="mt-1 text-sm text-slate-500">
        This store has fixed accounts only — there is no registration.
      </p>

      {state.error ? (
        <div className="mt-4">
          <Alert tone="error">{state.error}</Alert>
        </div>
      ) : null}

      <form action={action} className="mt-6 space-y-4">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <Field label="Email">
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className={inputClass}
            placeholder="you@store.local"
          />
        </Field>
        <Field label="Password">
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className={inputClass}
          />
        </Field>
        <button
          type="submit"
          disabled={pending}
          className={`${buttonClass("primary", "lg")} w-full`}
        >
          {pending ? "Logging in…" : "Log in"}
        </button>
      </form>

      <div className="mt-6 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
        <p className="font-semibold text-slate-800">Demo accounts</p>
        <p>Admin / seller: admin@store.local · Admin123!</p>
        <p>Customer: customer@store.local · Customer123!</p>
        <p className="mt-1 text-slate-400">
          Change the hashes in <code>private/users.json</code> before production
          (see README).
        </p>
      </div>
    </div>
  );
}
