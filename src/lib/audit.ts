import { headers } from "next/headers";

import { db } from "@/lib/db";
import { auditLogs } from "@/lib/db/schema";

type AuditInput = {
  userId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
};

/**
 * Never pass passwords, tokens, or payment credentials in old/new values.
 */
export async function recordAudit(input: AuditInput) {
  try {
    const requestHeaders = await headers();
    const forwarded = requestHeaders.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim();

    await db.insert(auditLogs).values({
      userId: input.userId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      oldValues: input.oldValues ?? null,
      newValues: input.newValues ?? null,
      ipAddress: ip && ip.length > 0 ? ip : null,
      userAgent: requestHeaders.get("user-agent") ?? null,
    });
  } catch {
    // Audit failures must not break the primary operation.
  }
}
