import "server-only";

import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";

export type NavigationCounts = { unreadMessages: number; unreadNotifications: number };

export async function getNavigationCounts(userId: string): Promise<NavigationCounts> {
  const [row] = await getDb()
    .select({
      unreadMessages: sql<number>`(
        select count(*)::int
        from conversation_members cm
        inner join messages m on m.conversation_id = cm.conversation_id
        where cm.user_id = ${userId}
          and m.sender_id is distinct from ${userId}
          and (cm.last_read_at is null or m.created_at > cm.last_read_at)
      )`,
      unreadNotifications: sql<number>`(
        select count(*)::int
        from notifications n
        where n.recipient_id = ${userId} and n.read_at is null
      )`,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return {
    unreadMessages: Number(row?.unreadMessages ?? 0),
    unreadNotifications: Number(row?.unreadNotifications ?? 0),
  };
}
