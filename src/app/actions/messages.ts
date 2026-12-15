"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { conversationMembers, conversations, messages, users } from "@/db/schema";
import { type ActionState } from "@/lib/action-state";
import { getStaffMember, requireUser } from "@/lib/auth/guards";
import { CONVERSATION_KINDS, LIMITS } from "@/lib/constants";
import { notify } from "@/lib/notify";
import { isBlockedBetween } from "@/lib/queries/people";
import { firstIssue, messageSchema } from "@/lib/validation";

const startSchema = z.object({
  username: z.string().trim().min(3).max(30),
  kind: z.enum(CONVERSATION_KINDS),
  subject: z.string().trim().max(120).optional(),
});

// Conversa direta reutiliza a existente entre as duas pessoas. Negociação abre sempre uma nova, com assunto.
export async function startConversationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (await getStaffMember(user.id)) return { error: "A equipa Código Lírico não recebe mensagens privadas. Para sinalizar uma publicação fora do âmbito, use Denunciar → Fora do âmbito criativo." };
  const parsed = startSchema.safeParse({
    username: formData.get("username"),
    kind: formData.get("kind") ?? "direta",
    subject: formData.get("subject") ?? undefined,
  });
  if (!parsed.success) return { error: firstIssue(parsed) };

  const db = getDb();
  const [target] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(sql`lower(${users.username}) = ${parsed.data.username.toLowerCase()}`, eq(users.status, "ativo")))
    .limit(1);
  if (!target || target.id === user.id) return { error: "Utilizador não encontrado." };
  if (await getStaffMember(target.id)) return { error: "A conta da equipa Código Lírico não recebe mensagens privadas. Use Denunciar → Fora do âmbito criativo na publicação." };
  if (await isBlockedBetween(user.id, target.id)) return { error: "Não é possível enviar mensagens a este utilizador." };

  const subject = parsed.data.kind === "negociacao" ? (parsed.data.subject || "Negociação").slice(0, LIMITS.titleMax) : null;
  const conversationId = await db.transaction(async (tx) => {
    if (parsed.data.kind === "direta") {
      const memberKey = [user.id, target.id].sort().join(":");
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${"direct:" + memberKey}, 0))`);
      const [existing] = await tx
        .select({ id: conversations.id })
        .from(conversations)
        .innerJoin(conversationMembers, eq(conversationMembers.conversationId, conversations.id))
        .where(and(
          eq(conversations.kind, "direta"),
          eq(conversationMembers.userId, user.id),
          sql`exists (
            select 1 from conversation_members cm
            where cm.conversation_id = ${conversations.id} and cm.user_id = ${target.id}
          )`,
          sql`(select count(*) from conversation_members cm where cm.conversation_id = ${conversations.id}) = 2`,
        ))
        .limit(1);
      if (existing) return existing.id;
    }

    const [created] = await tx
      .insert(conversations)
      .values({ kind: parsed.data.kind, subject, createdBy: user.id })
      .returning({ id: conversations.id });
    await tx.insert(conversationMembers).values([
      { conversationId: created.id, userId: user.id, lastReadAt: new Date() },
      { conversationId: created.id, userId: target.id },
    ]);
    return created.id;
  });

  redirect(`/mensagens/${conversationId}`);
}

export async function sendMessageAction(
  conversationId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (await getStaffMember(user.id)) return { error: "As contas da equipa Código Lírico não usam mensagens privadas." };
  const parsed = messageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed) };

  const db = getDb();
  const [membership] = await db
    .select({ userId: conversationMembers.userId })
    .from(conversationMembers)
    .where(and(eq(conversationMembers.conversationId, conversationId), eq(conversationMembers.userId, user.id)))
    .limit(1);
  if (!membership) return { error: "Conversa não encontrada." };

  const others = await db
    .select({ userId: conversationMembers.userId })
    .from(conversationMembers)
    .where(and(eq(conversationMembers.conversationId, conversationId), ne(conversationMembers.userId, user.id)));
  const otherStaff = await Promise.all(others.map((other) => getStaffMember(other.userId)));
  if (otherStaff.some(Boolean)) return { error: "A equipa Código Lírico não recebe mensagens privadas. Sinalize o conteúdo através de Denunciar → Fora do âmbito criativo." };
  for (const other of others) {
    if (await isBlockedBetween(user.id, other.userId)) return { error: "Não pode responder nesta conversa." };
  }

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.insert(messages).values({ conversationId, senderId: user.id, body: parsed.data.body });
    await tx.update(conversations)
      .set({ lastMessageAt: now, updatedAt: now })
      .where(eq(conversations.id, conversationId));
    await tx.update(conversationMembers)
      .set({ lastReadAt: now })
      .where(and(eq(conversationMembers.conversationId, conversationId), eq(conversationMembers.userId, user.id)));
  });

  for (const other of others) {
    await notify({
      recipientId: other.userId,
      actorId: user.id,
      kind: "mensagem",
      body: `${user.displayName} enviou-lhe uma mensagem.`,
      href: `/mensagens/${conversationId}`,
    });
  }

  revalidatePath(`/mensagens/${conversationId}`);
  revalidatePath("/", "layout");
  return { success: "Enviada." };
}

export async function markConversationReadAction(conversationId: string): Promise<void> {
  const user = await requireUser();
  await getDb()
    .update(conversationMembers)
    .set({ lastReadAt: new Date() })
    .where(and(eq(conversationMembers.conversationId, conversationId), eq(conversationMembers.userId, user.id)));
  revalidatePath("/", "layout");
}
