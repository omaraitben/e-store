import { db } from "@/lib/db";
import { analyticsEvents } from "@/lib/db/schema";

type EventInput = {
  userId?: string | null;
  sessionId?: string | null;
  eventType: string;
  entityType?: string | null;
  entityId?: string | null;
  sellerId?: string | null;
  metadata?: Record<string, unknown> | null;
};

export async function recordAnalyticsEvent(input: EventInput) {
  try {
    await db.insert(analyticsEvents).values({
      userId: input.userId ?? null,
      sessionId: input.sessionId ?? null,
      eventType: input.eventType,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      sellerId: input.sellerId ?? null,
      metadata: input.metadata ?? null,
    });
  } catch {
    // Analytics must never break a user-facing operation.
  }
}
