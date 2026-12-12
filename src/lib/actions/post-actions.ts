"use server";
import { and, count, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { artistFeaturedPosts, communityBookmarks, communityComments, communityPostViews, communityPosts, communityReactions } from "@/lib/db/schema";
import { getArtistSession } from "@/lib/security/artist-session";
import { getAdminSession } from "@/lib/security/admin-session";
import { canReadCommunityPost, hasCommunityBlock } from "@/lib/community/access";
import { notifyReaction } from "@/lib/notifications";

export type ReactionKind = "like" | "love" | "support" | "care" | "haha" | "wow" | "sad" | "angry";

async function actor() {
  const [artist, admin] = await Promise.all([getArtistSession(), getAdminSession()]);
  const id = artist?.applicationId ?? admin?.id ?? null;
  if (!id) throw new Error("Inicia sessão para interagir.");
  return { id, artist, admin };
}

async function summary(postId: string) {
  const rows = await db.select({ reaction: communityReactions.reaction, total: count() })
    .from(communityReactions).where(eq(communityReactions.contentId, postId))
    .groupBy(communityReactions.reaction);
  const reactionSummary = rows.map(row => ({ reaction: row.reaction, count: Number(row.total) }));
  return { reactionSummary, reactionCount: reactionSummary.reduce((total, row) => total + row.count, 0) };
}

export async function setPostReactionAction(postId: string, selected: ReactionKind | null) {
  if (!postId || postId.length > 100) throw new Error("Publicação inválida.");
  const { id, artist, admin } = await actor();
  const post = await canReadCommunityPost(postId, id);
  if (!post || (post.authorId && await hasCommunityBlock(id, post.authorId))) throw new Error("Esta publicação não está disponível.");
  const [existing] = await db.select({ id: communityReactions.id, reaction: communityReactions.reaction })
    .from(communityReactions).where(and(eq(communityReactions.actorId, id), eq(communityReactions.contentId, postId))).limit(1);
  if (!selected || existing?.reaction === selected) {
    if (existing) await db.delete(communityReactions).where(eq(communityReactions.id, existing.id));
    return { reaction: null, ...(await summary(postId)) };
  }
  await db.insert(communityReactions).values({ actorId: id, contentId: postId, reaction: selected, createdAt: new Date() })
    .onConflictDoUpdate({ target: [communityReactions.actorId, communityReactions.contentId], set: { reaction: selected, createdAt: new Date() } });
  if (!existing && post.authorId && post.authorId !== id) {
    await notifyReaction({
      recipientId: post.authorId,
      actorId: id,
      actorName: artist?.stageName ?? admin?.displayName ?? "Um membro",
      contentId: postId,
      contentTitle: post.title || "a tua publicação",
      href: post.href,
    }).catch(() => undefined);
  }
  return { reaction: selected, ...(await summary(postId)) };
}

export async function setPostBookmarkAction(postId: string, saved: boolean) {
  if (!postId || postId.length > 100) throw new Error("Publicação inválida.");
  const { id } = await actor();
  if (!await canReadCommunityPost(postId, id)) throw new Error("Esta publicação não está disponível.");
  if (saved) {
    await db.insert(communityBookmarks).values({ actorId: id, postId, createdAt: new Date() }).onConflictDoNothing();
  } else {
    await db.delete(communityBookmarks).where(and(eq(communityBookmarks.actorId, id), eq(communityBookmarks.postId, postId)));
  }
  return { saved };
}

export async function updateOwnPostAction(input: { postId: string; title: string; body: string }) {
  const { id, artist: profile } = await actor();
  if (!profile) throw new Error("Só o autor pode editar esta publicação.");
  const title = input.title.trim().slice(0, 160);
  const body = input.body.trim().slice(0, 5000);
  if (!title) throw new Error("Indica um título.");
  const rows = await db.update(communityPosts).set({ title, body, updatedAt: new Date() })
    .where(and(eq(communityPosts.id, input.postId), eq(communityPosts.authorId, id)))
    .returning({ id: communityPosts.id });
  if (!rows.length) throw new Error("Publicação não encontrada.");
  return { ok: true };
}

export async function updateOwnPostVisibilityAction(postId: string, visibility: "public" | "followers") {
  const { id, artist: profile } = await actor();
  if (!profile) throw new Error("Só o autor pode alterar a visibilidade.");
  const rows = await db.update(communityPosts).set({ visibility, updatedAt: new Date() })
    .where(and(eq(communityPosts.id, postId), eq(communityPosts.authorId, id)))
    .returning({ id: communityPosts.id });
  if (!rows.length) throw new Error("Publicação não encontrada.");
  return { visibility };
}

export async function setOwnPostFeaturedAction(postId: string, featured: boolean) {
  const { id, artist: profile } = await actor();
  if (!profile) throw new Error("Só um artista pode fixar publicações.");
  const post = await canReadCommunityPost(postId, id);
  if (!post || post.authorId !== id) throw new Error("Só podes fixar uma publicação tua.");
  if (featured) {
    await db.transaction(async tx => {
      await tx.delete(artistFeaturedPosts).where(eq(artistFeaturedPosts.artistId, id));
      await tx.insert(artistFeaturedPosts).values({ artistId: id, postId, position: 1, createdAt: new Date() }).onConflictDoNothing();
    });
  } else {
    await db.delete(artistFeaturedPosts).where(and(eq(artistFeaturedPosts.artistId, id), eq(artistFeaturedPosts.postId, postId)));
  }
  return { featured };
}

export async function deleteOwnPostAction(postId: string) {
  const { id, artist: profile } = await actor();
  if (!profile) throw new Error("Só o autor pode apagar esta publicação.");
  await db.transaction(async tx => {
    const rows = await tx.select({ id: communityPosts.id }).from(communityPosts)
      .where(and(eq(communityPosts.id, postId), eq(communityPosts.authorId, id))).limit(1);
    if (!rows.length) throw new Error("Publicação não encontrada.");
    await tx.delete(communityReactions).where(eq(communityReactions.contentId, postId));
    await tx.delete(communityComments).where(eq(communityComments.postId, postId));
    await tx.delete(communityBookmarks).where(eq(communityBookmarks.postId, postId));
    await tx.delete(communityPostViews).where(eq(communityPostViews.postId, postId));
    await tx.delete(artistFeaturedPosts).where(eq(artistFeaturedPosts.postId, postId));
    await tx.delete(communityPosts).where(eq(communityPosts.id, postId));
  });
  return { ok: true };
}
