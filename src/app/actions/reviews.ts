"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  notifications,
  reviewImages,
  reviewModerationActions,
  reviewReports,
  reviews,
  roles,
  sellers,
  userRoles,
  users,
} from "@/lib/db/schema";
import { getCurrentUser, hasPermission } from "@/lib/auth/session";
import { getReviewEligibility } from "@/lib/reviews";
import { actionError, actionSuccess, type ActionResult } from "@/lib/http";
import { firstError, formString } from "@/lib/form";
import { moderationSchema, reviewReportSchema, reviewSchema } from "@/lib/validation";
import { saveUploadedImage } from "@/lib/upload";
import { recordAudit } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";
import { recordAnalyticsEvent } from "@/lib/analytics";

export async function submitReviewAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return actionError("Please sign in again.");

  const parsed = reviewSchema.safeParse({
    orderItemId: formString(formData, "orderItemId"),
    rating: formString(formData, "rating"),
    title: formString(formData, "title"),
    comment: formString(formData, "comment"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  const eligible = await getReviewEligibility(user.id, parsed.data.orderItemId);
  if (!eligible) {
    return actionError(
      "You can only review delivered items from your own orders that have not been reviewed yet.",
    );
  }

  const reviewId = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(reviews)
      .values({
        userId: user.id,
        productId: eligible.productId,
        orderItemId: eligible.itemId,
        rating: parsed.data.rating,
        title: parsed.data.title || null,
        comment: parsed.data.comment,
        status: "pending",
      })
      .returning({ id: reviews.id });

    const files = formData
      .getAll("images")
      .filter((value): value is File => value instanceof File && value.size > 0)
      .slice(0, 3);

    for (const [index, file] of files.entries()) {
      const imageUrl = await saveUploadedImage(file);
      await tx.insert(reviewImages).values({
        reviewId: created.id,
        imageUrl,
        position: index,
      });
    }

    return created.id;
  });

  const [sellerRow] = await db
    .select({ userId: sellers.userId })
    .from(sellers)
    .where(eq(sellers.id, eligible.sellerId))
    .limit(1);
  if (sellerRow) {
    await createNotification({
      userId: sellerRow.userId,
      title: "New product review",
      message: "A customer submitted a review for one of your products. It is pending moderation.",
      type: "new_review",
      relatedEntityType: "review",
      relatedEntityId: reviewId,
    });
  }

  await recordAudit({
    userId: user.id,
    action: "review_submitted",
    entityType: "review",
    entityId: reviewId,
    newValues: { rating: parsed.data.rating, status: "pending" },
  });
  await recordAnalyticsEvent({
    userId: user.id,
    eventType: "review_submitted",
    entityType: "review",
    entityId: reviewId,
  });

  revalidatePath("/orders");
  revalidatePath("/account");
  revalidatePath("/account/reviews");
  revalidatePath("/products", "layout");
  return actionSuccess("Thanks! Your review is pending moderation.");
}

export async function reportReviewAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return actionError("Please sign in to report a review.");

  const parsed = reviewReportSchema.safeParse({
    reviewId: formString(formData, "reviewId"),
    reason: formString(formData, "reason"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  const [review] = await db
    .select({ id: reviews.id, status: reviews.status })
    .from(reviews)
    .where(eq(reviews.id, parsed.data.reviewId))
    .limit(1);
  if (!review) return actionError("Review not found.");

  const [duplicate] = await db
    .select({ id: reviewReports.id })
    .from(reviewReports)
    .where(
      and(
        eq(reviewReports.reviewId, parsed.data.reviewId),
        eq(reviewReports.reportedBy, user.id),
        eq(reviewReports.status, "pending"),
      ),
    )
    .limit(1);
  if (duplicate) return actionSuccess("You already reported this review.");

  const [report] = await db
    .insert(reviewReports)
    .values({
      reviewId: parsed.data.reviewId,
      reportedBy: user.id,
      reason: parsed.data.reason,
    })
    .returning({ id: reviewReports.id });

  const moderatorRole = await db
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.name, "board_manager"))
    .limit(1);
  if (moderatorRole[0]) {
    const moderators = await db
      .select({ userId: userRoles.userId })
      .from(userRoles)
      .where(eq(userRoles.roleId, moderatorRole[0].id));
    for (const moderator of moderators) {
      await createNotification({
        userId: moderator.userId,
        title: "Review reported",
        message: "A review was reported and needs moderation.",
        type: "system",
        relatedEntityType: "review_report",
        relatedEntityId: report.id,
      });
    }
  }

  await recordAudit({
    userId: user.id,
    action: "review_reported",
    entityType: "review_report",
    entityId: report.id,
    newValues: { reviewId: parsed.data.reviewId },
  });

  revalidatePath("/board");
  return actionSuccess("Report submitted. Thank you.");
}

export async function moderateReviewAction(
  _previous: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!hasPermission(user, "reviews.moderate") || !user) {
    return actionError("You do not have permission to moderate reviews.");
  }

  const parsed = moderationSchema.safeParse({
    reviewId: formString(formData, "reviewId"),
    action: formString(formData, "action"),
    reason: formString(formData, "reason"),
  });
  if (!parsed.success) return actionError(firstError(parsed.error.issues));

  const [review] = await db
    .select()
    .from(reviews)
    .where(eq(reviews.id, parsed.data.reviewId))
    .limit(1);
  if (!review) return actionError("Review not found.");

  const nextStatus =
    parsed.data.action === "approve"
      ? "approved"
      : parsed.data.action === "reject"
        ? "rejected"
        : parsed.data.action === "hide"
          ? "hidden"
          : "approved";

  if (nextStatus === review.status) {
    return actionSuccess("Review status is already up to date.");
  }

  await db.transaction(async (tx) => {
    await tx
      .update(reviews)
      .set({ status: nextStatus, updatedAt: new Date() })
      .where(eq(reviews.id, review.id));
    await tx.insert(reviewModerationActions).values({
      reviewId: review.id,
      moderatorId: user.id,
      action: parsed.data.action,
      oldStatus: review.status,
      newStatus: nextStatus,
      reason: parsed.data.reason || null,
    });
    if (nextStatus === "hidden" || nextStatus === "rejected") {
      await tx
        .update(reviewReports)
        .set({
          status: "reviewed",
          resolvedBy: user.id,
          resolvedAt: new Date(),
        })
        .where(
          and(
            eq(reviewReports.reviewId, review.id),
            inArray(reviewReports.status, ["pending"]),
          ),
        );
    }
  });

  await createNotification({
    userId: review.userId,
    title:
      nextStatus === "approved"
        ? "Review approved"
        : nextStatus === "rejected"
          ? "Review rejected"
          : "Review hidden",
    message:
      nextStatus === "approved"
        ? "Your review is now visible publicly."
        : "Your review was moderated. Open your account to see details.",
    type:
      nextStatus === "approved"
        ? "review_approved"
        : nextStatus === "rejected"
          ? "review_rejected"
          : "system",
    relatedEntityType: "review",
    relatedEntityId: review.id,
  });

  await recordAudit({
    userId: user.id,
    action: `review_${parsed.data.action}`,
    entityType: "review",
    entityId: review.id,
    oldValues: { status: review.status },
    newValues: { status: nextStatus, reason: parsed.data.reason || null },
  });

  revalidatePath("/board");
  revalidatePath("/admin/reviews");
  revalidatePath("/account/reviews");
  revalidatePath("/products", "layout");
  return actionSuccess(`Review ${nextStatus}.`);
}

export async function resolveReportAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!hasPermission(user, "reviews.moderate") || !user) return;

  const reportId = formString(formData, "reportId");
  const resolution = formString(formData, "resolution");
  if (!reportId) return;

  await db
    .update(reviewReports)
    .set({
      status: resolution === "dismissed" ? "dismissed" : "reviewed",
      resolvedBy: user.id,
      resolvedAt: new Date(),
    })
    .where(eq(reviewReports.id, reportId));

  await recordAudit({
    userId: user.id,
    action: "review_report_resolved",
    entityType: "review_report",
    entityId: reportId,
    newValues: { resolution },
  });

  revalidatePath("/board");
  revalidatePath("/admin/reviews");
}

export async function notifyReviewOwner(
  userId: string,
  title: string,
  message: string,
  reviewId: string,
) {
  await db.insert(notifications).values({
    userId,
    title,
    message,
    notificationType: "system",
    relatedEntityType: "review",
    relatedEntityId: reviewId,
  });
}

export async function getModeratorUserIds() {
  const rows = await db
    .select({ userId: userRoles.userId })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(inArray(roles.name, ["admin", "board_manager"]));
  return rows.map((row) => row.userId);
}

export async function getAuthorsForReview(reviewId: string) {
  const [row] = await db
    .select({ userId: reviews.userId, productId: reviews.productId })
    .from(reviews)
    .where(eq(reviews.id, reviewId))
    .limit(1);
  return row ?? null;
}

export async function getUserByIdSafe(userId: string) {
  const [row] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return row ?? null;
}
