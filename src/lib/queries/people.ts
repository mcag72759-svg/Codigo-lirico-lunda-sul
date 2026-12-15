import "server-only";
import { and, eq, inArray, ne, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db/client";
import { blocks, posts, users } from "@/db/schema";
import { ACCOUNT_TYPES } from "@/lib/constants";
import { normalizeSearchText } from "@/lib/normalize-search";
import { boostNovosTalentos, scoreAlcance, scorePonte, scoreReputacao, scoreTrilho, scoreVitrine } from "@/lib/algorithms/engine";

export type PersonItem = {
  id: string;
  username: string;
  displayName: string;
  artisticName: string | null;
  accountType: string;
  avatarUrl: string | null;
  verified: boolean;
  bio: string | null;
  location: string | null;
  genres: string[];
  openToWork: boolean;
  followers: number;
  viewerFollows: boolean;
  accountAgeDays: number;
};

function followersCount() {
  return sql<number>`(select count(*)::int from follows f where f.followed_id = ${users.id})`;
}

function personColumns(viewerId: string | null) {
  return {
    id: users.id,
    username: users.username,
    displayName: users.displayName,
    artisticName: users.artisticName,
    accountType: users.accountType,
    avatarUrl: users.avatarUrl,
    verified: users.verified,
    bio: users.bio,
    location: users.location,
    genres: users.genres,
    openToWork: users.openToWork,
    accountAgeDays: sql<number>`greatest(0, extract(epoch from (now() - ${users.createdAt})) / 86400)::int`,
    followers: followersCount(),
    viewerFollows: viewerId
      ? sql<boolean>`exists (select 1 from follows f where f.follower_id = ${viewerId} and f.followed_id = ${users.id})`
      : sql<boolean>`false`,
  };
}

// Quem tem bloqueio mútuo com o visualizador fica fora das listas de pessoas.
function notBlockedUser(viewerId: string | null): SQL | undefined {
  if (!viewerId) return undefined;
  return sql`not exists (
    select 1 from blocks b
    where (b.blocker_id = ${viewerId} and b.blocked_id = ${users.id})
       or (b.blocker_id = ${users.id} and b.blocked_id = ${viewerId})
  )`;
}

async function loadPeople(options: {
  viewerId: string | null;
  where?: SQL;
  order: SQL[];
  limit: number;
  excludeViewer?: boolean;
}): Promise<PersonItem[]> {
  const rows = await getDb()
    .select(personColumns(options.viewerId))
    .from(users)
    .where(
      and(
        eq(users.status, "ativo"),
        sql`not exists (select 1 from staff s where s.user_id = ${users.id})`,
        options.excludeViewer !== false && options.viewerId ? ne(users.id, options.viewerId) : undefined,
        notBlockedUser(options.viewerId),
        options.where,
      ),
    )
    .orderBy(...options.order)
    .limit(options.limit);

  return rows.map((row) => ({ ...row, viewerFollows: Boolean(row.viewerFollows) }));
}

export async function getPeople(options: {
  viewerId: string | null;
  q?: string;
  accountType?: string;
}): Promise<PersonItem[]> {
  const filters: (SQL | undefined)[] = [];
  const term = normalizeSearchText(options.q ?? "");

  if (term) {
    const escapedTerm = term.replace(/[\\%_]/g, "\\$&");
    const pattern = "%" + escapedTerm + "%";
    const searchFields = [
      sql`public.clls_search_normalize(${users.username})`,
      sql`public.clls_search_normalize(${users.displayName})`,
      sql`public.clls_search_normalize(${users.artisticName})`,
    ];

    const matches: SQL[] = [];
    for (const field of searchFields) {
      matches.push(sql`${field} like ${pattern}`);
      if (term.length >= 3) matches.push(sql`${field} % ${term}`);
    }
    filters.push(or(...matches));
  }

  if (options.accountType && (ACCOUNT_TYPES as readonly string[]).includes(options.accountType)) {
    filters.push(eq(users.accountType, options.accountType));
  }

  const exactOrder = term
    ? sql`case
        when public.clls_search_normalize(${users.username}) = ${term} then 0
        when public.clls_search_normalize(${users.displayName}) = ${term} then 1
        when public.clls_search_normalize(${users.artisticName}) = ${term} then 2
        else 3
      end`
    : sql`${followersCount()} desc`;

  const similarityOrder = term
    ? sql`greatest(
        similarity(public.clls_search_normalize(${users.username}), ${term}),
        similarity(public.clls_search_normalize(${users.displayName}), ${term}),
        similarity(public.clls_search_normalize(${users.artisticName}), ${term})
      ) desc`
    : sql`${users.displayName} asc`;

  return loadPeople({
    viewerId: options.viewerId,
    excludeViewer: false,
    where: and(...filters),
    order: [exactOrder, similarityOrder, sql`${followersCount()} desc`, sql`${users.displayName} asc`],
    limit: 60,
  });
}

// Trilho + Ponte: amigos de amigos e pontuação de perfil/confiança, sem bloqueados.
export async function getSuggestions(viewerId: string, limit = 6): Promise<PersonItem[]> {
  const rows = (await getDb().execute(
    sql`select user_id as "userId", mutuos from trilho_sugestoes(${viewerId}, ${limit * 3})`,
  )) as unknown as { userId: string; mutuos: number }[];

  const candidates = rows.length > 0
    ? await loadPeople({ viewerId, where: inArray(users.id, rows.map((row) => row.userId)), order: [sql`${followersCount()} desc`], limit: limit * 3 })
    : await loadPeople({ viewerId, where: sql`${users.verified} = true`, order: [sql`${followersCount()} desc`], limit: limit * 3 });
  const mutual = new Map(rows.map((row) => [row.userId, Number(row.mutuos)]));
  const viewer = (await getDb().select({ location: users.location }).from(users).where(eq(users.id, viewerId)).limit(1))[0];

  return candidates.map((person) => {
    const completeness = (person.bio ? 25 : 0) + (person.location ? 10 : 0)
      + (person.genres.length ? 20 : 0) + (person.avatarUrl ? 15 : 0) + (person.artisticName ? 15 : 0);
    const sameLocation = Boolean(viewer?.location && person.location && viewer.location.toLocaleLowerCase() === person.location.toLocaleLowerCase());
    const score = scoreTrilho(mutual.get(person.id) ?? 0)
      + scorePonte(mutual.get(person.id) ?? 0, sameLocation)
      + scoreVitrine(completeness, person.verified)
      + scoreReputacao(person.verified, 0)
      + boostNovosTalentos(person.accountAgeDays, person.followers)
      + scoreAlcance(sameLocation, "regional");
    return { person, score };
  }).sort((a, b) => b.score - a.score).slice(0, limit).map(({ person }) => person);
}

export async function isBlockedBetween(a: string, b: string): Promise<boolean> {
  const [hit] = await getDb()
    .select({ found: sql<number>`1` })
    .from(blocks)
    .where(
      or(
        and(eq(blocks.blockerId, a), eq(blocks.blockedId, b)),
        and(eq(blocks.blockerId, b), eq(blocks.blockedId, a)),
      ),
    )
    .limit(1);
  return Boolean(hit);
}

export async function getProfile(username: string, viewerId: string | null) {
  const db = getDb();
  const [row] = await db
    .select({
      ...personColumns(viewerId),
      status: users.status,
      suspendedUntil: users.suspendedUntil,
      websiteUrl: users.websiteUrl,
      coverUrl: users.coverUrl,
      createdAt: users.createdAt,
      following: sql<number>`(select count(*)::int from follows f where f.follower_id = ${users.id})`,
      postsCount: sql<number>`(select count(*)::int from posts p where p.author_id = ${users.id} and p.status = 'publicado')`,
      reactionsReceived: sql<number>`(select count(*)::int from post_reactions pr join posts p on p.id = pr.post_id where p.author_id = ${users.id})`,
    })
    .from(users)
    .where(and(
      sql`lower(${users.username}) = ${username.toLowerCase()}`,
      viewerId
        ? or(
            eq(users.id, viewerId),
            sql`not exists (select 1 from staff s where s.user_id = ${users.id})`,
          )
        : sql`not exists (select 1 from staff s where s.user_id = ${users.id})`,
    ))
    .limit(1);

  if (!row || row.status !== "ativo" || (row.suspendedUntil && row.suspendedUntil > new Date())) return null;

  const isSelf = viewerId === row.id;
  if (viewerId && !isSelf && (await isBlockedBetween(viewerId, row.id))) return null;

  let viewerBlocks = false;
  if (viewerId && !isSelf) {
    const [mine] = await db
      .select({ found: sql<number>`1` })
      .from(blocks)
      .where(and(eq(blocks.blockerId, viewerId), eq(blocks.blockedId, row.id)))
      .limit(1);
    viewerBlocks = Boolean(mine);
  }

  return {
    ...row,
    viewerFollows: Boolean(row.viewerFollows),
    isSelf,
    viewerBlocks,
  };
}

// Painel do criador: totais dos últimos 30 dias para a pessoa autora.
export async function getCreatorStats(userId: string) {
  const [row] = await getDb()
    .select({
      publicadas: sql<number>`(select count(*)::int from posts p where p.author_id = ${userId} and p.status = 'publicado')`,
      seguidores: sql<number>`(select count(*)::int from follows f where f.followed_id = ${userId})`,
      reacoes30: sql<number>`(select count(*)::int from post_reactions pr join posts p on p.id = pr.post_id where p.author_id = ${userId} and pr.created_at > now() - interval '30 days')`,
      comentarios30: sql<number>`(select count(*)::int from comments c join posts p on p.id = c.post_id where p.author_id = ${userId} and c.status = 'publicado' and c.created_at > now() - interval '30 days')`,
      visualizacoes30: sql<number>`(select count(*)::int from post_views v join posts p on p.id = v.post_id where p.author_id = ${userId} and v.day > current_date - 30)`,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return row ?? { publicadas: 0, seguidores: 0, reacoes30: 0, comentarios30: 0, visualizacoes30: 0 };
}

export async function countPostsBy(userId: string): Promise<number> {
  const [row] = await getDb()
    .select({ total: sql<number>`count(*)::int` })
    .from(posts)
    .where(eq(posts.authorId, userId));
  return row?.total ?? 0;
}
