"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { bookmarks, postReactions, postViews, posts } from "@/db/schema";
import { can, getStaffMember, requireUser } from "@/lib/auth/guards";
import { clientIp, getCurrentUser } from "@/lib/auth/session";
import { writeAudit } from "@/lib/audit";
import { type ActionState } from "@/lib/action-state";
import { REACTION_KINDS, REACTION_LABELS, type ReactionKind } from "@/lib/constants";
import { REQUIRED_MEDIA_BY_KIND, isStoredMediaUrl } from "@/lib/media";
import { notify } from "@/lib/notify";
import { hashIp } from "@/lib/security/crypto";
import { firstIssue, postEditSchema, postSchema } from "@/lib/validation";

function isReactionKind(value: string): value is ReactionKind {
  return (REACTION_KINDS as readonly string[]).includes(value);
}

export async function createPostAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = postSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed) };
  const data = parsed.data;

  if (data.mediaUrl && !isStoredMediaUrl(data.mediaUrl)) {
    return { error: "Ficheiro inválido. Carregue-o de novo." };
  }
  if (data.coverUrl && !isStoredMediaUrl(data.coverUrl)) {
    return { error: "Capa inválida. Carregue-a de novo." };
  }
  const requiredMedia = REQUIRED_MEDIA_BY_KIND[data.kind];
  if (requiredMedia && !data.mediaUrl) {
    return { error: `Esta publicação precisa de um ficheiro de ${requiredMedia}.` };
  }
  if (data.kind === "musica" && !data.coverUrl) {
    return { error: "Anexa a capa da música para que a descarga a inclua no leitor do telemóvel." };
  }
  if (data.kind === "link" && !data.linkUrl) return { error: "Indique o link." };
  if (!data.body && !data.mediaUrl && !data.linkUrl) {
    return { error: "Escreva alguma coisa ou junte um ficheiro." };
  }

  const eventAt = data.eventAt ? new Date(data.eventAt) : null;
  if (eventAt && Number.isNaN(eventAt.getTime())) return { error: "Data inválida." };

  await getDb().insert(posts).values({
    authorId: user.id,
    kind: data.kind,
    title: data.title ?? null,
    body: data.body,
    mediaUrl: data.mediaUrl ?? null,
    mediaKind: data.mediaKind ?? requiredMedia ?? null,
    coverUrl: data.coverUrl ?? null,
    linkUrl: data.linkUrl ?? null,
    eventAt,
    location: data.location ?? null,
  });

  revalidatePath("/", "layout");
  return { success: "Publicado." };
}

// Só o autor pode editar; a equipa mantém a função de moderar/remover sem reescrever a obra.
export async function updatePostAction(
  postId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(postId)) {
    return { error: "Publicação inválida." };
  }
  const parsed = postEditSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed) };

  const db = getDb();
  const [post] = await db
    .select({ authorId: posts.authorId, status: posts.status })
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1);
  if (!post || post.status === "removido") return { error: "Esta publicação já não está disponível." };
  if (post.authorId !== user.id) return { error: "Só o autor pode editar esta publicação." };

  await db.update(posts).set({
    title: parsed.data.title ?? null,
    body: parsed.data.body,
    linkUrl: parsed.data.linkUrl ?? null,
    updatedAt: new Date(),
  }).where(and(eq(posts.id, postId), eq(posts.authorId, user.id)));

  revalidatePath("/");
  revalidatePath("/perfil/" + user.username);
  revalidatePath("/publicacao/" + postId);
  return { success: "Publicação atualizada." };
}

// Autor remove a própria publicação; a equipa com permissão também pode (fica registado na auditoria).
export async function deletePostAction(postId: string): Promise<void> {
  const user = await requireUser();
  const db = getDb();
  const [post] = await db.select({ authorId: posts.authorId }).from(posts).where(eq(posts.id, postId)).limit(1);
  if (!post) return;

  const isAuthor = post.authorId === user.id;
  const member = isAuthor ? null : await getStaffMember(user.id);
  if (!isAuthor && !can(member, "moderar_conteudo")) return;

  await db.update(posts).set({ status: "removido", updatedAt: new Date() }).where(eq(posts.id, postId));
  if (!isAuthor) {
    await writeAudit({ actorId: user.id, action: "publicacao.remover", targetType: "publicacao", targetId: postId });
  }
  revalidatePath("/", "layout");
}

// Reagir com a mesma reação remove-a; reagir com outra troca. Uma reação por pessoa e publicação.
export async function reactAction(postId: string, kind: string): Promise<void> {
  const user = await requireUser();
  if (!isReactionKind(kind)) return;

  const db = getDb();
  const outcome = await db.transaction(async (tx) => {
    // Uma transação por membro/publicação evita corridas entre toques rápidos ou pedidos simultâneos.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`reaction:${postId}:${user.id}`}, 0))`);
    const [post] = await tx
      .select({ authorId: posts.authorId, status: posts.status })
      .from(posts)
      .where(eq(posts.id, postId))
      .limit(1);
    if (!post || post.status !== "publicado") {
      return { changed: false, notify: false, authorId: null as string | null };
    }

    const [current] = await tx
      .select({ kind: postReactions.kind })
      .from(postReactions)
      .where(and(eq(postReactions.postId, postId), eq(postReactions.userId, user.id)))
      .limit(1);

    if (current?.kind === kind) {
      await tx.delete(postReactions)
        .where(and(eq(postReactions.postId, postId), eq(postReactions.userId, user.id)));
      return { changed: true, notify: false, authorId: post.authorId };
    }

    await tx.insert(postReactions)
      .values({ postId, userId: user.id, kind })
      .onConflictDoUpdate({
        target: [postReactions.postId, postReactions.userId],
        set: { kind, createdAt: new Date() },
      });
    return { changed: true, notify: !current, authorId: post.authorId };
  });

  if (outcome.notify && outcome.authorId) {
    await notify({
      recipientId: outcome.authorId,
      actorId: user.id,
      kind: "reacao",
      body: `${user.displayName} reagiu com "${REACTION_LABELS[kind]}" à sua publicação.`,
      postId,
      href: `/publicacao/${postId}`,
    });
  }
  if (outcome.changed) revalidatePath("/", "layout");
}

export async function toggleBookmarkAction(postId: string): Promise<void> {
  const user = await requireUser();
  const db = getDb();
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`bookmark:${postId}:${user.id}`}, 0))`);
    const where = and(eq(bookmarks.userId, user.id), eq(bookmarks.postId, postId));
    const [existing] = await tx.select({ postId: bookmarks.postId }).from(bookmarks).where(where).limit(1);
    if (existing) {
      await tx.delete(bookmarks).where(where);
    } else {
      await tx.insert(bookmarks).values({ userId: user.id, postId }).onConflictDoNothing();
    }
  });
  revalidatePath("/", "layout");
}

export async function recordViewAction(postId: string): Promise<void> {
  const user = await getCurrentUser();
  const viewerKey = user ? `user:${user.id}` : `ip:${hashIp(await clientIp())}`;
  try {
    await getDb().insert(postViews).values({ postId, viewerKey }).onConflictDoNothing();
  } catch {
    // Publicação inexistente: a visualização não conta, sem interromper a página.
  }
}
