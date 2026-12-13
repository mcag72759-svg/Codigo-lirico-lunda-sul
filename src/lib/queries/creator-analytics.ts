import "server-only";

import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { posts } from "@/db/schema";

export type CreatorPostMetric = {
  id: string;
  title: string | null;
  kind: string;
  createdAt: Date;
  views: number;
  reactions: number;
  comments: number;
  reposts: number;
};

export type CreatorAnalytics = {
  postsLast30Days: number;
  viewsLast30Days: number;
  reactionsLast30Days: number;
  commentsLast30Days: number;
  repostsLast30Days: number;
  topPosts: CreatorPostMetric[];
};

export async function getCreatorAnalytics(userId: string): Promise<CreatorAnalytics> {
  const db = getDb();
  const [totals] = await db
    .select({
      postsLast30Days: sql<number>`count(*) filter (where ${posts.createdAt} >= now() - interval '30 days')::int`,
      viewsLast30Days: sql<number>`coalesce(sum((
        select count(*)::int from post_views v
        where v.post_id = ${posts.id} and v.day >= current_date - 30
      )), 0)::int`,
      reactionsLast30Days: sql<number>`coalesce(sum((
        select count(*)::int from post_reactions r
        where r.post_id = ${posts.id} and r.created_at >= now() - interval '30 days'
      )), 0)::int`,
      commentsLast30Days: sql<number>`coalesce(sum((
        select count(*)::int from comments c
        where c.post_id = ${posts.id} and c.status = 'publicado'
          and c.created_at >= now() - interval '30 days'
      )), 0)::int`,
      repostsLast30Days: sql<number>`coalesce(sum((
        select count(*)::int from post_reposts r
        where r.post_id = ${posts.id} and r.created_at >= now() - interval '30 days'
      )), 0)::int`,
    })
    .from(posts)
    .where(and(eq(posts.authorId, userId), eq(posts.status, "publicado")));

  const rows = await db
    .select({
      id: posts.id,
      title: posts.title,
      kind: posts.kind,
      createdAt: posts.createdAt,
      views: sql<number>`(select count(*)::int from post_views v where v.post_id = ${posts.id} and v.day >= current_date - 30)`,
      reactions: sql<number>`(select count(*)::int from post_reactions r where r.post_id = ${posts.id} and r.created_at >= now() - interval '30 days')`,
      comments: sql<number>`(select count(*)::int from comments c where c.post_id = ${posts.id} and c.status = 'publicado' and c.created_at >= now() - interval '30 days')`,
      reposts: sql<number>`(select count(*)::int from post_reposts r where r.post_id = ${posts.id} and r.created_at >= now() - interval '30 days')`,
    })
    .from(posts)
    .where(and(eq(posts.authorId, userId), eq(posts.status, "publicado")))
    .orderBy(desc(sql`(select count(*) from post_views v where v.post_id = ${posts.id} and v.day >= current_date - 30)`), desc(posts.createdAt))
    .limit(10);

  return {
    postsLast30Days: Number(totals?.postsLast30Days ?? 0),
    viewsLast30Days: Number(totals?.viewsLast30Days ?? 0),
    reactionsLast30Days: Number(totals?.reactionsLast30Days ?? 0),
    commentsLast30Days: Number(totals?.commentsLast30Days ?? 0),
    repostsLast30Days: Number(totals?.repostsLast30Days ?? 0),
    topPosts: rows.map((row) => ({
      id: row.id,
      title: row.title,
      kind: row.kind,
      createdAt: row.createdAt,
      views: Number(row.views ?? 0),
      reactions: Number(row.reactions ?? 0),
      comments: Number(row.comments ?? 0),
      reposts: Number(row.reposts ?? 0),
    })),
  };
}
