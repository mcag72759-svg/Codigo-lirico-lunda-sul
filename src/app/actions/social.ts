"use server";

import { and, eq, isNull, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { blocks, commentLikes, comments, follows, notifications, posts, reports } from "@/db/schema";
import { type ActionState } from "@/lib/action-state";
import { can, getStaffMember, requireUser } from "@/lib/auth/guards";
import { writeAudit } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { isBlockedBetween } from "@/lib/queries/people";
import { commentSchema, firstIssue, reportSchema } from "@/lib/validation";

export async function commentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = commentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed) };
  const { postId, parentId, body } = parsed.data;

  const db = getDb();
  const [post] = await db
    .select({ authorId: posts.authorId })
    .from(posts)
    .where(and(eq(posts.id, postId), eq(posts.status, "publicado")))
    .limit(1);
  if (!post) return { error: "Esta publicação já não está disponível." };
  if (await isBlockedBetween(user.id, post.authorId)) return { error: "Não pode comentar esta publicação." };

  let parentAuthorId: string | null = null;
  if (parentId) {
    const [parent] = await db
      .select({ authorId: comments.authorId })
      .from(comments)
      .where(and(eq(comments.id, parentId), eq(comments.postId, postId), eq(comments.status, "publicado")))
      .limit(1);
    if (!parent) return { error: "O comentário a que responde já não existe." };
    parentAuthorId = parent.authorId;
  }

  const [created] = await db
    .insert(comments)
    .values({ postId, authorId: user.id, parentId: parentId ?? null, body })
    .returning({ id: comments.id });
  const href = `/publicacao/${postId}#comentario-${created.id}`;

  await notify({
    recipientId: post.authorId,
    actorId: user.id,
    kind: "comentario",
    body: `${user.displayName} comentou a sua publicação.`,
    postId,
    href,
  });
  if (parentAuthorId && parentAuthorId !== post.authorId) {
    await notify({
      recipientId: parentAuthorId,
      actorId: user.id,
      kind: "resposta",
      body: `${user.displayName} respondeu ao seu comentário.`,
      postId,
      href,
    });
  }

  revalidatePath("/", "layout");
  return { success: "Comentário publicado." };
}

// O autor remove o próprio comentário; a equipa com permissão também pode (fica na auditoria).
export async function deleteCommentAction(commentId: string): Promise<void> {
  const user = await requireUser();
  const db = getDb();
  const [comment] = await db
    .select({ authorId: comments.authorId })
    .from(comments)
    .where(eq(comments.id, commentId))
    .limit(1);
  if (!comment) return;

  const isAuthor = comment.authorId === user.id;
  const member = isAuthor ? null : await getStaffMember(user.id);
  if (!isAuthor && !can(member, "moderar_conteudo")) return;

  await db.update(comments).set({ status: "removido", updatedAt: new Date() }).where(eq(comments.id, commentId));
  if (!isAuthor) {
    await writeAudit({ actorId: user.id, action: "comentario.remover", targetType: "comentario", targetId: commentId });
  }
  revalidatePath("/", "layout");
}

export async function toggleCommentLikeAction(commentId: string): Promise<void> {
  const user = await requireUser();
  const db = getDb();
  const [comment] = await db
    .select({ authorId: comments.authorId, postId: comments.postId })
    .from(comments)
    .where(and(eq(comments.id, commentId), eq(comments.status, "publicado")))
    .limit(1);
  if (!comment) return;

  const where = and(eq(commentLikes.commentId, commentId), eq(commentLikes.userId, user.id));
  const [existing] = await db.select({ userId: commentLikes.userId }).from(commentLikes).where(where).limit(1);
  if (existing) {
    await db.delete(commentLikes).where(where);
  } else {
    await db.insert(commentLikes).values({ commentId, userId: user.id }).onConflictDoNothing();
    await notify({
      recipientId: comment.authorId,
      actorId: user.id,
      kind: "reacao",
      body: `${user.displayName} gostou do seu comentário.`,
      postId: comment.postId,
      href: `/publicacao/${comment.postId}`,
    });
  }
  revalidatePath("/", "layout");
}

export async function toggleFollowAction(userId: string): Promise<void> {
  const user = await requireUser();
  if (userId === user.id || (await isBlockedBetween(user.id, userId))) return;

  const db = getDb();
  const where = and(eq(follows.followerId, user.id), eq(follows.followedId, userId));
  const [existing] = await db.select({ followerId: follows.followerId }).from(follows).where(where).limit(1);

  if (existing) {
    await db.delete(follows).where(where);
  } else {
    await db.insert(follows).values({ followerId: user.id, followedId: userId }).onConflictDoNothing();
    await notify({
      recipientId: userId,
      actorId: user.id,
      kind: "seguidor",
      body: `${user.displayName} começou a seguir-lhe.`,
      href: `/perfil/${user.username}`,
    });
  }
  revalidatePath("/", "layout");
}

// Bloquear corta também as ligações de seguir nos dois sentidos.
export async function toggleBlockAction(userId: string): Promise<void> {
  const user = await requireUser();
  if (userId === user.id) return;

  const db = getDb();
  const where = and(eq(blocks.blockerId, user.id), eq(blocks.blockedId, userId));
  const [existing] = await db.select({ blockerId: blocks.blockerId }).from(blocks).where(where).limit(1);

  if (existing) {
    await db.delete(blocks).where(where);
  } else {
    await db.insert(blocks).values({ blockerId: user.id, blockedId: userId }).onConflictDoNothing();
    await db
      .delete(follows)
      .where(
        or(
          and(eq(follows.followerId, user.id), eq(follows.followedId, userId)),
          and(eq(follows.followerId, userId), eq(follows.followedId, user.id)),
        ),
      );
  }
  revalidatePath("/", "layout");
}

export async function reportAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = reportSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed) };
  const { targetType, targetId, reason, details } = parsed.data;

  if (targetType === "utilizador" && targetId === user.id) return { error: "Não pode denunciar a própria conta." };

  const target =
    targetType === "publicacao"
      ? { postId: targetId }
      : targetType === "comentario"
        ? { commentId: targetId }
        : { reportedUserId: targetId };

  try {
    await getDb().insert(reports).values({ reporterId: user.id, reason, details: details ?? null, ...target });
  } catch (error) {
    if (typeof error === "object" && error !== null && (error as { code?: string }).code === "23503") {
      return { error: "Este conteúdo já não existe." };
    }
    throw error;
  }
  return { success: "Denúncia enviada. A equipa vai analisar." };
}

export async function markNotificationsReadAction(): Promise<void> {
  const user = await requireUser();
  await getDb()
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.recipientId, user.id), isNull(notifications.readAt)));
  revalidatePath("/", "layout");
}
