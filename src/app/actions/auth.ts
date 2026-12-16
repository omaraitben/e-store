"use server";

import { redirect } from "next/navigation";

import {
  createSession,
  destroySession,
  verifyCredentials,
} from "@/lib/auth";

export type LoginState = { error?: string };

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");

  const user = await verifyCredentials(email, password);
  if (!user) {
    return { error: "Invalid email or password." };
  }
  try {
    await createSession(user);
  } catch (err) {
    console.error("Failed to create session", err);
    return { error: "Authentication is not configured on the server." };
  }

  if (next.startsWith("/") && !next.startsWith("//")) redirect(next);
  redirect(user.role === "admin" ? "/admin" : "/orders");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
