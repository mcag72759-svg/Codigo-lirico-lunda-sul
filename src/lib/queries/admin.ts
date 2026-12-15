import "server-only";
import { alias } from "drizzle-orm/pg-core";
import { and, desc, eq, gte, ilike, inArray, or, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { auditLog, posts, reports, staff, users } from "@/db/schema";
import { scoreColmeia } from "@/lib/algorithms/engine";

export async function getAdminOverview() {
  const [row] = await getDb()
    .select({
      utilizadores: sql<number>`(select count(*)::int from users u where u.status = 'ativo' and not exists (select 1 from staff s where s.user_id = u.id))`,
      suspensos: sql<number>`(select count(*)::int from users u where u.status = 'suspenso' and not exists (select 1 from staff s where s.user_id = u.id))`,
      publicacoes: sql<number>`(select count(*)::int from posts where status = 'publicado')`,
      ocultas: sql<number>`(select count(*)::int from posts where status = 'oculto')`,
      denunciasAbertas: sql<number>`(select count(*)::int from reports where status in ('aberta', 'em_analise'))`,
      equipa: sql<number>`(select count(*)::int from staff)`,
    })
    .from(users)
    .limit(1);
  return row ?? { utilizadores: 0, suspensos: 0, publicacoes: 0, ocultas: 0, denunciasAbertas: 0, equipa: 0 };
}

export async function getReports(statuses: string[]) {
  const reporter = alias(users, "reporter");
  const reported = alias(users, "reported");
  return getDb()
    .select({
      id: reports.id,
      reason: reports.reason,
      details: reports.details,
      status: reports.status,
      createdAt: reports.createdAt,
      postId: reports.postId,
      commentId: reports.commentId,
      reportedUserId: reports.reportedUserId,
      reporterName: reporter.displayName,
      reportedName: reported.displayName,
      postTitle: posts.title,
      postBody: posts.body,
      postStatus: posts.status,
    })
    .from(reports)
    .innerJoin(reporter, eq(reporter.id, reports.reporterId))
    .leftJoin(reported, eq(reported.id, reports.reportedUserId))
    .leftJoin(posts, eq(posts.id, reports.postId))
    .where(inArray(reports.status, statuses))
    .orderBy(desc(reports.createdAt))
    .limit(100);
}

function reportCountFor() {
  return sql<number>`(select count(*)::int from reports r where r.post_id = ${posts.id})`;
}

// Vigilância: as publicações não são aprovadas antes, por isso a equipa vê as mais recentes e as denunciadas.
export async function getWatchList() {
  const rows = await getDb()
    .select({
      id: posts.id,
      kind: posts.kind,
      title: posts.title,
      body: posts.body,
      status: posts.status,
      createdAt: posts.createdAt,
      authorId: users.id,
      authorUsername: users.username,
      authorName: users.displayName,
      denuncias: reportCountFor(),
      duplicateCount: sql<number>`(select count(*)::int from posts duplicate where duplicate.id <> ${posts.id} and duplicate.status = 'publicado' and length(btrim(${posts.body})) >= 80 and lower(btrim(duplicate.body)) = lower(btrim(${posts.body})))`,
    })
    .from(posts)
    .innerJoin(users, eq(users.id, posts.authorId))
    .where(gte(posts.createdAt, sql`now() - interval '3 days'`))
    .orderBy(sql`${reportCountFor()} desc`, desc(posts.createdAt))
    .limit(60);
  return rows.map(({ duplicateCount, ...post }) => ({ ...post, sinalColmeia: scoreColmeia(duplicateCount > 0 ? 1 : 0) }));
}

export async function searchUsersAdmin(q: string) {
  const term = q.trim();
  const pattern = `%${term.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
  return getDb()
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      accountType: users.accountType,
      status: users.status,
      suspendedUntil: users.suspendedUntil,
      verified: users.verified,
      createdAt: users.createdAt,
      contactKind: sql<string>`case when ${users.phone} is not null then 'telemóvel' else 'e-mail' end`,
    })
    .from(users)
    .where(and(
      sql`not exists (select 1 from staff s where s.user_id = ${users.id})`,
      term ? or(ilike(users.username, pattern), ilike(users.displayName, pattern)) : undefined,
    ))
    .orderBy(desc(users.createdAt))
    .limit(100);
}

export async function getStaffList() {
  const grantedBy = alias(users, "granted_by");
  return getDb()
    .select({
      userId: staff.userId,
      role: staff.role,
      permissions: staff.permissions,
      createdAt: staff.createdAt,
      username: users.username,
      displayName: users.displayName,
      grantedByName: grantedBy.displayName,
    })
    .from(staff)
    .innerJoin(users, eq(users.id, staff.userId))
    .leftJoin(grantedBy, eq(grantedBy.id, staff.grantedBy))
    .orderBy(staff.createdAt);
}

export async function getAuditList(limit = 100) {
  const actor = alias(users, "actor");
  return getDb()
    .select({
      id: auditLog.id,
      action: auditLog.action,
      targetType: auditLog.targetType,
      targetId: auditLog.targetId,
      details: auditLog.details,
      createdAt: auditLog.createdAt,
      actorName: actor.displayName,
    })
    .from(auditLog)
    .leftJoin(actor, eq(actor.id, auditLog.actorId))
    .orderBy(desc(auditLog.createdAt))
    .limit(limit);
}
