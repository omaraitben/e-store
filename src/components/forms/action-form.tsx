"use client";

import { useActionState } from "react";

import type { ActionResult } from "@/lib/http";
import { Alert } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";

export type ActionFormHandler = (
  previous: ActionResult | undefined,
  formData: FormData,
) => Promise<ActionResult>;

export function FormFeedback({ state }: { state: ActionResult | undefined }) {
  if (!state) return null;
  if (state.error) return <Alert tone="error">{state.error}</Alert>;
  if (state.message) return <Alert tone="success">{state.message}</Alert>;
  return null;
}

export function ActionForm({
  action,
  children,
  className,
}: {
  action: ActionFormHandler;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className={cn("space-y-4", className)}>
      <FormFeedback state={state} />
      {children}
    </form>
  );
}
