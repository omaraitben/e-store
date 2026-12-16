/**
 * Server-only authentication.
 *
 * Accounts are hardcoded in `private/users.json` (one admin/seller and
 * one customer). That file lives outside `public/` and `src/`, is read
 * with `fs` here only, and is never imported by client code — browsers
 * cannot reach it. There is intentionally NO register / create-admin
 * code path: the admin cannot add other admins (or any other account).
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";

import { env, getJwtSecret } from "@/lib/env";
import type { Role } from "@/lib/types";

export const SESSION_COOKIE = "estore_session";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  phone: string | null;
  /** Admin (seller) WhatsApp number used for order messages. */
  whatsapp: string | null;
};

type StoredUser = AuthUser & { passwordHash: string };

let cachedUsers: StoredUser[] | null = null;

async function loadUsers(): Promise<StoredUser[]> {
  if (cachedUsers) return cachedUsers;
  const file = path.join(process.cwd(), "private", "users.json");
  const raw = await readFile(file, "utf8");
  const parsed = JSON.parse(raw) as { users?: StoredUser[] };
  const users = (parsed.users ?? []).filter(
    (u) => u && u.email && u.passwordHash && (u.role === "admin" || u.role === "customer"),
  );
  cachedUsers = users;
  return users;
}

function toAuthUser(u: StoredUser): AuthUser {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    phone: u.phone ?? null,
    whatsapp: u.whatsapp ?? null,
  };
}

export async function getAdminUser(): Promise<AuthUser | null> {
  const users = await loadUsers();
  const admin = users.find((u) => u.role === "admin");
  return admin ? toAuthUser(admin) : null;
}

export async function verifyCredentials(
  email: string,
  password: string,
): Promise<AuthUser | null> {
  const users = await loadUsers();
  const user = users.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
  );
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return null;
  return toAuthUser(user);
}

const getSecretKey = () => new TextEncoder().encode(getJwtSecret());

export async function createSession(user: AuthUser) {
  const expires = new Date(
    Date.now() + env.JWT_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
  );
  const token = await new SignJWT({ email: user.email, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${env.JWT_EXPIRES_IN_DAYS}d`)
    .sign(getSecretKey());
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });
    if (typeof payload.sub !== "string") return null;
    const users = await loadUsers();
    const user = users.find((u) => u.id === payload.sub);
    if (!user || user.role !== payload.role) return null;
    return toAuthUser(user);
  } catch {
    return null;
  }
});

/** Require any logged-in user; redirects to /login otherwise. */
export async function requireUser(returnTo?: string): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(
      returnTo ? `/login?next=${encodeURIComponent(returnTo)}` : "/login",
    );
  }
  return user;
}

/** Require the single admin (who is also the seller). */
export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireUser("/admin");
  if (user.role !== "admin") redirect("/forbidden");
  return user;
}

export const isAdmin = (user: AuthUser | null) => user?.role === "admin";
