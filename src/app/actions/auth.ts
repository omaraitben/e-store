"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, ne, or } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  carts,
  roles,
  userAddresses,
  userRoles,
  users,
} from "@/lib/db/schema";
import { verifyPassword, hashPassword } from "@/lib/auth/password";
import {
  createSession,
  destroySession,
  getCurrentUser,
} from "@/lib/auth/session";
import { actionError, actionSuccess, type ActionResult } from "@/lib/http";
import { firstError, formBool, formString } from "@/lib/form";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  addressSchema,
  changePasswordSchema,
  loginSchema,
  profileSchema,
  registerSchema,
} from "@/lib/validation";
import { logger } from "@/lib/logger";

export async function registerAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const limit = checkRateLimit("register", 10, 60_000);
  if (!limit.allowed) {
    return actionError("Too many attempts. Please wait a minute and try again.");
  }

  const parsed = registerSchema.safeParse({
    fullName: formString(formData, "fullName"),
    username: formString(formData, "username"),
    email: formString(formData, "email"),
    phoneNumber: formString(formData, "phoneNumber"),
    password: formString(formData, "password"),
  });
  if (!parsed.success) {
    return actionError(firstError(parsed.error.issues));
  }
  const data = parsed.data;

  const [existing] = await db
    .select({ id: users.id, email: users.email, username: users.username })
    .from(users)
    .where(or(eq(users.email, data.email), eq(users.username, data.username)))
    .limit(1);

  if (existing) {
    return actionError(
      existing.email === data.email
        ? "An account with this email already exists."
        : "This username is already taken.",
    );
  }

  const passwordHash = await hashPassword(data.password);

  let userId: string;
  try {
    userId = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(users)
        .values({
          fullName: data.fullName,
          username: data.username,
          email: data.email,
          phoneNumber: data.phoneNumber || null,
          passwordHash,
        })
        .returning({ id: users.id });

      const [userRole] = await tx
        .select({ id: roles.id })
        .from(roles)
        .where(eq(roles.name, "user"))
        .limit(1);

      if (userRole) {
        await tx
          .insert(userRoles)
          .values({ userId: created.id, roleId: userRole.id });
      }
      await tx.insert(carts).values({ userId: created.id });
      return created.id;
    });
  } catch (error) {
    logger.error("register_failed", {
      message: error instanceof Error ? error.message : String(error),
    });
    return actionError("Could not create your account. Please try again.");
  }

  await createSession(userId);
  redirect("/");
}

export async function loginAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    identifier: formString(formData, "identifier"),
    password: formString(formData, "password"),
  });
  if (!parsed.success) {
    return actionError(firstError(parsed.error.issues));
  }

  const identifier = parsed.data.identifier.toLowerCase();
  const limit = checkRateLimit(`login:${identifier}`, 8, 60_000);
  if (!limit.allowed) {
    return actionError("Too many sign-in attempts. Please wait a minute.");
  }

  const [user] = await db
    .select()
    .from(users)
    .where(
      or(eq(users.email, identifier), eq(users.username, parsed.data.identifier)),
    )
    .limit(1);

  if (!user) {
    return actionError("Invalid email/username or password.");
  }
  if (user.isBanned) {
    return actionError("This account has been suspended.");
  }
  if (!user.isActive) {
    return actionError("This account is disabled.");
  }

  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    return actionError("Invalid email/username or password.");
  }

  await createSession(user.id);
  const next = formString(formData, "next");
  redirect(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function updateProfileAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return actionError("You need to sign in again.");

  const parsed = profileSchema.safeParse({
    fullName: formString(formData, "fullName"),
    phoneNumber: formString(formData, "phoneNumber"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  await db
    .update(users)
    .set({
      fullName: parsed.data.fullName,
      phoneNumber: parsed.data.phoneNumber || null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  revalidatePath("/account");
  return actionSuccess("Profile updated.");
}

export async function changePasswordAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return actionError("You need to sign in again.");

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formString(formData, "currentPassword"),
    newPassword: formString(formData, "newPassword"),
    confirmPassword: formString(formData, "confirmPassword"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  const [record] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!record) return actionError("Account not found.");
  const valid = await verifyPassword(
    parsed.data.currentPassword,
    record.passwordHash,
  );
  if (!valid) return actionError("Your current password is incorrect.");

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await db
    .update(users)
    .set({ passwordHash, updatedAt: new Date() })
    .where(eq(users.id, user.id));

  return actionSuccess("Password changed.");
}

async function unsetOtherDefaultAddresses(userId: string, addressId: string) {
  await db
    .update(userAddresses)
    .set({ isDefault: false })
    .where(
      and(
        eq(userAddresses.userId, userId),
        ne(userAddresses.id, addressId),
      ),
    );
}

export async function saveAddressAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return actionError("You need to sign in again.");

  const parsed = addressSchema.safeParse({
    fullName: formString(formData, "fullName"),
    phoneNumber: formString(formData, "phoneNumber"),
    cityId: formString(formData, "cityId"),
    address: formString(formData, "address"),
    additionalInformation: formString(formData, "additionalInformation"),
    isDefault: formBool(formData, "isDefault"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  const addressId = formString(formData, "addressId");

  if (addressId) {
    const [existing] = await db
      .select({ id: userAddresses.id })
      .from(userAddresses)
      .where(
        and(eq(userAddresses.id, addressId), eq(userAddresses.userId, user.id)),
      )
      .limit(1);
    if (!existing) return actionError("Address not found.");

    await db
      .update(userAddresses)
      .set({
        fullName: parsed.data.fullName,
        phoneNumber: parsed.data.phoneNumber,
        cityId: parsed.data.cityId,
        address: parsed.data.address,
        additionalInformation: parsed.data.additionalInformation || null,
        isDefault: parsed.data.isDefault ?? false,
        updatedAt: new Date(),
      })
      .where(eq(userAddresses.id, addressId));
    if (parsed.data.isDefault) {
      await unsetOtherDefaultAddresses(user.id, addressId);
    }
  } else {
    const [created] = await db
      .insert(userAddresses)
      .values({
        userId: user.id,
        fullName: parsed.data.fullName,
        phoneNumber: parsed.data.phoneNumber,
        cityId: parsed.data.cityId,
        address: parsed.data.address,
        additionalInformation: parsed.data.additionalInformation || null,
        isDefault: parsed.data.isDefault ?? false,
      })
      .returning({ id: userAddresses.id });
    if (parsed.data.isDefault) {
      await unsetOtherDefaultAddresses(user.id, created.id);
    }
  }

  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
  return actionSuccess("Address saved.");
}

export async function deleteAddressAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return;

  const addressId = formString(formData, "addressId");
  if (!addressId) return;

  await db
    .delete(userAddresses)
    .where(
      and(eq(userAddresses.id, addressId), eq(userAddresses.userId, user.id)),
    );

  revalidatePath("/account/addresses");
}

export async function setDefaultAddressAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return;

  const addressId = formString(formData, "addressId");
  if (!addressId) return;

  await db
    .update(userAddresses)
    .set({ isDefault: true })
    .where(
      and(eq(userAddresses.id, addressId), eq(userAddresses.userId, user.id)),
    );
  await unsetOtherDefaultAddresses(user.id, addressId);

  revalidatePath("/account/addresses");
}
