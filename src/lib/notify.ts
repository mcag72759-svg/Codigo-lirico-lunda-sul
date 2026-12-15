import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { notificationPreferences, notifications, users } from "@/db/schema";
import type { NotificationKind } from "@/lib/constants";
import { sendInterwebSms } from "@/lib/communications/interweb-sms";

// Guarda a notificação interna e respeita a preferência SMS apenas para números verificados.
export async function notify(input: {
  recipientId: string;
  actorId: string | null;
  kind: NotificationKind;
  body: string;
  postId?: string | null;
  href?: string | null;
}): Promise<void> {
  try {
    await deliverNotification(input);
  } catch {
    // The primary comment/reaction/message is already committed; notification failure must not cause a duplicate retry.
    console.error("[notifications] Delivery failed.");
  }
}

async function deliverNotification(input: {
  recipientId: string;
  actorId: string | null;
  kind: NotificationKind;
  body: string;
  postId?: string | null;
  href?: string | null;
}): Promise<void> {
  if (input.actorId && input.recipientId === input.actorId) return;

  const db = getDb();
  const [preference] = await db
    .select({
      inAppEnabled: notificationPreferences.inAppEnabled,
      smsEnabled: notificationPreferences.smsEnabled,
    })
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, input.recipientId))
    .limit(1);

  if (preference?.inAppEnabled !== false) {
    await db.insert(notifications).values({
      recipientId: input.recipientId,
      actorId: input.actorId,
      kind: input.kind,
      body: input.body.slice(0, 300),
      postId: input.postId ?? null,
      href: input.href ?? null,
    });
  }

  if (!preference?.smsEnabled || !["mensagem", "resposta", "aviso", "oportunidade", "sistema"].includes(input.kind)) return;

  const [recipient] = await db
    .select({ phone: users.phone, phoneVerifiedAt: users.phoneVerifiedAt })
    .from(users)
    .where(eq(users.id, input.recipientId))
    .limit(1);

  if (!recipient?.phone || !recipient.phoneVerifiedAt) return;

  try {
    await sendInterwebSms(
      recipient.phone,
      "Código Lírico: " + input.body.slice(0, 145),
    );
  } catch {
    // A falha do fornecedor SMS não pode impedir a reacção, mensagem ou publicação principal.
  }
}
