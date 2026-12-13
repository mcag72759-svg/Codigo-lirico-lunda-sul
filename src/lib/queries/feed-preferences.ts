import "server-only";

import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { feedFeedback } from "@/db/schema";

export async function getFeedFeedbackCount(userId: string): Promise<number> {
  const [row] = await getDb()
    .select({ total: sql<number>`count(*)::int` })
    .from(feedFeedback)
    .where(eq(feedFeedback.userId, userId));
  return Number(row?.total ?? 0);
}
