import "server-only";
import { and, eq, gt, isNull, ne } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { getDb } from "@/db/client";
import { sessions, users } from "@/db/schema";
import { SESSION_DAYS } from "@/lib/constants";
import { env } from "@/lib/env";
import { hashIp, hashToken, randomToken } from "@/lib/security/crypto";

export const SESSION_COOKIE = "cl_sessao";

export async function clientIp(): Promise<string | null> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip");
}

export async function clientUserAgent(): Promise<string | null> {
  return (await headers()).get("user-agent")?.slice(0, 300) ?? null;
}

export async function createSession(userId: string): Promise<void> {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const ip = await clientIp();
  await getDb().insert(sessions).values({
    userId,
    tokenHash: hashToken(token),
    userAgent: await clientUserAgent(),
    ipHash: hashIp(ip),
    expiresAt,
  });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
    path: "/",
    expires: expiresAt,
  });
}

export type CurrentUser = {
  id: string;
  username: string;
  displayName: string;
  accountType: string;
  avatarUrl: string | null;
  verified: boolean;
  sessionId: string;
};

// Lê a sessão do cookie. Usa cache do React para não repetir a consulta no mesmo pedido.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const now = new Date();
  const [row] = await getDb()
    .select({
      sessionId: sessions.id,
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      accountType: users.accountType,
      avatarUrl: users.avatarUrl,
      verified: users.verified,
      status: users.status,
      suspendedUntil: users.suspendedUntil,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(
        eq(sessions.tokenHash, hashToken(token)),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, now),
      ),
    )
    .limit(1);

  if (!row || row.status !== "ativo") return null;
  if (row.suspendedUntil && row.suspendedUntil > now) return null;

  return {
    id: row.id,
    username: row.username,
    displayName: row.displayName,
    accountType: row.accountType,
    avatarUrl: row.avatarUrl,
    verified: row.verified,
    sessionId: row.sessionId,
  };
});

export async function revokeSession(sessionId: string, userId: string): Promise<void> {
  await getDb()
    .update(sessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId)));
}

export async function revokeOtherSessions(userId: string, keepSessionId: string): Promise<void> {
  await getDb()
    .update(sessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt), ne(sessions.id, keepSessionId)));
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
