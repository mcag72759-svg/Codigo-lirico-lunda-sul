import "server-only";
import { and, count, eq, gte } from "drizzle-orm";
import { getDb } from "@/db/client";
import { authAttempts } from "@/db/schema";
import { LOGIN_MAX_FAILURES, LOGIN_WINDOW_MINUTES } from "@/lib/constants";
import { scoreSentinela } from "@/lib/algorithms/engine";

// Bloqueia por conta (8 falhas) e por IP (4 vezes mais, porque um IP partilhado pode ter várias contas).
export async function isLoginBlocked(identifierHash: string, ipHash: string): Promise<boolean> {
  const since = new Date(Date.now() - LOGIN_WINDOW_MINUTES * 60 * 1000);
  const db = getDb();

  const [byIdentifier] = await db
    .select({ total: count() })
    .from(authAttempts)
    .where(
      and(
        eq(authAttempts.identifierHash, identifierHash),
        eq(authAttempts.success, false),
        gte(authAttempts.createdAt, since),
      ),
    );
  const identifierFailures = Number(byIdentifier?.total ?? 0);
  if (identifierFailures >= LOGIN_MAX_FAILURES) return true;

  const [byIp] = await db
    .select({ total: count() })
    .from(authAttempts)
    .where(and(eq(authAttempts.ipHash, ipHash), eq(authAttempts.success, false), gte(authAttempts.createdAt, since)));
  const [burst] = await db
    .select({ total: count() })
    .from(authAttempts)
    .where(and(eq(authAttempts.ipHash, ipHash), gte(authAttempts.createdAt, new Date(Date.now() - 60_000))));
  const ipFailures = Number(byIp?.total ?? 0);
  const burstActions = Number(burst?.total ?? 0);
  return ipFailures >= LOGIN_MAX_FAILURES * 4 || scoreSentinela(identifierFailures, burstActions) >= 40;
}

export async function recordLoginAttempt(identifierHash: string, ipHash: string, success: boolean): Promise<void> {
  await getDb().insert(authAttempts).values({ identifierHash, ipHash, success });
}


// Rate limiting reutilizado por operações de escrita, com limites por conta e por IP.
export async function isWriteRateLimited(
  identifierHash: string,
  ipHash: string,
  windowMs: number,
  maxByIdentifier: number,
  maxByIp: number,
): Promise<boolean> {
  const since = new Date(Date.now() - windowMs);
  const db = getDb();
  const [byIdentifier, byIp] = await Promise.all([
    db.select({ total: count() }).from(authAttempts)
      .where(and(eq(authAttempts.identifierHash, identifierHash), gte(authAttempts.createdAt, since))),
    db.select({ total: count() }).from(authAttempts)
      .where(and(eq(authAttempts.ipHash, ipHash), gte(authAttempts.createdAt, since))),
  ]);
  return Number(byIdentifier[0]?.total ?? 0) >= maxByIdentifier
    || Number(byIp[0]?.total ?? 0) >= maxByIp;
}

export async function recordWriteAttempt(identifierHash: string, ipHash: string): Promise<void> {
  await getDb().insert(authAttempts).values({ identifierHash, ipHash, success: true });
}
