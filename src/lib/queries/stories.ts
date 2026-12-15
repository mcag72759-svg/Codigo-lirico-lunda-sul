import "server-only";

import { and, asc, eq, gt, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { staff, stories, users } from "@/db/schema";

export type StoryItem = {
  id: string;
  mediaUrl: string;
  mediaKind: "imagem" | "video";
  caption: string;
  createdAt: Date;
  expiresAt: Date;
  viewerViewed: boolean;
  ownViewCount: number | null;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
    verified: boolean;
  };
};

/**
 * Stories are deliberately follower-only. The query excludes suspended users,
 * expired stories and both directions of a block relationship.
 */
export async function getStoriesForViewer(viewerId: string): Promise<StoryItem[]> {
  const now = new Date();
  const rows = await getDb()
    .select({
      id: stories.id,
      mediaUrl: stories.mediaUrl,
      mediaKind: stories.mediaKind,
      caption: stories.caption,
      createdAt: stories.createdAt,
      expiresAt: stories.expiresAt,
      authorId: users.id,
      username: users.username,
      displayName: users.displayName,
      avatarUrl: users.avatarUrl,
      verified: users.verified,
      viewerViewed: sql<boolean>`exists (
        select 1 from story_views sv
        where sv.story_id = ${stories.id} and sv.viewer_id = ${viewerId}
      )`,
      ownViewCount: sql<number | null>`case
        when ${stories.authorId} = ${viewerId}
        then (select count(*)::int from story_views sv where sv.story_id = ${stories.id})
        else null
      end`,
    })
    .from(stories)
    .innerJoin(users, eq(users.id, stories.authorId))
    .where(and(
      gt(stories.expiresAt, now),
      eq(users.status, "ativo"),
      sql`not exists (select 1 from staff s where s.user_id = ${users.id})`,
      sql`(
        ${stories.authorId} = ${viewerId}
        or exists (
          select 1 from follows f
          where f.follower_id = ${viewerId} and f.followed_id = ${stories.authorId}
        )
      )`,
      sql`not exists (
        select 1 from blocks b
        where (b.blocker_id = ${viewerId} and b.blocked_id = ${stories.authorId})
           or (b.blocker_id = ${stories.authorId} and b.blocked_id = ${viewerId})
      )`,
    ))
    .orderBy(asc(stories.createdAt))
    .limit(80);

  return rows.map((row) => ({
    id: row.id,
    mediaUrl: row.mediaUrl,
    mediaKind: row.mediaKind as "imagem" | "video",
    caption: row.caption,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
    viewerViewed: Boolean(row.viewerViewed),
    ownViewCount: row.ownViewCount,
    author: {
      id: row.authorId,
      username: row.username,
      displayName: row.displayName,
      avatarUrl: row.avatarUrl,
      verified: row.verified,
    },
  }));
}
