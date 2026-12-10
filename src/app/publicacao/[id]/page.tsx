import { and, count, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import {
  artistApplications, artistMedia, communityBookmarks, communityComments, communityPosts,
  communityReactions, platformPublications, publishedContent,
} from "@/lib/db/schema";
import { getArtistSession } from "@/lib/security/artist-session";
import { getAdminSession } from "@/lib/security/admin-session";
import { canReadCommunityPost } from "@/lib/community/access";
import PostCard from "@/components/social/post-card";
import type { PostCardData } from "@/components/social/post-card";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type PageProps = { params: Promise<{ id: string }> };

export default async function PublicationPage({ params }: PageProps) {
  const { id } = await params;
  if (!id || id.length > 100) notFound();
  const [artist, admin] = await Promise.all([getArtistSession(), getAdminSession()]);
  const actorId = artist?.applicationId ?? admin?.id ?? null;
  const readable = await canReadCommunityPost(id, actorId ?? undefined);
  if (!readable) notFound();

  const [community, legacy, current, media] = await Promise.all([
    db.select({
      id: communityPosts.id, title: communityPosts.title, contentType: communityPosts.contentType,
      body: communityPosts.body, mediaUrl: communityPosts.mediaUrl, mediaType: communityPosts.mediaType,
      externalUrl: communityPosts.externalUrl, visibility: communityPosts.visibility, status: communityPosts.status,
      createdAt: communityPosts.createdAt, authorId: communityPosts.authorId,
      author: artistApplications.stageName, photoUrl: artistApplications.photoUrl,
      genre: artistApplications.genre, municipality: artistApplications.municipality,
    }).from(communityPosts).innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
      .where(and(eq(communityPosts.id, id), eq(communityPosts.status, "approved"))).limit(1),
    db.select({
      id: publishedContent.id, title: publishedContent.title, contentType: publishedContent.type,
      body: publishedContent.description, mediaUrl: publishedContent.audioUrl, imageUrl: publishedContent.imageUrl,
      externalUrl: publishedContent.link, createdAt: publishedContent.createdAt,
      author: publishedContent.artist, genre: publishedContent.genre,
    }).from(publishedContent).where(eq(publishedContent.id, id)).limit(1),
    db.select({
      id: platformPublications.id, title: platformPublications.title, contentType: platformPublications.type,
      body: platformPublications.description, mediaUrl: platformPublications.mediaUrl,
      externalUrl: platformPublications.externalUrl, createdAt: platformPublications.createdAt,
      authorId: platformPublications.createdBy, author: platformPublications.author,
      genre: platformPublications.category, municipality: platformPublications.location,
    }).from(platformPublications).where(eq(platformPublications.id, id)).limit(1),
    db.select({
      id: artistMedia.id, title: artistMedia.title, contentType: artistMedia.kind,
      body: artistMedia.description, mediaUrl: artistMedia.mediaUrl, mediaType: artistMedia.mimeType,
      createdAt: artistMedia.createdAt, authorId: artistMedia.applicationId,
      author: artistApplications.stageName, photoUrl: artistApplications.photoUrl,
      genre: artistMedia.genre, municipality: artistApplications.municipality,
    }).from(artistMedia).innerJoin(artistApplications, eq(artistMedia.applicationId, artistApplications.id))
      .where(and(eq(artistMedia.id, id), eq(artistMedia.status, "approved"))).limit(1),
  ]);

  const raw = (community[0] ?? media[0] ?? current[0] ?? legacy[0]) as {
    id: string; title: string; contentType: string; body: string; mediaUrl: string;
    mediaType?: string; imageUrl?: string; externalUrl?: string; visibility?: string;
    createdAt: Date; authorId?: string | null; author: string; photoUrl?: string;
    genre: string; municipality?: string;
  } | undefined;
  if (!raw) notFound();
  const mediaType = "mediaType" in raw && raw.mediaType
    ? raw.mediaType
    : raw.imageUrl
      ? "image"
      : raw.contentType === "music" || raw.contentType === "podcast"
        ? "audio"
        : raw.contentType === "video" ? "video" : "";
  const [reactionRows, commentRows, mineRows, savedRows] = await Promise.all([
    db.select({ reaction: communityReactions.reaction, total: count() })
      .from(communityReactions).where(eq(communityReactions.contentId, id))
      .groupBy(communityReactions.reaction),
    db.select({ total: count() }).from(communityComments).where(eq(communityComments.postId, id)),
    actorId ? db.select({ reaction: communityReactions.reaction }).from(communityReactions)
      .where(and(eq(communityReactions.actorId, actorId), eq(communityReactions.contentId, id))).limit(1) : Promise.resolve([]),
    actorId ? db.select({ postId: communityBookmarks.postId }).from(communityBookmarks)
      .where(and(eq(communityBookmarks.actorId, actorId), eq(communityBookmarks.postId, id))).limit(1) : Promise.resolve([]),
  ]);
  const reactionSummary = reactionRows.map(row => ({ reaction: row.reaction, count: Number(row.total) })).sort((a,b) => b.count-a.count);
  const post: PostCardData = {
    id: raw.id,
    title: raw.title,
    body: raw.body,
    contentType: raw.contentType,
    author: raw.author,
    authorId: raw.authorId ?? null,
    photoUrl: raw.photoUrl ?? "",
    genre: raw.genre,
    municipality: raw.municipality ?? "",
    mediaUrl: raw.mediaUrl || raw.imageUrl || "",
    mediaType,
    externalUrl: raw.externalUrl ?? "",
    createdAt: raw.createdAt,
    visibility: "visibility" in raw ? raw.visibility : "public",
    reactionSummary,
    reactionCount: reactionSummary.reduce((sum, item) => sum + item.count, 0),
    commentCount: Number(commentRows[0]?.total ?? 0),
    myReaction: mineRows[0]?.reaction ?? null,
    isMine: Boolean(actorId && raw.authorId === actorId),
    isAuthenticated: Boolean(actorId),
    isSaved: savedRows.length > 0,
  };

  return <main className="cl-publication-page">
    <div className="cl-publication-toolbar"><Link href="/comunidade">← Voltar ao feed</Link><span>Código Lírico · Publicação</span></div>
    <PostCard post={post} variant="detail" />
  </main>;
}
