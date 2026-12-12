import { and, count, desc, eq, gt, inArray, isNull, notInArray, or, lte } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  artistApplications,
  communityBlocks,
  communityComments,
  communityFeedFeedback,
  communityFollows,
  communityBookmarks,
  communityPosts,
  communityPostViews,
  communityReactions,
  artistWarnings,
} from "@/lib/db/schema";
import { getArtistSession } from "@/lib/security/artist-session";
import { getAdminSession } from "@/lib/security/admin-session";
import { resolveProfileType } from "@/lib/profile-types";
import { extractHashtags, normalizeHashtag } from "@/lib/hashtags";
import { rankCommunityFeed } from "@/lib/recommendations/rank-feed";
import { calcularCoracaoPrata } from "@/lib/recommendations/social-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;
const CANDIDATE_WINDOW = 80;
const PAGES_PER_WINDOW = CANDIDATE_WINDOW / PAGE_SIZE;

function addTopicWeight(weights: Map<string, number>, topic: string, weight: number) {
  const normalized = normalizeHashtag(topic.replace(/^#+/, ""));
  if (!normalized || normalized.length < 2 || weight <= 0) return;
  weights.set(normalized, Math.min(12, (weights.get(normalized) ?? 0) + weight));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const requestedPage = Number(url.searchParams.get("page") ?? "0");
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0
    ? Math.min(requestedPage, 10000)
    : 0;
  const requestedMode = url.searchParams.get("mode") ?? "for-you";
  const mode = ["for-you", "recent", "popular", "following"].includes(requestedMode)
    ? requestedMode
    : "for-you";
  const rankedMode = mode === "for-you" || mode === "popular";
  const windowOffset = rankedMode
    ? Math.floor(page / PAGES_PER_WINDOW) * CANDIDATE_WINDOW
    : page * PAGE_SIZE;
  const pageOffsetInWindow = rankedMode ? (page % PAGES_PER_WINDOW) * PAGE_SIZE : 0;
  const candidateLimit = rankedMode ? CANDIDATE_WINDOW : PAGE_SIZE;

  const [artist, admin] = await Promise.all([getArtistSession(), getAdminSession()]);
  const actorId = admin?.id ?? artist?.applicationId ?? null;
  const cacheControl = actorId ? "private, no-store" : "public, s-maxage=15, stale-while-revalidate=45";
  const now = new Date();

  const [followedRows, blockedRows, hiddenRows] = actorId
    ? await Promise.all([
        db.select({ id: communityFollows.followedId })
          .from(communityFollows)
          .where(eq(communityFollows.followerId, actorId)),
        db.select({ blockerId: communityBlocks.blockerId, blockedId: communityBlocks.blockedId })
          .from(communityBlocks)
          .where(or(eq(communityBlocks.blockerId, actorId), eq(communityBlocks.blockedId, actorId))),
        db.select({ postId: communityFeedFeedback.postId })
          .from(communityFeedFeedback)
          .where(eq(communityFeedFeedback.actorId, actorId)),
      ])
    : [[], [], []] as const;

  const followedIds = followedRows.map((row) => row.id);
  const followedSet = new Set(followedIds);
  const blockedIds = blockedRows.map((row) => row.blockerId === actorId ? row.blockedId : row.blockerId);
  const hiddenIds = hiddenRows.map((row) => row.postId);

  const generalVisibility = actorId
    ? or(
        eq(communityPosts.visibility, "public"),
        eq(communityPosts.authorId, actorId),
        ...(followedIds.length
          ? [and(eq(communityPosts.visibility, "followers"), inArray(communityPosts.authorId, followedIds))]
          : []),
      )
    : eq(communityPosts.visibility, "public");
  const followingAuthors = actorId
    ? or(
        eq(communityPosts.authorId, actorId),
        ...(followedIds.length ? [inArray(communityPosts.authorId, followedIds)] : []),
      )
    : eq(communityPosts.authorId, "__anonymous__");
  const visibility = mode === "following"
    ? and(generalVisibility, followingAuthors)
    : generalVisibility;

  const eligibility = and(
    eq(communityPosts.status, "approved"),
    or(isNull(communityPosts.scheduledAt), lte(communityPosts.scheduledAt, now)),
    visibility,
    ...(blockedIds.length ? [notInArray(communityPosts.authorId, blockedIds)] : []),
    ...(hiddenIds.length ? [notInArray(communityPosts.id, hiddenIds)] : []),
    eq(artistApplications.status, "approved"),
  );

  const [candidateRows, totalPublicRows] = await Promise.all([
    db.select({
      id: communityPosts.id,
      authorId: communityPosts.authorId,
      title: communityPosts.title,
      contentType: communityPosts.contentType,
      body: communityPosts.body,
      mediaUrl: communityPosts.mediaUrl,
      mediaType: communityPosts.mediaType,
      location: communityPosts.location,
      organizer: communityPosts.organizer,
      eventStartsAt: communityPosts.eventStartsAt,
      ticketPrice: communityPosts.ticketPrice,
      ticketUrl: communityPosts.ticketUrl,
      externalUrl: communityPosts.externalUrl,
      scheduledAt: communityPosts.scheduledAt,
      visibility: communityPosts.visibility,
      status: communityPosts.status,
      createdAt: communityPosts.createdAt,
      author: artistApplications.stageName,
      municipality: artistApplications.municipality,
      genre: artistApplications.genre,
      photoUrl: artistApplications.photoUrl,
      accountType: artistApplications.accountType,
      profileType: artistApplications.profileType,
      authorCreatedAt: artistApplications.createdAt,
      authorHeadline: artistApplications.headline,
      authorBio: artistApplications.bio,
      authorLink: artistApplications.link,
      authorCover: artistApplications.coverPhotoUrl,
    }).from(communityPosts)
      .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
      .where(eligibility)
      .orderBy(desc(communityPosts.createdAt))
      .limit(candidateLimit)
      .offset(windowOffset),
    db.select({ total: count() })
      .from(communityPosts)
      .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
      .where(eligibility),
  ]);
  const totalPublicRow = totalPublicRows[0];

  const ownScheduled = artist && !admin && page === 0
    ? await db.select({
        id: communityPosts.id,
        authorId: communityPosts.authorId,
        title: communityPosts.title,
        contentType: communityPosts.contentType,
        body: communityPosts.body,
        mediaUrl: communityPosts.mediaUrl,
        mediaType: communityPosts.mediaType,
        location: communityPosts.location,
        organizer: communityPosts.organizer,
        eventStartsAt: communityPosts.eventStartsAt,
        ticketPrice: communityPosts.ticketPrice,
        ticketUrl: communityPosts.ticketUrl,
        externalUrl: communityPosts.externalUrl,
        scheduledAt: communityPosts.scheduledAt,
        visibility: communityPosts.visibility,
        status: communityPosts.status,
        createdAt: communityPosts.createdAt,
        author: artistApplications.stageName,
        municipality: artistApplications.municipality,
        genre: artistApplications.genre,
        photoUrl: artistApplications.photoUrl,
        accountType: artistApplications.accountType,
        profileType: artistApplications.profileType,
      }).from(communityPosts)
        .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
        .where(and(
          eq(communityPosts.authorId, artist.applicationId),
          or(
            inArray(communityPosts.status, ["pending", "rejected"]),
            and(eq(communityPosts.status, "approved"), gt(communityPosts.scheduledAt, now)),
          ),
        ))
        .orderBy(desc(communityPosts.createdAt))
        .limit(20)
    : [];

  const candidateIds = candidateRows.map((post) => post.id);
  const [
    reactionCounts,
    commentCounts,
    viewCounts,
    myReactions,
    savedRows,
  ] = candidateIds.length
    ? await Promise.all([
        db.select({
          contentId: communityReactions.contentId,
          reaction: communityReactions.reaction,
          total: count(),
        }).from(communityReactions)
          .where(inArray(communityReactions.contentId, candidateIds))
          .groupBy(communityReactions.contentId, communityReactions.reaction),
        db.select({ postId: communityComments.postId, total: count() })
          .from(communityComments)
          .where(inArray(communityComments.postId, candidateIds))
          .groupBy(communityComments.postId),
        db.select({ postId: communityPostViews.postId, total: count() })
          .from(communityPostViews)
          .where(inArray(communityPostViews.postId, candidateIds))
          .groupBy(communityPostViews.postId),
        actorId
          ? db.select({
              contentId: communityReactions.contentId,
              reaction: communityReactions.reaction,
            }).from(communityReactions)
              .where(and(
                eq(communityReactions.actorId, actorId),
                inArray(communityReactions.contentId, candidateIds),
              ))
          : Promise.resolve([]),
        actorId
          ? db.select({ postId: communityBookmarks.postId })
              .from(communityBookmarks)
              .where(and(
                eq(communityBookmarks.actorId, actorId),
                inArray(communityBookmarks.postId, candidateIds),
              ))
          : Promise.resolve([]),
      ])
    : [[], [], [], [], []] as const;

  const reactionTotalByPost = new Map<string, number>();
  const reactionSummary = new Map<string, { reaction: string; count: number }[]>();
  for (const row of reactionCounts) {
    const total = Number(row.total);
    reactionTotalByPost.set(row.contentId, (reactionTotalByPost.get(row.contentId) ?? 0) + total);
    const summary = reactionSummary.get(row.contentId) ?? [];
    summary.push({ reaction: row.reaction, count: total });
    reactionSummary.set(row.contentId, summary);
  }

  const commentTotalByPost = new Map(commentCounts.map((row) => [row.postId, Number(row.total)]));
  const viewTotalByPost = new Map(viewCounts.map((row) => [row.postId, Number(row.total)]));
  const myReactionByPost = new Map(myReactions.map((row) => [row.contentId, row.reaction]));
  const saved = new Set(savedRows.map((row) => row.postId));

  // Confiança interna calculada em lote para não consultar a base uma vez por publicação.
  const authorIds = [...new Set(candidateRows.map((post) => post.authorId))];
  const trustByAuthor = new Map<string, number>();
  if (authorIds.length) {
    const warningSince = new Date(now.getTime() - 180 * 86_400_000);
    const consistencySince = new Date(now.getTime() - 30 * 86_400_000);
    const [warnings, recentPosts] = await Promise.all([
      db.select({ artistId: artistWarnings.artistId, total: count() })
        .from(artistWarnings)
        .where(and(inArray(artistWarnings.artistId, authorIds), gt(artistWarnings.createdAt, warningSince)))
        .groupBy(artistWarnings.artistId),
      db.select({ authorId: communityPosts.authorId, total: count() })
        .from(communityPosts)
        .where(and(
          inArray(communityPosts.authorId, authorIds),
          eq(communityPosts.status, "approved"),
          gt(communityPosts.createdAt, consistencySince),
        ))
        .groupBy(communityPosts.authorId),
    ]);
    const warningCount = new Map(warnings.map((row) => [row.artistId, Number(row.total)]));
    const postCount = new Map(recentPosts.map((row) => [row.authorId, Number(row.total)]));
    const perAuthor = new Map<string, { actions: number; views: number; profile: typeof candidateRows[number] }>();
    for (const post of candidateRows) {
      const current = perAuthor.get(post.authorId) ?? { actions: 0, views: 0, profile: post };
      current.actions += (reactionTotalByPost.get(post.id) ?? 0) + (commentTotalByPost.get(post.id) ?? 0);
      current.views += viewTotalByPost.get(post.id) ?? 0;
      perAuthor.set(post.authorId, current);
    }
    for (const [authorId, values] of perAuthor) {
      const p = values.profile;
      const completenessFields = [p.authorHeadline, p.authorBio, p.genre, p.municipality, p.photoUrl, p.authorLink, p.authorCover];
      const completeness = completenessFields.filter((value) => typeof value === "string" && value.trim().length > 0).length / completenessFields.length;
      const ageDays = Math.max(0, (now.getTime() - p.authorCreatedAt.getTime()) / 86_400_000);
      const engagementRate = values.actions / Math.max(20, values.views);
      const trust = calcularCoracaoPrata({
        accountAgeDays: ageDays,
        profileCompleteness: completeness,
        consistency: Math.min(1, (postCount.get(authorId) ?? 0) / 8),
        positiveInteractionRate: Math.min(1, engagementRate),
        confirmedReports: 0,
        recentWarnings: warningCount.get(authorId) ?? 0,
      });
      trustByAuthor.set(authorId, trust.multiplier);
    }
  }

  // Build a compact interest profile from explicit actions made by this account.
  // It stores no device fingerprint, contacts, precise location or sensitive traits.
  let topicSignals: { topic: string; weight: number }[] = [];
  if (actorId && mode === "for-you") {
    const [reactionSignals, commentSignals, bookmarkSignals, followedProfiles] = await Promise.all([
      db.select({
        postId: communityReactions.contentId,
        createdAt: communityReactions.createdAt,
      }).from(communityReactions)
        .where(eq(communityReactions.actorId, actorId))
        .orderBy(desc(communityReactions.createdAt))
        .limit(100),
      db.select({
        postId: communityComments.postId,
        createdAt: communityComments.createdAt,
      }).from(communityComments)
        .where(eq(communityComments.authorId, actorId))
        .orderBy(desc(communityComments.createdAt))
        .limit(100),
      db.select({
        postId: communityBookmarks.postId,
        createdAt: communityBookmarks.createdAt,
      }).from(communityBookmarks)
        .where(eq(communityBookmarks.actorId, actorId))
        .orderBy(desc(communityBookmarks.createdAt))
        .limit(100),
      followedIds.length
        ? db.select({ genre: artistApplications.genre })
            .from(artistApplications)
            .where(and(
              inArray(artistApplications.id, followedIds),
              eq(artistApplications.status, "approved"),
            ))
        : Promise.resolve([]),
    ]);

    const activityByPost = new Map<string, { weight: number; createdAt: Date }>();
    const recordActivity = (postId: string, weight: number, createdAt: Date) => {
      const existing = activityByPost.get(postId);
      activityByPost.set(postId, {
        weight: (existing?.weight ?? 0) + weight,
        createdAt: !existing || createdAt > existing.createdAt ? createdAt : existing.createdAt,
      });
    };

    for (const row of reactionSignals) recordActivity(row.postId, 2.5, row.createdAt);
    for (const row of commentSignals) recordActivity(row.postId, 3.5, row.createdAt);
    for (const row of bookmarkSignals) recordActivity(row.postId, 4.5, row.createdAt);

    const topicWeightMap = new Map<string, number>();
    const signalPostIds = [...activityByPost.keys()].slice(0, 180);
    if (signalPostIds.length) {
      const signalPosts = await db.select({
        id: communityPosts.id,
        title: communityPosts.title,
        body: communityPosts.body,
        genre: artistApplications.genre,
      }).from(communityPosts)
        .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
        .where(and(
          inArray(communityPosts.id, signalPostIds),
          eq(communityPosts.status, "approved"),
          eq(artistApplications.status, "approved"),
        ));

      for (const signalPost of signalPosts) {
        const activity = activityByPost.get(signalPost.id);
        if (!activity) continue;
        const ageDays = Math.max(0, (now.getTime() - activity.createdAt.getTime()) / 86_400_000);
        const decay = Math.exp(-ageDays / 45);
        const weight = Math.min(6, activity.weight) * decay;
        const topics = new Set([
          ...extractHashtags(`${signalPost.title} ${signalPost.body}`),
          ...signalPost.genre.split(/[,/|&;]+/).map((value) => normalizeHashtag(value)),
        ]);
        for (const topic of topics) addTopicWeight(topicWeightMap, topic, weight);
      }
    }

    for (const profile of followedProfiles) {
      for (const genre of profile.genre.split(/[,/|&;]+/)) addTopicWeight(topicWeightMap, genre, 1.6);
    }
    topicSignals = [...topicWeightMap].map(([topic, weight]) => ({ topic, weight }));
  }

  const scoredCandidates = rankedMode
    ? rankCommunityFeed(candidateRows.map((post) => ({
        ...post,
        reactionCount: reactionTotalByPost.get(post.id) ?? 0,
        commentCount: commentTotalByPost.get(post.id) ?? 0,
        viewCount: viewTotalByPost.get(post.id) ?? 0,
        isFollowed: followedSet.has(post.authorId),
        trustMultiplier: trustByAuthor.get(post.authorId),
      })), mode === "for-you" ? topicSignals : [], now)
    : candidateRows.map((post) => ({ ...post, recommendationReason: null }));

  const selectedCandidates = rankedMode
    ? scoredCandidates.slice(pageOffsetInWindow, pageOffsetInWindow + PAGE_SIZE)
    : scoredCandidates;
  const posts = [
    ...ownScheduled,
    ...selectedCandidates,
  ];
  const base = {
    authenticated: Boolean(actorId),
    totalPosts: Number(totalPublicRow?.total ?? 0),
    recommendationVersion: "social-12-v1",
    recommendationMode: mode,
    artist: !admin && artist
      ? {
          stageName: artist.stageName,
          applicationId: artist.applicationId,
          photoUrl: artist.photoUrl,
          profileType: resolveProfileType(artist.profileType, artist.accountType),
        }
      : null,
    admin: admin
      ? { displayName: admin.displayName, id: admin.id, role: admin.role }
      : null,
  };

  const hasMore = windowOffset + pageOffsetInWindow + selectedCandidates.length <
    Number(totalPublicRow?.total ?? 0);

  return NextResponse.json({
    ...base,
    posts: posts.map((post) => ({
      ...post,
      profileType: resolveProfileType(post.profileType, post.accountType),
      reactionCount: reactionTotalByPost.get(post.id) ?? 0,
      reactionSummary: (reactionSummary.get(post.id) ?? [])
        .sort((a, b) => b.count - a.count)
        .slice(0, 3),
      commentCount: commentTotalByPost.get(post.id) ?? 0,
      viewCount: viewTotalByPost.get(post.id) ?? 0,
      myReaction: myReactionByPost.get(post.id) ?? null,
      isMine: actorId === post.authorId,
      isFollowing: followedSet.has(post.authorId),
      isSaved: saved.has(post.id),
      recommendationReason: "recommendationReason" in post
        ? post.recommendationReason
        : null,
    })),
    page,
    hasMore,
  }, {
    headers: {
      "Cache-Control": cacheControl,
      "Vary": "Cookie",
    },
  });
}
