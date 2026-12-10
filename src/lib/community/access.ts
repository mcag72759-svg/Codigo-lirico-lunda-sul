import "server-only";

import { and, eq, or } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  artistApplications, artistMedia, communityBlocks, communityFollows, communityPosts, platformPublications, publishedContent,
} from "@/lib/db/schema";

type ReadablePost = {
  id: string;
  title: string;
  authorId: string | null;
  visibility: string;
  status: string;
  scheduledAt: Date | null;
  href: string;
};

export async function hasCommunityBlock(firstId: string, secondId: string): Promise<boolean> {
  const [row] = await db.select({ blockerId: communityBlocks.blockerId })
    .from(communityBlocks)
    .where(or(
      and(eq(communityBlocks.blockerId, firstId), eq(communityBlocks.blockedId, secondId)),
      and(eq(communityBlocks.blockerId, secondId), eq(communityBlocks.blockedId, firstId)),
    )).limit(1);
  return !!row;
}

export async function canReadCommunityPost(postId: string, viewerId?: string): Promise<ReadablePost | null> {
  const [post] = await db.select({
    id: communityPosts.id,
    title: communityPosts.title,
    authorId: communityPosts.authorId,
    authorStatus: artistApplications.status,
    visibility: communityPosts.visibility,
    status: communityPosts.status,
    scheduledAt: communityPosts.scheduledAt,
  }).from(communityPosts)
    .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
    .where(eq(communityPosts.id, postId)).limit(1);

  if (post) {
    const readable = { ...post, href: `/comunidade#post-${postId}` };
    if (post.status !== "approved" || post.authorStatus !== "approved") return null;
    if (viewerId && post.authorId === viewerId) return readable;
    if (post.scheduledAt && post.scheduledAt.getTime() > Date.now()) return null;
    if (viewerId && await hasCommunityBlock(viewerId, post.authorId)) return null;
    if (post.visibility === "public") return readable;
    if (!viewerId || post.visibility !== "followers") return null;

    const [follow] = await db.select({ id: communityFollows.id })
      .from(communityFollows)
      .where(and(
        eq(communityFollows.followerId, viewerId),
        eq(communityFollows.followedId, post.authorId),
      )).limit(1);
    return follow ? readable : null;
  }

  const [legacy] = await db.select({ id: publishedContent.id, title: publishedContent.title })
    .from(publishedContent).where(eq(publishedContent.id, postId)).limit(1);
  if (legacy) return { id: legacy.id, title: legacy.title, authorId: null, visibility: "public", status: "approved", scheduledAt: null, href: `/downloads?ficheiro=${encodeURIComponent(legacy.id)}` };

  const [current] = await db.select({
    id: platformPublications.id,
    title: platformPublications.title,
    authorId: platformPublications.createdBy,
    status: platformPublications.status,
    scheduledAt: platformPublications.scheduledAt,
  }).from(platformPublications).where(eq(platformPublications.id, postId)).limit(1);
  if (current) {
    const visible = current.status === "published" ||
      (current.status === "scheduled" && !!current.scheduledAt && current.scheduledAt.getTime() <= Date.now());
    if (!visible) return null;
    return { id: current.id, title: current.title, authorId: current.authorId ?? "root", visibility: "public", status: "approved", scheduledAt: current.scheduledAt, href: `/downloads?ficheiro=${encodeURIComponent(current.id)}` };
  }

  const [media] = await db.select({
    id: artistMedia.id,
    title: artistMedia.title,
    authorId: artistMedia.applicationId,
  }).from(artistMedia)
    .innerJoin(artistApplications, eq(artistMedia.applicationId, artistApplications.id))
    .where(and(
      eq(artistMedia.id, postId),
      eq(artistMedia.status, "approved"),
      eq(artistMedia.downloadAllowed, true),
      eq(artistApplications.status, "approved"),
    )).limit(1);
  if (media) {
    if (viewerId && await hasCommunityBlock(viewerId, media.authorId)) return null;
    return { id: media.id, title: media.title, authorId: media.authorId, visibility: "public", status: "approved", scheduledAt: null, href: `/downloads?ficheiro=${encodeURIComponent(media.id)}` };
  }

  return null;
}
