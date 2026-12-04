import { redirect } from "next/navigation";

import {
  getCurrentUser,
  hasPermission,
  hasRole,
  type AuthUser,
} from "@/lib/auth/session";
import type { PermissionName, RoleName } from "@/lib/permissions";

export async function requireUser(nextPath?: string): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(
      nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login",
    );
  }
  return user;
}

export async function requireGuest(): Promise<void> {
  const user = await getCurrentUser();
  if (user) redirect("/");
}

export async function requirePermission(
  permission: PermissionName,
): Promise<AuthUser> {
  const user = await requireUser();
  if (!hasPermission(user, permission)) redirect("/forbidden");
  return user;
}

export async function requireRole(role: RoleName): Promise<AuthUser> {
  const user = await requireUser();
  if (!hasRole(user, role)) redirect("/forbidden");
  return user;
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireUser();
  if (!hasRole(user, "admin")) redirect("/forbidden");
  return user;
}

export async function requireStaff(): Promise<AuthUser> {
  const user = await requireUser();
  if (
    !hasRole(user, "admin") &&
    !hasRole(user, "panel_admin") &&
    !hasRole(user, "board_manager")
  ) {
    redirect("/forbidden");
  }
  return user;
}

export async function requireSeller() {
  const user = await requireUser();
  if (!hasRole(user, "seller") || !user.seller) {
    redirect("/forbidden");
  }
  return { user, seller: user.seller };
}

export async function requireActiveSeller() {
  const context = await requireSeller();
  if (!context.seller.isActive) redirect("/seller?inactive=1");
  return context;
}
