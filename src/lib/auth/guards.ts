import { redirect } from "next/navigation";

import {
  getCurrentUser,
  hasPermission,
  hasRole,
  type AuthUser,
} from "@/lib/auth/session";
import {
  PERMISSIONS,
  type PermissionName,
  type RoleName,
} from "@/lib/permissions";

type SellerUser = AuthUser & {
  seller: NonNullable<AuthUser["seller"]>;
};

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

export async function requireSeller(nextPath = "/seller"): Promise<SellerUser> {
  const user = await requireUser(nextPath);
  if (!user.seller) redirect("/forbidden");
  return user as SellerUser;
}

export async function requireActiveSeller(
  nextPath = "/seller",
): Promise<SellerUser> {
  const user = await requireSeller(nextPath);
  if (!user.seller.isActive) redirect("/seller?pending=1");
  if (
    !hasRole(user, "seller") ||
    !hasPermission(user, PERMISSIONS.productsCreate)
  ) {
    redirect("/forbidden");
  }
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
