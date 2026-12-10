import { and, count, desc, eq, gt, inArray, isNull, notInArray, or, lte } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  artistApplications, communityBlocks, communityComments, communityFollows,
  communityBookmarks, communityPosts, communityPostViews, communityReactions,
} from "@/lib/db/schema";
import { getArtistSession } from "@/lib/security/artist-session";
import { getAdminSession } from "@/lib/security/admin-session";
import { resolveProfileType } from "@/lib/profile-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url=new URL(request.url);
  const requestedPage=Number(url.searchParams.get("page")??"0");
  const page=Number.isSafeInteger(requestedPage)&&requestedPage>0?Math.min(requestedPage,10000):0;
  const pageSize=20;
  const [artist, admin] = await Promise.all([getArtistSession(), getAdminSession()]);
  const actorId = artist?.applicationId ?? admin?.id;
  const cacheControl = actorId ? "private, no-store" : "public, s-maxage=15, stale-while-revalidate=45";
  const now = new Date();
  const followedRows = actorId
    ? await db.select({ id: communityFollows.followedId }).from(communityFollows)
        .where(eq(communityFollows.followerId, actorId))
    : [];
  const followedIds = followedRows.map(row => row.id);

  const blockedRows = actorId
    ? await db.select({ blockerId: communityBlocks.blockerId, blockedId: communityBlocks.blockedId })
        .from(communityBlocks)
        .where(or(eq(communityBlocks.blockerId, actorId), eq(communityBlocks.blockedId, actorId)))
    : [];
  const blockedIds = blockedRows.map(row => row.blockerId === actorId ? row.blockedId : row.blockerId);

  const visibility = artist
    ? or(
        eq(communityPosts.visibility, "public"),
        eq(communityPosts.authorId, artist.applicationId),
        ...(followedIds.length ? [and(eq(communityPosts.visibility, "followers"), inArray(communityPosts.authorId, followedIds))] : []),
      )
    : eq(communityPosts.visibility, "public");

  const approved = await db.select({
    id: communityPosts.id, authorId: communityPosts.authorId, title: communityPosts.title,
    contentType: communityPosts.contentType, body: communityPosts.body, mediaUrl: communityPosts.mediaUrl,
    mediaType: communityPosts.mediaType, location: communityPosts.location, organizer: communityPosts.organizer,
    eventStartsAt: communityPosts.eventStartsAt, ticketPrice: communityPosts.ticketPrice,
    ticketUrl: communityPosts.ticketUrl, externalUrl: communityPosts.externalUrl, scheduledAt: communityPosts.scheduledAt,
    visibility: communityPosts.visibility, status: communityPosts.status, createdAt: communityPosts.createdAt,
    author: artistApplications.stageName, municipality: artistApplications.municipality,
    genre: artistApplications.genre, photoUrl: artistApplications.photoUrl,
    accountType: artistApplications.accountType, profileType: artistApplications.profileType,
  }).from(communityPosts)
    .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
    .where(and(
      eq(communityPosts.status, "approved"),
      or(isNull(communityPosts.scheduledAt), lte(communityPosts.scheduledAt, now)),
      visibility,
      ...(blockedIds.length ? [notInArray(communityPosts.authorId, blockedIds)] : []),
      eq(artistApplications.status, "approved"),
    ))
    .orderBy(desc(communityPosts.createdAt)).limit(pageSize).offset(page*pageSize);

  const [totalPublicRow] = await db.select({ total: count() }).from(communityPosts)
    .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
    .where(and(
      eq(communityPosts.status, "approved"),
      or(isNull(communityPosts.scheduledAt), lte(communityPosts.scheduledAt, now)),
      visibility,
      ...(blockedIds.length ? [notInArray(communityPosts.authorId, blockedIds)] : []),
      eq(artistApplications.status, "approved"),
    ));

  const ownScheduled = artist&&page===0
    ? await db.select({
        id: communityPosts.id, authorId: communityPosts.authorId, title: communityPosts.title,
        contentType: communityPosts.contentType, body: communityPosts.body, mediaUrl: communityPosts.mediaUrl,
        mediaType: communityPosts.mediaType, location: communityPosts.location, organizer: communityPosts.organizer,
        eventStartsAt: communityPosts.eventStartsAt, ticketPrice: communityPosts.ticketPrice,
        ticketUrl: communityPosts.ticketUrl, externalUrl: communityPosts.externalUrl, scheduledAt: communityPosts.scheduledAt,
        visibility: communityPosts.visibility, status: communityPosts.status, createdAt: communityPosts.createdAt,
        author: artistApplications.stageName, municipality: artistApplications.municipality,
        genre: artistApplications.genre, photoUrl: artistApplications.photoUrl,
        accountType: artistApplications.accountType, profileType: artistApplications.profileType,
      }).from(communityPosts)
        .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
        .where(and(
          eq(communityPosts.authorId, artist.applicationId),
          or(inArray(communityPosts.status, ["pending", "rejected"]), and(eq(communityPosts.status, "approved"), gt(communityPosts.scheduledAt, now))),
        )).orderBy(desc(communityPosts.createdAt)).limit(20)
    : [];

  const posts = [...ownScheduled, ...approved.filter(post => !ownScheduled.some(p => p.id === post.id))]
    .sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime());
  const ids = posts.map(post => post.id);
  const base = {
    authenticated: Boolean(actorId),
    totalPosts: Number(totalPublicRow?.total ?? 0),
    artist: artist ? { stageName: artist.stageName, applicationId: artist.applicationId, photoUrl: artist.photoUrl, profileType: resolveProfileType(artist.profileType, artist.accountType) } : null,
    admin: !artist && admin ? { displayName: admin.displayName, id: admin.id, role: admin.role } : null,
  };
  if (!ids.length) return NextResponse.json({ ...base, posts: [], page, hasMore:false }, { headers: { "Cache-Control": cacheControl, "Vary": "Cookie" } });

  const [reactionCounts, commentCounts, viewCounts, myReactions, savedRows] = await Promise.all([
    db.select({ contentId: communityReactions.contentId, reaction: communityReactions.reaction, total: count() }).from(communityReactions)
      .where(inArray(communityReactions.contentId, ids)).groupBy(communityReactions.contentId, communityReactions.reaction),
    db.select({ postId: communityComments.postId, total: count() }).from(communityComments)
      .where(inArray(communityComments.postId, ids)).groupBy(communityComments.postId),
    db.select({ postId: communityPostViews.postId, total: count() }).from(communityPostViews)
      .where(inArray(communityPostViews.postId, ids)).groupBy(communityPostViews.postId),
    actorId
      ? db.select({ contentId: communityReactions.contentId, reaction: communityReactions.reaction }).from(communityReactions)
          .where(and(eq(communityReactions.actorId, actorId), inArray(communityReactions.contentId, ids)))
      : Promise.resolve([]),
    actorId
      ? db.select({ postId: communityBookmarks.postId }).from(communityBookmarks)
          .where(and(eq(communityBookmarks.actorId, actorId), inArray(communityBookmarks.postId, ids)))
      : Promise.resolve([]),
  ]);
  const reactions = new Map<string, number>();
  const reactionSummary = new Map<string, { reaction: string; count: number }[]>();
  for (const row of reactionCounts) {
    const total = Number(row.total);
    reactions.set(row.contentId, (reactions.get(row.contentId) ?? 0) + total);
    const summary = reactionSummary.get(row.contentId) ?? [];
    summary.push({ reaction: row.reaction, count: total });
    reactionSummary.set(row.contentId, summary);
  }
  const comments = new Map(commentCounts.map(row => [row.postId, Number(row.total)]));
  const views = new Map(viewCounts.map(row => [row.postId, Number(row.total)]));
  const mine = new Map(myReactions.map(row => [row.contentId, row.reaction]));
  const saved = new Set(savedRows.map(row => row.postId));

  return NextResponse.json({
    ...base,
    page,
    hasMore: page*pageSize+approved.length < Number(totalPublicRow?.total??0),
    posts: posts.map(post => ({
      ...post,
      profileType: resolveProfileType(post.profileType, post.accountType),
      reactionCount: reactions.get(post.id) ?? 0,
      reactionSummary: (reactionSummary.get(post.id) ?? []).sort((a, b) => b.count - a.count).slice(0, 3),
      commentCount: comments.get(post.id) ?? 0,
      viewCount: views.get(post.id) ?? 0,
      myReaction: mine.get(post.id) ?? null,
      isMine: actorId === post.authorId,
      isFollowing: followedIds.includes(post.authorId),
      isSaved: saved.has(post.id),
    })),
  }, { headers: { "Cache-Control": cacheControl, "Vary": "Cookie" } });
}
