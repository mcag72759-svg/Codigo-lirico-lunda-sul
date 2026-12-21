import "server-only";
import { and, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db/client";
import { bookmarks, comments, postReactions, postReposts, posts, staff, users } from "@/db/schema";
import { REACTION_KINDS, type ReactionKind } from "@/lib/constants";
import { rankFeedCandidates, rankSearchCandidates, scoreAgenda, scoreOportunidade, scoreCena, scoreRadar } from "@/lib/algorithms/engine";

export type AuthorInfo = {
  id: string;
  username: string;
  displayName: string;
  accountType: string;
  avatarUrl: string | null;
  verified: boolean;
  genres?: string[];
  location?: string | null;
  openToWork?: boolean;
  followers?: number;
  mutualFollows?: number;
  accountAgeDays?: number;
  lastLoginAt?: Date | null;
  profileCompleteness?: number;
  openReports?: number;
  viewerFollows?: boolean;
};

export type PostItem = {
  id: string;
  kind: string;
  title: string | null;
  body: string;
  mediaUrl: string | null;
  mediaKind: string | null;
  coverUrl: string | null;
  posterUrl: string | null;
  linkUrl: string | null;
  eventAt: Date | null;
  location: string | null;
  createdAt: Date;
  author: AuthorInfo;
  reactionCount: number;
  viewCount?: number;
  commentCount: number;
  reactions: Partial<Record<ReactionKind, number>>;
  viewerReaction: ReactionKind | null;
  viewerSaved: boolean;
  viewerAlreadySaw: boolean;
  repostCount: number;
  viewerReposted: boolean;
};

export type CommentItem = {
  id: string;
  parentId: string | null;
  body: string;
  createdAt: Date;
  author: AuthorInfo;
  likes: number;
  viewerLiked: boolean;
};

const PAGE_SIZE = 20;

type ViewerFeedContext = {
  genres: string[];
  location: string | null;
  scope: "local" | "regional" | "national" | "global";
  preferredKinds: string[];
};

// Preferências derivadas de escolhas explícitas: géneros/localização do perfil e formatos guardados.
async function getViewerFeedContext(viewerId: string): Promise<ViewerFeedContext> {
  const [[viewer], savedKinds] = await Promise.all([
    getDb()
      .select({ genres: users.genres, location: users.location })
      .from(users)
      .where(eq(users.id, viewerId))
      .limit(1),
    getDb()
      .select({ mediaKind: posts.mediaKind, kind: posts.kind })
      .from(bookmarks)
      .innerJoin(posts, eq(bookmarks.postId, posts.id))
      .where(eq(bookmarks.userId, viewerId))
      .orderBy(desc(bookmarks.createdAt))
      .limit(100),
  ]);

  const preferredKinds = [...new Set(
    savedKinds
      .flatMap((item) => [item.mediaKind, item.kind])
      .filter((value): value is string => Boolean(value)),
  )];
  const location = viewer?.location ?? null;

  return {
    genres: viewer?.genres ?? [],
    location,
    scope: location ? "local" : "global",
    preferredKinds,
  };
}

// Quem tem bloqueio mútuo com o visualizador não aparece nas listas.
function notBlockedBy(viewerId: string | null): SQL {
  if (!viewerId) return sql`true`;
  return sql`not exists (
    select 1 from blocks b
    where (b.blocker_id = ${viewerId} and b.blocked_id = ${posts.authorId})
       or (b.blocker_id = ${posts.authorId} and b.blocked_id = ${viewerId})
  )`;
}

// Coração de Prata: engagement (reações + 2 × comentários) pesa mais se a pessoa segue o autor,
// e a idade da publicação faz a pontuação decair. Calculado na base, para paginar bem.
export function feedScore(viewerId: string | null): SQL {
  const follows = viewerId
    ? sql`exists (select 1 from follows f where f.follower_id = ${viewerId} and f.followed_id = ${posts.authorId})`
    : sql`false`;
  const engagement = sql`(1
    + (select count(*) from post_reactions pr where pr.post_id = ${posts.id})
    + 2 * (select count(*) from comments c where c.post_id = ${posts.id} and c.status = 'publicado'))`;
  return sql`((${engagement}) * (case when ${follows} then 3 else 1 end))
    / power(extract(epoch from (now() - ${posts.createdAt})) / 3600 + 2, 1.3)`;
}

function commentsNotBlockedBy(viewerId: string | null): SQL {
  if (!viewerId) return sql`true`;
  return sql`not exists (
    select 1 from blocks b
    where (b.blocker_id = ${viewerId} and b.blocked_id = ${comments.authorId})
       or (b.blocker_id = ${comments.authorId} and b.blocked_id = ${viewerId})
  )`;
}

async function selectPosts(options: {
  viewerId: string | null;
  where?: SQL;
  order: SQL[];
  limit?: number;
  offset?: number;
}): Promise<PostItem[]> {
  const db = getDb();
  const viewerId = options.viewerId;

  const rows = await db
    .select({
      id: posts.id,
      kind: posts.kind,
      title: posts.title,
      body: posts.body,
      mediaUrl: posts.mediaUrl,
      mediaKind: posts.mediaKind,
      coverUrl: posts.coverUrl,
      linkUrl: posts.linkUrl,
      eventAt: posts.eventAt,
      location: posts.location,
      createdAt: posts.createdAt,
      authorId: users.id,
      authorUsername: users.username,
      authorName: sql<string>`coalesce(nullif(btrim(${users.artisticName}), ''), ${users.displayName})`,
      authorType: users.accountType,
      authorAvatar: users.avatarUrl,
      authorVerified: users.verified,
      authorGenres: users.genres,
      authorLocation: users.location,
      authorOpenToWork: users.openToWork,
      authorFollowers: sql<number>`(select count(*)::int from follows f where f.followed_id = ${users.id})`,
      authorMutualFollows: viewerId
        ? sql<number>`(select count(*)::int from follows vf join follows af on af.followed_id = vf.followed_id where vf.follower_id = ${viewerId} and af.follower_id = ${users.id})`
        : sql<number>`0`,
      viewCount: sql<number>`(select count(*)::int from post_views v where v.post_id = ${posts.id} and v.day >= current_date - 7)`,
      authorAccountAgeDays: sql<number>`greatest(0, extract(epoch from (now() - ${users.createdAt})) / 86400)::int`,
      authorLastLoginAt: users.lastLoginAt,
      authorProfileCompleteness: sql<number>`(case when ${users.bio} is not null and btrim(${users.bio}) <> '' then 20 else 0 end + case when ${users.location} is not null then 10 else 0 end + case when cardinality(${users.genres}) > 0 then 15 else 0 end + case when ${users.avatarUrl} is not null then 15 else 0 end + case when ${users.coverUrl} is not null then 10 else 0 end + case when ${users.artisticName} is not null then 15 else 0 end + case when ${users.websiteUrl} is not null then 5 else 0 end)`,
      authorOpenReports: sql<number>`(select count(*)::int from reports r where r.reported_user_id = ${users.id} and r.status in ('aberta','em_analise'))`,
      authorViewerFollows: viewerId
        ? sql<boolean>`exists (select 1 from follows f where f.follower_id = ${viewerId} and f.followed_id = ${users.id})`
        : sql<boolean>`false`,
      viewerAlreadySaw: viewerId
        ? sql<boolean>`exists (select 1 from post_views v where v.post_id = ${posts.id} and v.viewer_key = ${`user:${viewerId}`})`
        : sql<boolean>`false`,
      reactionCount: sql<number>`(select count(*)::int from post_reactions pr where pr.post_id = ${posts.id})`,
      commentCount: sql<number>`(select count(*)::int from comments c where c.post_id = ${posts.id} and c.status = 'publicado')`,
      viewerReaction: viewerId
        ? sql<string | null>`(select pr.kind from post_reactions pr where pr.post_id = ${posts.id} and pr.user_id = ${viewerId})`
        : sql<string | null>`null`,
      viewerSaved: viewerId
        ? sql<boolean>`exists (select 1 from bookmarks b where b.post_id = ${posts.id} and b.user_id = ${viewerId})`
        : sql<boolean>`false`,
    })
    .from(posts)
    .innerJoin(users, eq(users.id, posts.authorId))
    .where(and(
      eq(posts.status, "publicado"),
      eq(users.status, "ativo"),
      sql`not exists (select 1 from staff s where s.user_id = ${users.id} and s.role <> 'proprietario')`,
      notBlockedBy(viewerId),
      options.where,
    ))
    .orderBy(...options.order)
    .limit(options.limit ?? PAGE_SIZE)
    .offset(options.offset ?? 0);

  if (rows.length === 0) return [];

  const breakdown = await db
    .select({ postId: postReactions.postId, kind: postReactions.kind, total: sql<number>`count(*)::int` })
    .from(postReactions)
    .where(inArray(postReactions.postId, rows.map((row) => row.id)))
    .groupBy(postReactions.postId, postReactions.kind);

  const byPost = new Map<string, Partial<Record<ReactionKind, number>>>();
  for (const item of breakdown) {
    const current = byPost.get(item.postId) ?? {};
    if ((REACTION_KINDS as readonly string[]).includes(item.kind)) {
      current[item.kind as ReactionKind] = item.total;
    }
    byPost.set(item.postId, current);
  }

  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    mediaUrl: row.mediaUrl,
    mediaKind: row.mediaKind,
    coverUrl: row.coverUrl,
    posterUrl: row.mediaKind === "video" ? row.coverUrl : null,
    linkUrl: row.linkUrl,
    eventAt: row.eventAt,
    location: row.location,
    createdAt: row.createdAt,
    author: {
      id: row.authorId,
      username: row.authorUsername,
      displayName: row.authorName,
      accountType: row.authorType,
      avatarUrl: row.authorAvatar,
      verified: row.authorVerified,
      genres: row.authorGenres ?? [],
      location: row.authorLocation,
      openToWork: row.authorOpenToWork,
      followers: row.authorFollowers,
      mutualFollows: row.authorMutualFollows,
      accountAgeDays: row.authorAccountAgeDays,
      lastLoginAt: row.authorLastLoginAt,
      profileCompleteness: row.authorProfileCompleteness,
      openReports: row.authorOpenReports,
      viewerFollows: Boolean(row.authorViewerFollows),
    },
    reactionCount: row.reactionCount,
    viewCount: row.viewCount,
    commentCount: row.commentCount,
    reactions: byPost.get(row.id) ?? {},
    viewerReaction: (row.viewerReaction as ReactionKind | null) ?? null,
    viewerSaved: Boolean(row.viewerSaved),
    viewerAlreadySaw: Boolean(row.viewerAlreadySaw),
    repostCount: 0,
    viewerReposted: false,
  }));
}

function isMissingSocialTable(error: unknown): boolean {
  return typeof error === "object" && error !== null &&
    "code" in error && (error as { code?: string }).code === "42P01";
}

async function attachRepostStats(items: PostItem[], viewerId: string | null): Promise<PostItem[]> {
  if (items.length === 0) return items;
  try {
    const rows = await getDb()
      .select({
        postId: postReposts.postId,
        total: sql<number>`count(*)::int`,
        viewerReposted: viewerId
          ? sql<boolean>`coalesce(bool_or(${postReposts.userId} = ${viewerId}), false)`
          : sql<boolean>`false`,
      })
      .from(postReposts)
      .where(inArray(postReposts.postId, items.map((item) => item.id)))
      .groupBy(postReposts.postId);
    const byPost = new Map(rows.map((row) => [row.postId, row]));
    return items.map((item) => {
      const stats = byPost.get(item.id);
      return { ...item, repostCount: Number(stats?.total ?? 0), viewerReposted: Boolean(stats?.viewerReposted) };
    });
  } catch (error) {
    // Compatibilidade temporária apenas com bases anteriores à migração aditiva.
    if (!isMissingSocialTable(error)) throw error;
    return items;
  }
}

export async function getFeed(viewerId: string, page = 0): Promise<PostItem[]> {
  const baseWhere = sql`${posts.createdAt} > now() - interval '30 days'`;

  // O contexto pessoal e os candidatos do feed são independentes.
  // Consultá-los em paralelo elimina uma espera sequencial pela base de dados.
  const viewerContextPromise = getViewerFeedContext(viewerId);
  const candidatesPromise = (async (): Promise<PostItem[]> => {
    try {
      return await selectPosts({
        viewerId,
        where: and(baseWhere, sql`not exists (
          select 1 from feed_feedback ff where ff.user_id = ${viewerId} and ff.post_id = ${posts.id}
        )`),
        order: [sql`${feedScore(viewerId)} desc`, desc(posts.createdAt)],
        limit: PAGE_SIZE * 4,
        offset: page * PAGE_SIZE,
      });
    } catch (error) {
      if (!isMissingSocialTable(error)) throw error;
      return selectPosts({
        viewerId,
        where: baseWhere,
        order: [sql`${feedScore(viewerId)} desc`, desc(posts.createdAt)],
        limit: PAGE_SIZE * 4,
        offset: page * PAGE_SIZE,
      });
    }
  })();

  const [viewerContext, initialCandidates] = await Promise.all([
    viewerContextPromise,
    candidatesPromise,
  ]);
  const candidates = await attachRepostStats(initialCandidates, viewerId);
  if (candidates.length === 0) return [];

  const now = Date.now();
  const viewerGenres = viewerContext.genres;
  const viewerLocation = viewerContext.location;
  const preferredKinds = viewerContext.preferredKinds;
  const viewerScope = viewerContext.scope;
  const features = candidates.map((post) => {
    const ageHours = Math.max(0, (now - post.createdAt.getTime()) / 3_600_000);
    const tags = [...((post.title ?? "") + " " + post.body).matchAll(/#([\p{L}\p{N}_]+)/gu)].map((match) => match[1]);
    const sameLocation = Boolean(viewerLocation && post.author.location &&
      viewerLocation.toLocaleLowerCase() === post.author.location.toLocaleLowerCase());
    const eventHours = post.eventAt ? (post.eventAt.getTime() - now) / 3_600_000 : 999999;
    const inactiveDays = post.author.lastLoginAt
      ? Math.max(0, (now - new Date(post.author.lastLoginAt).getTime()) / 86_400_000)
      : 365;
    return {
      id: post.id,
      authorId: post.author.id,
      ageHours,
      ageDays: ageHours / 24,
      reactionCount: post.reactionCount,
      reactions: post.reactions,
      commentCount: post.commentCount,
      viewCount: post.viewCount ?? 0,
      repostCount: post.repostCount,
      followsAuthor: Boolean(post.author.viewerFollows),
      kind: post.kind,
      mediaKind: post.mediaKind,
      hasMedia: Boolean(post.mediaUrl),
      hasLink: Boolean(post.linkUrl),
      title: post.title,
      hasTitle: Boolean(post.title?.trim()),
      body: post.body,
      bodyLength: post.body.trim().length,
      wordCount: (post.body.match(/[\p{L}\p{N}]+/gu) ?? []).length,
      hashtagCount: tags.length,
      tagPostCount: tags.length,
      tagAgeHours: ageHours,
      accountType: post.author.accountType,
      viewerGenres,
      postGenres: post.author.genres ?? [],
      preferredKinds,
      profileCompleteness: post.author.profileCompleteness ?? 0,
      verified: post.author.verified,
      followers: post.author.followers ?? 0,
      sameLocation,
      viewerScope,
      eventHours,
      mutualFollows: post.author.mutualFollows ?? 0,
      duplicateSimilarity: 0,
      reports: post.author.openReports ?? 0,
      accountAgeDays: post.author.accountAgeDays ?? 365,
      creatorInactiveDays: inactiveDays,
      viewerAlreadySaw: post.viewerAlreadySaw,
      viewerSavedKind: preferredKinds.includes(post.mediaKind || post.kind),
      openToWork: Boolean(post.author.openToWork),
      creatorSkills: post.author.genres ?? [],
      opportunitySkills: tags,
      unreadMessages: 0,
      lastMessageAgeHours: 720,
      notificationKind: "",
      notificationAgeHours: 0,
      failedAttemptsInWindow: 0,
      actionsPerMinute: 0,
      explorationRatio: 0.35,
    };
  });

  try {
    const scoreRows = await getDb().execute(sql`
      WITH catalog_status AS (
        SELECT count(*) FILTER (WHERE enabled = true) >= 130 AS algorithms_ready
        FROM social_algorithm_catalog
      ),
      candidates AS (
        SELECT value,
          (row_number() OVER (PARTITION BY value ->> 'authorId' ORDER BY (value ->> 'ageHours')::numeric ASC) - 1)::int AS author_repeats
        FROM jsonb_array_elements(${JSON.stringify(features)}::jsonb) AS entries(value)
      )
      SELECT
        value ->> 'id' AS post_id,
        social_feed_rank(value || jsonb_build_object('postsByAuthorInFeed', author_repeats)) AS score
      FROM candidates
      CROSS JOIN catalog_status
      WHERE catalog_status.algorithms_ready
      ORDER BY score DESC, (value ->> 'ageHours')::numeric ASC
    `) as unknown as Array<{ post_id: string; score: number | string }>;
    const order = new Map(scoreRows.map((row, index) => [row.post_id, index]));
    if (order.size === candidates.length) {
      return [...candidates]
        .sort((a, b) => (order.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (order.get(b.id) ?? Number.MAX_SAFE_INTEGER))
        .slice(0, PAGE_SIZE);
    }
  } catch (error) {
    console.error("Ranking SQL indisponível; usado motor TypeScript de reserva.", error);
  }

  return rankFeedCandidates(candidates, now, viewerContext).slice(0, PAGE_SIZE);
}

export async function getFollowingFeed(viewerId: string, page = 0): Promise<PostItem[]> {
  const viewerContext = await getViewerFeedContext(viewerId);
  const baseWhere = and(
    sql`exists (select 1 from follows f where f.follower_id = ${viewerId} and f.followed_id = ${posts.authorId})`,
    sql`${posts.createdAt} > now() - interval '30 days'`,
  );
  let candidates: PostItem[];
  try {
    candidates = await selectPosts({
      viewerId,
      where: and(baseWhere, sql`not exists (
        select 1 from feed_feedback ff where ff.user_id = ${viewerId} and ff.post_id = ${posts.id}
      )`),
      order: [sql`${feedScore(viewerId)} desc`, desc(posts.createdAt)],
      limit: PAGE_SIZE * 4,
      offset: page * PAGE_SIZE,
    });
  } catch (error) {
    if (!isMissingSocialTable(error)) throw error;
    candidates = await selectPosts({
      viewerId,
      where: baseWhere,
      order: [sql`${feedScore(viewerId)} desc`, desc(posts.createdAt)],
      limit: PAGE_SIZE * 4,
      offset: page * PAGE_SIZE,
    });
  }
  const ranked = rankFeedCandidates(candidates, Date.now(), viewerContext).slice(0, PAGE_SIZE);
  return attachRepostStats(ranked, viewerId);
}
export async function getRecentFeed(viewerId: string, page = 0): Promise<PostItem[]> {
  const candidates = await selectPosts({
    viewerId,
    where: sql`${posts.createdAt} > now() - interval '30 days'`,
    order: [desc(posts.createdAt)],
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });
  return attachRepostStats(candidates, viewerId);
}

export async function getVideos(
  viewerId: string | null,
  page = 0,
  followingOnly = false,
): Promise<PostItem[]> {
  if (followingOnly && !viewerId) return [];
  const viewerContext = viewerId ? await getViewerFeedContext(viewerId) : {};
  const baseWhere = and(
    or(eq(posts.kind, "video"), eq(posts.mediaKind, "video")),
    followingOnly && viewerId
      ? sql`exists (select 1 from follows f where f.follower_id = ${viewerId} and f.followed_id = ${posts.authorId})`
      : undefined,
  );
  let candidates: PostItem[];
  try {
    candidates = await selectPosts({
      viewerId,
      where: and(baseWhere, viewerId ? sql`not exists (
        select 1 from feed_feedback ff where ff.user_id = ${viewerId} and ff.post_id = ${posts.id}
      )` : undefined),
      order: [sql`${feedScore(viewerId)} desc`, desc(posts.createdAt)],
      limit: 40,
      offset: page * 10,
    });
  } catch (error) {
    if (!isMissingSocialTable(error)) throw error;
    candidates = await selectPosts({
      viewerId,
      where: baseWhere,
      order: [sql`${feedScore(viewerId)} desc`, desc(posts.createdAt)],
      limit: 40,
      offset: page * 10,
    });
  }
  const ranked = rankFeedCandidates(candidates, Date.now(), viewerContext).slice(0, 10);
  return attachRepostStats(ranked, viewerId);
}

// Eco: lê a vista materializada trending_posts, que o cron atualiza.
export async function getTrendingPosts(viewerId: string | null, limit = 5): Promise<PostItem[]> {
  const rows = (await getDb().execute(
    sql`select post_id as "postId" from trending_posts order by score desc limit ${limit}`,
  )) as unknown as { postId: string }[];
  if (rows.length === 0) return [];

  const ids = rows.map((row) => row.postId);
  const items = await selectPosts({ viewerId, where: inArray(posts.id, ids), order: [desc(posts.createdAt)], limit });
  const rank = new Map(ids.map((id, index) => [id, index]));
  const sorted = items.sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
  return attachRepostStats(sorted, viewerId);
}

export const OPPORTUNITY_KINDS = ["oportunidade", "evento", "anuncio", "parceria"] as const;

export async function getOpportunities(viewerId: string | null, kind?: string): Promise<PostItem[]> {
  const kinds = kind ? [kind] : [...OPPORTUNITY_KINDS];
  const items = await selectPosts({
    viewerId,
    where: inArray(posts.kind, kinds),
    order: [sql`${posts.eventAt} asc nulls last`, desc(posts.createdAt)],
    limit: 40,
  });
  const viewer = viewerId
    ? (await getDb().select({ genres: users.genres, openToWork: users.openToWork, location: users.location }).from(users).where(eq(users.id, viewerId)).limit(1))[0]
    : undefined;
  return [...items].sort((a, b) => {
    const score = (post: PostItem): number => {
      const hashtags = [...`${post.title ?? ""} ${post.body}`.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((match) => match[1]);
      const sameLocation = Boolean(viewer?.location && post.location && viewer.location.toLocaleLowerCase() === post.location.toLocaleLowerCase());
      return scoreAgenda(post.eventAt) + scoreOportunidade({
        createdAt: post.createdAt, creatorSkills: viewer?.genres ?? [], opportunitySkills: hashtags,
        openToWork: viewer?.openToWork ?? false,
      }) + scoreCena(sameLocation, sameLocation ? "local" : "global");
    };
    return score(b) - score(a);
  });
}

export async function getPostById(postId: string, viewerId: string | null): Promise<PostItem | null> {
  const [post] = await selectPosts({ viewerId, where: eq(posts.id, postId), order: [desc(posts.createdAt)], limit: 1 });
  if (!post) return null;
  return (await attachRepostStats([post], viewerId))[0] ?? null;
}

export type AuthorPostTab = "publicacoes" | "musicas" | "videos" | "fotos";

export async function getAuthorPosts(
  authorId: string,
  viewerId: string | null,
  page = 0,
  tab: AuthorPostTab = "publicacoes",
): Promise<PostItem[]> {
  const contentFilter = tab === "musicas"
    ? eq(posts.kind, "musica")
    : tab === "videos"
      ? eq(posts.kind, "video")
      : tab === "fotos"
        ? or(eq(posts.kind, "foto"), eq(posts.mediaKind, "imagem"))
        : undefined;
  const items = await selectPosts({
    viewerId,
    where: and(eq(posts.authorId, authorId), contentFilter),
    order: [desc(posts.createdAt)],
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });
  return attachRepostStats(items, viewerId);
}

export async function getSavedPosts(viewerId: string): Promise<PostItem[]> {
  const items = await selectPosts({
    viewerId,
    where: sql`exists (select 1 from bookmarks b where b.post_id = ${posts.id} and b.user_id = ${viewerId})`,
    order: [desc(posts.createdAt)],
    limit: 60,
  });
  return attachRepostStats(items, viewerId);
}

function likePattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

export async function searchPosts(query: string, viewerId: string | null): Promise<PostItem[]> {
  const term = query.trim().slice(0, 100);
  if (!term) return [];
  const pattern = likePattern(term);
  const hashtag = term.startsWith("#") ? term : `#${term}`;
  const hashtagPattern = likePattern(hashtag);
  const items = await selectPosts({
    viewerId,
    where: or(
      ilike(posts.body, pattern),
      ilike(posts.title, pattern),
      ilike(posts.body, hashtagPattern),
      sql`exists (
        select 1 from comments c
        where c.post_id = ${posts.id}
          and c.status = 'publicado'
          and c.body ilike ${pattern}
      )`,
    ),
    order: [desc(posts.createdAt)],
    limit: 60,
  });
  return attachRepostStats(rankSearchCandidates(items, term).slice(0, 30), viewerId);
}

export async function getTrendingHashtags(limit = 12): Promise<Array<{ tag: string; total: number; score: number }>> {
  const rows = (await getDb().execute(sql`
    with hashtag_mentions as (
      select p.created_at as mentioned_at, tags.parts[1] as raw_tag
      from posts p
      cross join lateral regexp_matches(
        coalesce(p.body, '') || ' ' || coalesce(p.title, ''),
        '#([[:alnum:]_]{2,50})',
        'g'
      ) as tags(parts)
      where p.status = 'publicado'
        and p.created_at >= now() - interval '7 days'

      union all

      select c.created_at as mentioned_at, tags.parts[1] as raw_tag
      from comments c
      inner join posts p on p.id = c.post_id
      cross join lateral regexp_matches(c.body, '#([[:alnum:]_]{2,50})', 'g') as tags(parts)
      where c.status = 'publicado'
        and p.status = 'publicado'
        and c.created_at >= now() - interval '7 days'
    )
    select lower(raw_tag) as tag, count(*)::int as total,
      extract(epoch from (now() - max(mentioned_at))) / 3600 as age_hours
    from hashtag_mentions
    group by lower(raw_tag)
    order by count(*) desc
    limit ${limit}
  `)) as unknown as Array<{ tag: string; total: number; age_hours: number }>;
  return rows
    .map((row) => ({ tag: row.tag, total: row.total, score: scoreRadar(row.total, Number(row.age_hours) || 0) }))
    .sort((a, b) => b.score - a.score);
}

export async function getComments(postId: string, viewerId: string | null): Promise<CommentItem[]> {
  const rows = await getDb()
    .select({
      id: comments.id,
      parentId: comments.parentId,
      body: comments.body,
      createdAt: comments.createdAt,
      authorId: users.id,
      authorUsername: users.username,
      authorName: users.displayName,
      authorType: users.accountType,
      authorAvatar: users.avatarUrl,
      authorVerified: users.verified,
      likes: sql<number>`(select count(*)::int from comment_likes cl where cl.comment_id = ${comments.id})`,
      viewerLiked: viewerId
        ? sql<boolean>`exists (select 1 from comment_likes cl where cl.comment_id = ${comments.id} and cl.user_id = ${viewerId})`
        : sql<boolean>`false`,
    })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.authorId))
    .where(and(
      eq(comments.postId, postId),
      eq(comments.status, "publicado"),
      sql`not exists (select 1 from staff s where s.user_id = ${users.id} and s.role <> 'proprietario')`,
      commentsNotBlockedBy(viewerId),
    ))
    .orderBy(comments.createdAt);

  return rows.map((row) => ({
    id: row.id,
    parentId: row.parentId,
    body: row.body,
    createdAt: row.createdAt,
    author: {
      id: row.authorId,
      username: row.authorUsername,
      displayName: row.authorName,
      accountType: row.authorType,
      avatarUrl: row.authorAvatar,
      verified: row.authorVerified,
    },
    likes: row.likes,
    viewerLiked: Boolean(row.viewerLiked),
  }));
}
