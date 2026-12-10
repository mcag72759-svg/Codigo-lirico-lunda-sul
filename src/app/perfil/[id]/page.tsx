import { and, asc, count, desc, eq, inArray, isNull, lte, or } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import {
  artistApplications, artistFeaturedPosts, communityBookmarks, communityComments, communityFollows, communityPosts, communityReactions,
} from "@/lib/db/schema";
import { getArtistSession } from "@/lib/security/artist-session";
import { getAdminSession } from "@/lib/security/admin-session";
import { resolveProfileType } from "@/lib/profile-types";
import ArtistProfileView from "./profile-view";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type PageProps = { params: Promise<{ id: string }> };

export default async function PublicArtistProfilePage({ params }: PageProps) {
  const { id } = await params;
  if (!id || id.length > 100) notFound();

  const [artistRows, viewerArtist, viewerAdmin] = await Promise.all([
    db.select({
      id: artistApplications.id,
      stageName: artistApplications.stageName,
      headline: artistApplications.headline,
      municipality: artistApplications.municipality,
      genre: artistApplications.genre,
      bio: artistApplications.bio,
      link: artistApplications.link,
      photoUrl: artistApplications.photoUrl,
      coverPhotoUrl: artistApplications.coverPhotoUrl,
      accountType: artistApplications.accountType,
      profileType: artistApplications.profileType,
      socialLinks: artistApplications.socialLinks,
    }).from(artistApplications)
      .where(and(eq(artistApplications.id, id), eq(artistApplications.status, "approved")))
      .limit(1),
    getArtistSession(),
    getAdminSession(),
  ]);

  const artist = artistRows[0];
  if (!artist) notFound();

  const actorId = viewerArtist?.applicationId ?? viewerAdmin?.id ?? null;
  const isOwner = viewerArtist?.applicationId === artist.id;
  const now = new Date();

  const [followRow, followerCountRows, followingCountRows] = await Promise.all([
    actorId && actorId !== artist.id
      ? db.select({ id: communityFollows.id }).from(communityFollows)
          .where(and(eq(communityFollows.followerId, actorId), eq(communityFollows.followedId, artist.id)))
          .limit(1)
      : Promise.resolve([]),
    db.select({ total: count() }).from(communityFollows)
      .where(eq(communityFollows.followedId, artist.id)),
    db.select({ total: count() }).from(communityFollows)
      .where(eq(communityFollows.followerId, artist.id)),
  ]);

  const following = Boolean(followRow[0]);
  const visibility = isOwner || following
    ? or(eq(communityPosts.visibility, "public"), eq(communityPosts.visibility, "followers"))
    : eq(communityPosts.visibility, "public");

  const baseFilter = and(
    eq(communityPosts.authorId, artist.id),
    eq(communityPosts.status, "approved"),
    visibility,
    or(isNull(communityPosts.scheduledAt), lte(communityPosts.scheduledAt, now)),
  );

  const [posts, totalPostsRows, featuredRows] = await Promise.all([
    db.select({
      id: communityPosts.id,
      title: communityPosts.title,
      contentType: communityPosts.contentType,
      body: communityPosts.body,
      mediaUrl: communityPosts.mediaUrl,
      mediaType: communityPosts.mediaType,
      externalUrl: communityPosts.externalUrl,
      createdAt: communityPosts.createdAt,
    }).from(communityPosts)
      .where(baseFilter)
      .orderBy(desc(communityPosts.createdAt))
      .limit(40),
    db.select({ total: count() }).from(communityPosts).where(baseFilter),
    db.select({
      id: communityPosts.id,
      title: communityPosts.title,
      contentType: communityPosts.contentType,
      body: communityPosts.body,
      mediaUrl: communityPosts.mediaUrl,
      mediaType: communityPosts.mediaType,
      externalUrl: communityPosts.externalUrl,
      createdAt: communityPosts.createdAt,
      position: artistFeaturedPosts.position,
    }).from(artistFeaturedPosts)
      .innerJoin(communityPosts, eq(artistFeaturedPosts.postId, communityPosts.id))
      .where(and(
        eq(artistFeaturedPosts.artistId, artist.id),
        eq(communityPosts.authorId, artist.id),
        eq(communityPosts.status, "approved"),
        visibility,
        or(isNull(communityPosts.scheduledAt), lte(communityPosts.scheduledAt, now)),
      ))
      .orderBy(asc(artistFeaturedPosts.position))
      .limit(6),
  ]);

  const allPosts = [...posts, ...featuredRows.filter(item => !posts.some(post => post.id === item.id))];
  const postIds = allPosts.map(post => post.id);
  const [reactionRows, commentRows, myReactionRows, savedRows] = postIds.length ? await Promise.all([
    db.select({ postId: communityReactions.contentId, reaction: communityReactions.reaction, total: count() })
      .from(communityReactions)
      .where(inArray(communityReactions.contentId, postIds))
      .groupBy(communityReactions.contentId, communityReactions.reaction),
    db.select({ postId: communityComments.postId, total: count() })
      .from(communityComments)
      .where(inArray(communityComments.postId, postIds))
      .groupBy(communityComments.postId),
    actorId
      ? db.select({ postId: communityReactions.contentId, reaction: communityReactions.reaction })
          .from(communityReactions)
          .where(and(eq(communityReactions.actorId, actorId), inArray(communityReactions.contentId, postIds)))
      : Promise.resolve([]),
    actorId
      ? db.select({ postId: communityBookmarks.postId })
          .from(communityBookmarks)
          .where(and(eq(communityBookmarks.actorId, actorId), inArray(communityBookmarks.postId, postIds)))
      : Promise.resolve([]),
  ]) : [[], [], [], []];

  const reactionMap = new Map<string, { reaction: string; count: number }[]>();
  for (const row of reactionRows) {
    const values = reactionMap.get(row.postId) ?? [];
    values.push({ reaction: row.reaction, count: Number(row.total) });
    reactionMap.set(row.postId, values);
  }
  const commentMap = new Map(commentRows.map(row => [row.postId, Number(row.total)]));
  const myReactionMap = new Map(myReactionRows.map(row => [row.postId, row.reaction]));
  const savedSet = new Set(savedRows.map(row => row.postId));
  const serializePost = (post: typeof allPosts[number]) => ({
    ...post,
    createdAt: post.createdAt.toISOString(),
    reactionSummary: (reactionMap.get(post.id) ?? []).sort((a,b) => b.count-a.count),
    reactionCount: (reactionMap.get(post.id) ?? []).reduce((sum,item) => sum+item.count, 0),
    commentCount: commentMap.get(post.id) ?? 0,
    myReaction: myReactionMap.get(post.id) ?? null,
    isSaved: savedSet.has(post.id),
  });

  return <ArtistProfileView
    artist={{ ...artist, profileType: resolveProfileType(artist.profileType, artist.accountType) }}
    posts={posts.map(serializePost)}
    featuredPosts={featuredRows.map(serializePost)}
    stats={{
      posts: Number(totalPostsRows[0]?.total ?? 0),
      followers: Number(followerCountRows[0]?.total ?? 0),
      following: Number(followingCountRows[0]?.total ?? 0),
    }}
    isOwner={isOwner}
    isAuthenticated={Boolean(actorId)}
    isFollowing={following}
  />;
}
