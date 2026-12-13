import { sql, type SQL } from "drizzle-orm";
import { notifications } from "@/db/schema";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Stable keyset pagination for notifications.
 * Keep the timestamp as text from PostgreSQL so microseconds are not lost
 * when a JavaScript Date is serialized to milliseconds.
 */
export function notificationCursorCondition(after: string, afterId?: string | null): SQL {
  const later = sql`${notifications.createdAt} > ${after}::timestamptz`;
  if (!afterId || !UUID_PATTERN.test(afterId)) return later;

  return sql`(
    ${notifications.createdAt} > ${after}::timestamptz
    OR (
      ${notifications.createdAt} = ${after}::timestamptz
      AND ${notifications.id} > ${afterId}::uuid
    )
  )`;
}
