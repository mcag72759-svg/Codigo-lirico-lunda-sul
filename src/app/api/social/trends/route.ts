import { and, count, desc, eq, gt, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  artistApplications,
  communityComments,
  communityPosts,
  communityPostViews,
  communityReactions,
} from "@/lib/db/schema";
import { rankRadarPrata, scoreEmAltaPrata } from "@/lib/recommendations/social-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Tendências calculadas com publicações aprovadas dos últimos dois dias. */
export async function GET() {
  const now = new Date();
  const since = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  const posts = await db.select({
    id: communityPosts.id,
    title: communityPosts.title,
    body: communityPosts.body,
    createdAt: communityPosts.createdAt,
    region: artistApplications.municipality,
    genre: artistApplications.genre,
  }).from(communityPosts)
    .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
    .where(and(
      eq(communityPosts.status, "approved"),
      eq(communityPosts.visibility, "public"),
      eq(artistApplications.status, "approved"),
      gt(communityPosts.createdAt, since),
    ))
    .orderBy(desc(communityPosts.createdAt))
    .limit(100);

  const ids = posts.map((post) => post.id);
  if (!ids.length) {
    return NextResponse.json({ tags: [], posts: [] }, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  }

  const [reactions, comments, views] = await Promise.all([
    db.select({ postId: communityReactions.contentId, total: count() })
      .from(communityReactions).where(inArray(communityReactions.contentId, ids))
      .groupBy(communityReactions.contentId),
    db.select({ postId: communityComments.postId, total: count() })
      .from(communityComments).where(inArray(communityComments.postId, ids))
      .groupBy(communityComments.postId),
    db.select({ postId: communityPostViews.postId, total: count() })
      .from(communityPostViews).where(inArray(communityPostViews.postId, ids))
      .groupBy(communityPostViews.postId),
  ]);

  const reactionCounts = new Map(reactions.map((row) => [row.postId, Number(row.total)]));
  const commentCounts = new Map(comments.map((row) => [row.postId, Number(row.total)]));
  const viewCounts = new Map(views.map((row) => [row.postId, Number(row.total)]));

  const tags = rankRadarPrata(posts.map((post) => ({
    id: post.id,
    text: post.title + " " + post.body,
    createdAt: post.createdAt,
    views: viewCounts.get(post.id) ?? 0,
    region: post.region,
    genre: post.genre,
  })), now).slice(0, 12);

  const hotPosts = posts.map((post) => ({
    id: post.id,
    title: post.title,
    body: post.body.slice(0, 180),
    createdAt: post.createdAt,
    region: post.region,
    genre: post.genre,
    views: viewCounts.get(post.id) ?? 0,
    reactions: reactionCounts.get(post.id) ?? 0,
    comments: commentCounts.get(post.id) ?? 0,
    score: scoreEmAltaPrata({
      createdAt: post.createdAt,
      views: viewCounts.get(post.id) ?? 0,
      reactions: reactionCounts.get(post.id) ?? 0,
      comments: commentCounts.get(post.id) ?? 0,
    }, now),
  })).sort((a, b) => b.score - a.score).slice(0, 5);

  return NextResponse.json({ tags, posts: hotPosts, windowHours: 48 }, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}
