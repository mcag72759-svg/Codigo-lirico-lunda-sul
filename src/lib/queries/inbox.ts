import "server-only";
import { and, count, desc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/db/client";
import { conversationMembers, conversations, messages, notificationPreferences, notifications, staff, users } from "@/db/schema";
import { scoreConversa, scoreMensageiro } from "@/lib/algorithms/engine";

export const getUnreadNotificationCount = cache(async (userId: string): Promise<number> => {
  const [row] = await getDb()
    .select({ total: count() })
    .from(notifications)
    .where(and(eq(notifications.recipientId, userId), isNull(notifications.readAt)));
  return Number(row?.total ?? 0);
});

export const getUnreadMessageCount = cache(async (userId: string): Promise<number> => {
  const [staffAccount] = await getDb().select({ userId: staff.userId }).from(staff).where(eq(staff.userId, userId)).limit(1);
  if (staffAccount) return 0;
  const [row] = await getDb()
    .select({ total: sql<number>`count(*)::int` })
    .from(messages)
    .innerJoin(conversationMembers, eq(conversationMembers.conversationId, messages.conversationId))
    .where(and(
      eq(conversationMembers.userId, userId),
      sql`${messages.senderId} is distinct from ${userId}`,
      sql`${messages.createdAt} > coalesce(${conversationMembers.lastReadAt}, 'epoch'::timestamptz)`,
      sql`not exists (select 1 from conversation_members cm join staff s on s.user_id = cm.user_id where cm.conversation_id = ${conversationMembers.conversationId})`,
    ));
  return Number(row?.total ?? 0);
});

export async function getNotifications(userId: string) {
  const rows = await getDb()
    .select({
      id: notifications.id,
      kind: notifications.kind,
      body: notifications.body,
      href: notifications.href,
      postId: notifications.postId,
      readAt: notifications.readAt,
      createdAt: notifications.createdAt,
      actorName: users.displayName,
      actorUsername: users.username,
    })
    .from(notifications)
    .leftJoin(users, eq(users.id, notifications.actorId))
    .where(eq(notifications.recipientId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(60);
  const now = Date.now();
  return rows.sort((a, b) => {
    const ageA = Math.max(0, (now - new Date(a.createdAt).getTime()) / 3_600_000);
    const ageB = Math.max(0, (now - new Date(b.createdAt).getTime()) / 3_600_000);
    return scoreMensageiro(b.kind, ageB) - scoreMensageiro(a.kind, ageA);
  });
}

export type ConversationRow = {
  id: string;
  kind: string;
  subject: string | null;
  titulo: string | null;
  username: string | null;
  avatarUrl: string | null;
  ultima: string | null;
  ultimaEm: Date;
  naoLidas: number;
};

export type InboxTab = "entrada" | "nao_lidas" | "negociacoes";

export async function getConversations(userId: string, tab: InboxTab, searchQuery = ""): Promise<ConversationRow[]> {
  const [staffAccount] = await getDb().select({ userId: staff.userId }).from(staff).where(eq(staff.userId, userId)).limit(1);
  if (staffAccount) return [];
  const search = searchQuery.trim().slice(0, 80);
  const pattern = `%${search}%`;
  const searchFilter = search
    ? sql`and (
        coalesce(c.subject, '') ilike ${pattern}
        or exists (
          select 1 from conversation_members cm
          join users u on u.id = cm.user_id
          where cm.conversation_id = c.id and cm.user_id <> ${userId}
            and (u.display_name ilike ${pattern} or u.username ilike ${pattern})
        )
        or exists (
          select 1 from messages sm
          where sm.conversation_id = c.id and sm.body ilike ${pattern}
        )
      )`
    : sql``;

  const rows = (await getDb().execute(sql`
    select
      c.id,
      c.kind,
      c.subject,
      coalesce(c.subject, (
        select u.display_name from conversation_members cm
        join users u on u.id = cm.user_id
        where cm.conversation_id = c.id and cm.user_id <> ${userId}
        limit 1
      )) as titulo,
      (
        select u.username from conversation_members cm
        join users u on u.id = cm.user_id
        where cm.conversation_id = c.id and cm.user_id <> ${userId}
        limit 1
      ) as username,
      (
        select u.avatar_url from conversation_members cm
        join users u on u.id = cm.user_id
        where cm.conversation_id = c.id and cm.user_id <> ${userId}
        limit 1
      ) as "avatarUrl",
      (select m.body from messages m where m.conversation_id = c.id order by m.created_at desc limit 1) as ultima,
      coalesce(c.last_message_at, c.created_at) as "ultimaEm",
      (
        select count(*)::int from messages m
        where m.conversation_id = c.id
          and m.sender_id is distinct from ${userId}
          and (me.last_read_at is null or m.created_at > me.last_read_at)
      ) as "naoLidas"
    from conversation_members me
    join conversations c on c.id = me.conversation_id
    where me.user_id = ${userId}
      and not exists (
        select 1 from conversation_members staff_member
        inner join staff staff_access on staff_access.user_id = staff_member.user_id
        where staff_member.conversation_id = c.id
      )
    ${searchFilter}
    order by "ultimaEm" desc
    limit 100
  `)) as unknown as ConversationRow[];

  const filtered = tab === "nao_lidas" ? rows.filter((row) => row.naoLidas > 0)
    : tab === "negociacoes" ? rows.filter((row) => row.kind === "negociacao") : rows;
  const now = Date.now();
  return filtered.sort((a, b) => scoreConversa(b.naoLidas, b.ultimaEm, now) - scoreConversa(a.naoLidas, a.ultimaEm, now));
}

export async function getConversationForMember(conversationId: string, userId: string) {
  const db = getDb();
  const [staffAccount] = await db.select({ userId: staff.userId }).from(staff).where(eq(staff.userId, userId)).limit(1);
  if (staffAccount) return null;
  const [conversation] = await db
    .select({ id: conversations.id, kind: conversations.kind, subject: conversations.subject })
    .from(conversationMembers)
    .innerJoin(conversations, eq(conversations.id, conversationMembers.conversationId))
    .where(and(eq(conversationMembers.conversationId, conversationId), eq(conversationMembers.userId, userId)))
    .limit(1);
  if (!conversation) return null;

  const others = await db
    .select({ id: users.id, username: users.username, displayName: users.displayName })
    .from(conversationMembers)
    .innerJoin(users, eq(users.id, conversationMembers.userId))
    .where(and(eq(conversationMembers.conversationId, conversationId), ne(conversationMembers.userId, userId)));

  if (others.length > 0) {
    const staffParticipants = await db.select({ userId: staff.userId }).from(staff).where(inArray(staff.userId, others.map((other) => other.id)));
    if (staffParticipants.length > 0) return null;
  }

  return { ...conversation, others };
}

export async function getMessages(conversationId: string) {
  const rows = await getDb()
    .select({
      id: messages.id,
      body: messages.body,
      createdAt: messages.createdAt,
      senderId: messages.senderId,
      senderName: users.displayName,
    })
    .from(messages)
    .leftJoin(users, eq(users.id, messages.senderId))
    .where(eq(messages.conversationId, conversationId))
    .orderBy(desc(messages.createdAt))
    .limit(100);
  return rows.reverse();
}

export async function getNotificationPreferences(userId: string) {
  const [row] = await getDb()
    .select({
      inAppEnabled: notificationPreferences.inAppEnabled,
      soundEnabled: notificationPreferences.soundEnabled,
      smsEnabled: notificationPreferences.smsEnabled,
    })
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, userId))
    .limit(1);
  return row ?? { inAppEnabled: true, soundEnabled: false, smsEnabled: false };
}
