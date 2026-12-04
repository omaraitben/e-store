import { cache } from "react";
import { cookies, headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { and, eq, gt, isNull } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  permissions as permissionsTable,
  rolePermissions,
  roles as rolesTable,
  sellers,
  userRoles,
  userSessions,
  users,
} from "@/lib/db/schema";
import { env } from "@/lib/env";
import type { PermissionName, RoleName } from "@/lib/permissions";

export const SESSION_COOKIE = "estore_session";

export type AuthUser = {
  id: string;
  fullName: string;
  username: string;
  email: string;
  phoneNumber: string | null;
  roles: RoleName[];
  permissions: (PermissionName | "*")[];
  seller: {
    id: string;
    storeName: string;
    isActive: boolean;
    whatsappNumber: string;
  } | null;
};

type SessionPayload = {
  sub: string;
  sid: string;
};

const secret = new TextEncoder().encode(env.JWT_SECRET);

async function signSessionToken(userId: string, sessionId: string) {
  return new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${env.JWT_EXPIRES_IN_DAYS}d`)
    .sign(secret);
}

export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });
    if (
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string"
    ) {
      return null;
    }
    return { sub: payload.sub, sid: payload.sid };
  } catch {
    return null;
  }
}

export async function createSession(userId: string) {
  const requestHeaders = await headers();
  const expiresAt = new Date(
    Date.now() + env.JWT_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
  );

  const ipAddress = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();

  const [session] = await db
    .insert(userSessions)
    .values({
      userId,
      expiresAt,
      userAgent: requestHeaders.get("user-agent") ?? null,
      ipAddress: ipAddress && ipAddress.length > 0 ? ipAddress : null,
    })
    .returning();

  const token = await signSessionToken(userId, session.id);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    const payload = await verifySessionToken(token);
    if (payload) {
      await db
        .update(userSessions)
        .set({ revokedAt: new Date() })
        .where(eq(userSessions.id, payload.sid));
    }
  }
  cookieStore.delete(SESSION_COOKIE);
}

async function loadUser(userId: string): Promise<AuthUser | null> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user || user.isBanned || !user.isActive) {
    return null;
  }

  const roleRows = await db
    .select({ name: rolesTable.name })
    .from(userRoles)
    .innerJoin(rolesTable, eq(userRoles.roleId, rolesTable.id))
    .where(eq(userRoles.userId, userId));

  const permissionRows = await db
    .select({ name: permissionsTable.name })
    .from(userRoles)
    .innerJoin(rolePermissions, eq(rolePermissions.roleId, userRoles.roleId))
    .innerJoin(
      permissionsTable,
      eq(rolePermissions.permissionId, permissionsTable.id),
    )
    .where(eq(userRoles.userId, userId));

  const [sellerRow] = await db
    .select()
    .from(sellers)
    .where(eq(sellers.userId, userId))
    .limit(1);

  const roleNames = roleRows.map((row) => row.name as RoleName);
  const isAdmin = roleNames.includes("admin");

  return {
    id: user.id,
    fullName: user.fullName,
    username: user.username,
    email: user.email,
    phoneNumber: user.phoneNumber,
    roles: roleNames,
    permissions: isAdmin
      ? ["*"]
      : (permissionRows.map((row) => row.name as PermissionName) ?? []),
    seller: sellerRow
      ? {
          id: sellerRow.id,
          storeName: sellerRow.storeName,
          isActive: sellerRow.isActive,
          whatsappNumber: sellerRow.whatsappNumber,
        }
      : null,
  };
}

export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const [session] = await db
    .select()
    .from(userSessions)
    .where(
      and(
        eq(userSessions.id, payload.sid),
        eq(userSessions.userId, payload.sub),
        isNull(userSessions.revokedAt),
        gt(userSessions.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!session) return null;

  return loadUser(payload.sub);
});

export function hasPermission(
  user: AuthUser | null,
  permission: PermissionName,
): boolean {
  if (!user) return false;
  if (user.permissions.includes("*")) return true;
  return user.permissions.includes(permission);
}

export function hasRole(user: AuthUser | null, role: RoleName): boolean {
  return Boolean(user?.roles.includes(role));
}

export function isAdmin(user: AuthUser | null): boolean {
  return hasRole(user, "admin");
}

export function isStaff(user: AuthUser | null): boolean {
  return (
    hasRole(user, "admin") ||
    hasRole(user, "panel_admin") ||
    hasRole(user, "board_manager")
  );
}
