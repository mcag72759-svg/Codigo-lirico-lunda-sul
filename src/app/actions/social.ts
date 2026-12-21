"use server";

import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { blocks, commentLikes, comments, feedFeedback, follows, notifications, postReposts, posts, reports, staff, stories, storyViews } from "@/db/schema";
import { type ActionState } from "@/lib/action-state";
import { can, getStaffMember, requireUser } from "@/lib/auth/guards";
import { writeAudit } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { isStoredMediaUrl } from "@/lib/media";
import { isBlockedBetween } from "@/lib/queries/people";
import { env } from "@/lib/env";
import { clientIp } from "@/lib/auth/session";
import { hashIdentifier, hashIp } from "@/lib/security/crypto";
import { isWriteRateLimited, recordWriteAttempt } from "@/lib/auth/rate-limit";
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

  const identifierHash = hashIdentifier("comentario:" + user.id);
  const ipHash = hashIp(await clientIp());
  if (await isWriteRateLimited(identifierHash, ipHash, 60_000, 6, 20)) {
    return { error: "Estás a comentar demasiado depressa. Aguarda um pouco e tenta novamente." };
  }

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

  await recordWriteAttempt(identifierHash, ipHash);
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
  const outcome = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`comment-like:${commentId}:${user.id}`}, 0))`);
    const [comment] = await tx
      .select({ authorId: comments.authorId, postId: comments.postId })
      .from(comments)
      .where(and(eq(comments.id, commentId), eq(comments.status, "publicado")))
      .limit(1);
    if (!comment) return null;

    const where = and(eq(commentLikes.commentId, commentId), eq(commentLikes.userId, user.id));
    const [existing] = await tx.select({ userId: commentLikes.userId }).from(commentLikes).where(where).limit(1);
    if (existing) {
      await tx.delete(commentLikes).where(where);
      return { notify: false, authorId: comment.authorId, postId: comment.postId };
    }
    await tx.insert(commentLikes).values({ commentId, userId: user.id }).onConflictDoNothing();
    return { notify: true, authorId: comment.authorId, postId: comment.postId };
  });

  if (outcome?.notify) {
    await notify({
      recipientId: outcome.authorId,
      actorId: user.id,
      kind: "reacao",
      body: `${user.displayName} gostou do seu comentário.`,
      postId: outcome.postId,
      href: `/publicacao/${outcome.postId}`,
    });
  }
  revalidatePath("/", "layout");
}

export async function toggleFollowAction(userId: string): Promise<void> {
  const user = await requireUser();
  if (userId === user.id || await isBlockedBetween(user.id, userId)) return;

  const db = getDb();
  const shouldNotify = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`follow:${user.id}:${userId}`}, 0))`);
    const where = and(eq(follows.followerId, user.id), eq(follows.followedId, userId));
    const [existing] = await tx.select({ followerId: follows.followerId }).from(follows).where(where).limit(1);
    if (existing) {
      await tx.delete(follows).where(where);
      return false;
    }
    await tx.insert(follows).values({ followerId: user.id, followedId: userId }).onConflictDoNothing();
    return true;
  });

  if (shouldNotify) {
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
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`block:${user.id}:${userId}`}, 0))`);
    const where = and(eq(blocks.blockerId, user.id), eq(blocks.blockedId, userId));
    const [existing] = await tx.select({ blockerId: blocks.blockerId }).from(blocks).where(where).limit(1);
    if (existing) {
      await tx.delete(blocks).where(where);
    } else {
      await tx.insert(blocks).values({ blockerId: user.id, blockedId: userId }).onConflictDoNothing();
      await tx.delete(follows).where(or(
        and(eq(follows.followerId, user.id), eq(follows.followedId, userId)),
        and(eq(follows.followerId, userId), eq(follows.followedId, user.id)),
      ));
    }
  });
  revalidatePath("/", "layout");
}

export async function reportAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = reportSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed) };
  const { targetType, targetId, reason, details } = parsed.data;

  if (targetType === "utilizador" && targetId === user.id) return { error: "Não pode denunciar a própria conta." };
  if (reason === "fora_do_criativo" && targetType !== "publicacao") return { error: "Este sinal só pode ser enviado sobre uma publicação." };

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
  if (reason === "fora_do_criativo") {
    const team = await getDb().select({ userId: staff.userId }).from(staff);
    const privateAdminPath = env.adminPrivatePath();
    await Promise.all(team.map((member) => notify({
      recipientId: member.userId,
      actorId: null,
      kind: "sistema",
      body: "Código Lírico: recebemos um sinal sobre uma publicação fora do âmbito criativo.",
      href: privateAdminPath ? privateAdminPath + "?seccao=denuncias" : null,
    })));
    return { success: "Sinal enviado à equipa Código Lírico. Obrigado por ajudar a manter o foco na música, arte e cultura." };
  }
  return { success: "Denúncia enviada à equipa Código Lírico. A equipa vai analisar." };
}

export async function markNotificationsReadAction(): Promise<void> {
  const user = await requireUser();
  await getDb()
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.recipientId, user.id), isNull(notifications.readAt)));
  revalidatePath("/", "layout");
}


function validSocialUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

// Histórias duram exactamente 24 horas e são sempre visíveis apenas aos seguidores.
export async function createStoryAction(input: {
  mediaUrl?: string;
  mediaKind?: string;
  caption?: string;
}): Promise<ActionState> {
  const user = await requireUser();
  const mediaUrl = typeof input?.mediaUrl === "string" ? input.mediaUrl : "";
  const mediaKind = input?.mediaKind;
  const caption = typeof input?.caption === "string" ? input.caption.trim() : "";

  if (!isStoredMediaUrl(mediaUrl)) {
    return { error: "O ficheiro não foi carregado correctamente." };
  }
  if (mediaKind !== "imagem" && mediaKind !== "video") return { error: "Escolhe uma imagem ou um vídeo." };
  if (caption.length > 300) return { error: "A legenda não pode ultrapassar 300 caracteres." };

  const now = new Date();
  const db = getDb();
  const [active] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(stories)
    .where(and(eq(stories.authorId, user.id), gt(stories.expiresAt, now)));
  if (Number(active?.total ?? 0) >= 10) {
    return { error: "Já tens 10 histórias activas. Aguarda que algumas expirem antes de publicar mais." };
  }
  await db.delete(stories).where(sql`${stories.expiresAt} < ${new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)}`);
  await db.insert(stories).values({
    authorId: user.id,
    mediaUrl,
    mediaKind,
    caption,
    audience: "seguidores",
    expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
  });

  revalidatePath("/historias");
  revalidatePath("/", "layout");
  return { success: "História publicada. Só os teus seguidores podem vê-la." };
}

export async function markStoryViewedAction(storyId: string): Promise<void> {
  const user = await requireUser();
  if (!validSocialUuid(storyId)) return;

  const db = getDb();
  const [story] = await db
    .select({ authorId: stories.authorId })
    .from(stories)
    .where(and(eq(stories.id, storyId), gt(stories.expiresAt, new Date())))
    .limit(1);
  if (!story || story.authorId === user.id) return;

  if (story.authorId !== user.id) {
    if (await isBlockedBetween(user.id, story.authorId)) return;
    const [following] = await db.select({ followerId: follows.followerId })
      .from(follows)
      .where(and(eq(follows.followerId, user.id), eq(follows.followedId, story.authorId)))
      .limit(1);
    if (!following) return;
  }

  await db.insert(storyViews).values({ storyId, viewerId: user.id }).onConflictDoNothing();
}

export async function toggleRepostAction(postId: string): Promise<void> {
  const user = await requireUser();
  if (!validSocialUuid(postId)) return;

  const db = getDb();
  const outcome = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`repost:${postId}:${user.id}`}, 0))`);
    const [target] = await tx
      .select({ authorId: posts.authorId, status: posts.status })
      .from(posts)
      .where(eq(posts.id, postId))
      .limit(1);
    if (!target || target.status !== "publicado") return false;

    const where = and(eq(postReposts.postId, postId), eq(postReposts.userId, user.id));
    const [existing] = await tx.select({ postId: postReposts.postId }).from(postReposts).where(where).limit(1);
    if (existing) {
      await tx.delete(postReposts).where(where);
      return false;
    }
    await tx.insert(postReposts).values({ postId, userId: user.id }).onConflictDoNothing();
    return true;
  });

  void outcome;
  revalidatePath("/reels");
  revalidatePath("/", "layout");
}

export async function setFeedFeedbackAction(postId: string): Promise<void> {
  const user = await requireUser();
  if (!validSocialUuid(postId)) return;

  const db = getDb();
  const [target] = await db.select({ status: posts.status }).from(posts).where(eq(posts.id, postId)).limit(1);
  if (!target || target.status !== "publicado") return;

  await db.insert(feedFeedback)
    .values({ userId: user.id, postId, feedback: "nao_interessado" })
    .onConflictDoUpdate({
      target: [feedFeedback.userId, feedFeedback.postId],
      set: { feedback: "nao_interessado", createdAt: new Date() },
    });

  revalidatePath("/reels");
  revalidatePath("/", "layout");
}

export async function deleteStoryAction(storyId: string): Promise<void> {
  const user = await requireUser();
  if (!validSocialUuid(storyId)) return;

  const db = getDb();
  const [story] = await db
    .select({ authorId: stories.authorId })
    .from(stories)
    .where(eq(stories.id, storyId))
    .limit(1);
  if (!story || story.authorId !== user.id) return;

  await db.delete(stories).where(and(eq(stories.id, storyId), eq(stories.authorId, user.id)));
  revalidatePath("/historias");
  revalidatePath("/", "layout");
}

export async function resetFeedFeedbackAction(): Promise<void> {
  const user = await requireUser();
  await getDb().delete(feedFeedback).where(eq(feedFeedback.userId, user.id));
  revalidatePath("/preferencias-feed");
  revalidatePath("/", "layout");
  revalidatePath("/reels");
  revalidatePath("/seguindo");
}
