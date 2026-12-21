import "server-only";
import { and, eq, ilike, inArray, ne, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db/client";
import { blocks, posts, users } from "@/db/schema";
import { ACCOUNT_TYPES } from "@/lib/constants";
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

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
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
}): Promise<PersonItem[]> {
  const rows = await getDb()
    .select(personColumns(options.viewerId))
    .from(users)
    .where(
      and(
        eq(users.status, "ativo"),
        sql`not exists (select 1 from staff s where s.user_id = ${users.id} and s.role <> 'proprietario')`,
        options.viewerId ? ne(users.id, options.viewerId) : undefined,
        notBlockedUser(options.viewerId),
        options.where,
      ),
    )
    .orderBy(...options.order)
    .limit(options.limit);

  return rows.map((row) => ({
    ...row,
    // Publica o identificador curto do proprietário; a rota antiga continua a redireccionar.
    username: row.username.toLowerCase() === LEGACY_OWNER_PROFILE.legacy
      ? LEGACY_OWNER_PROFILE.canonical
      : row.username,
    viewerFollows: Boolean(row.viewerFollows),
  }));
}

export async function getPeople(options: {
  viewerId: string | null;
  q?: string;
  accountType?: string;
  location?: string;
  genre?: string;
  excludeVisitors?: boolean;
}): Promise<PersonItem[]> {
  const filters: (SQL | undefined)[] = [];
  const term = options.q?.trim();
  if (term) {
    const pattern = `%${escapeLike(term)}%`;
    filters.push(
      or(ilike(users.username, pattern), ilike(users.displayName, pattern), ilike(users.artisticName, pattern)),
    );
  }
  if (options.accountType && (ACCOUNT_TYPES as readonly string[]).includes(options.accountType)) {
    filters.push(eq(users.accountType, options.accountType));
  }
  if (options.location?.trim()) {
    filters.push(ilike(users.location, `%${escapeLike(options.location.trim().slice(0, 80))}%`));
  }
  if (options.genre?.trim()) {
    const genre = options.genre.trim().slice(0, 50);
    filters.push(sql`exists (
      select 1 from unnest(${users.genres}) as genre_item(value)
      where lower(genre_item.value) = lower(${genre})
    )`);
  }
  if (options.excludeVisitors) {
    filters.push(ne(users.accountType, "visitante"));
  }

  return loadPeople({
    viewerId: options.viewerId,
    where: and(...filters),
    order: [sql`${followersCount()} desc`, sql`${users.displayName} asc`],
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

const LEGACY_OWNER_PROFILE = {
  canonical: "mcageigi",
  legacy: "mc_ag_eigi_e6921e9131124625",
} as const;

export async function getProfile(username: string, viewerId: string | null) {
  const db = getDb();
  const normalizedUsername = username.toLowerCase();
  const isLegacyOwnerAlias =
    normalizedUsername === LEGACY_OWNER_PROFILE.canonical
    || normalizedUsername === LEGACY_OWNER_PROFILE.legacy;

  const visibility = viewerId
    ? or(
        eq(users.id, viewerId),
        sql`not exists (select 1 from staff s where s.user_id = ${users.id} and s.role <> 'proprietario')`,
      )
    : sql`not exists (select 1 from staff s where s.user_id = ${users.id} and s.role <> 'proprietario')`;

  const columns = {
    ...personColumns(viewerId),
    status: users.status,
    websiteUrl: users.websiteUrl,
    coverUrl: users.coverUrl,
    createdAt: users.createdAt,
    following: sql<number>`(select count(*)::int from follows f where f.follower_id = ${users.id})`,
    postsCount: sql<number>`(select count(*)::int from posts p where p.author_id = ${users.id} and p.status = 'publicado')`,
    reactionsReceived: sql<number>`(select count(*)::int from post_reactions pr join posts p on p.id = pr.post_id where p.author_id = ${users.id})`,
  };

  const findByUsername = async (candidate: string) => {
    const [found] = await db
      .select(columns)
      .from(users)
      .where(and(sql`lower(${users.username}) = ${candidate}`, visibility))
      .limit(1);
    return found ?? null;
  };

  let row = await findByUsername(normalizedUsername);
  if (!row && isLegacyOwnerAlias) {
    const alternate = normalizedUsername === LEGACY_OWNER_PROFILE.canonical
      ? LEGACY_OWNER_PROFILE.legacy
      : LEGACY_OWNER_PROFILE.canonical;
    row = await findByUsername(alternate);
  }

  if (!row || row.status === "removido") return null;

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
    // A rota antiga e a nova URL curta apontam para a mesma conta de MC AG EIGI.
    username: isLegacyOwnerAlias ? LEGACY_OWNER_PROFILE.canonical : row.username,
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
