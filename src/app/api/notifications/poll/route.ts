import { and, asc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { notificationCursorCondition } from "@/lib/notifications/cursor";
import { notifications } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 30;
const DEFAULT_LOOKBACK_MS = 30_000;
const MAX_CURSOR_LENGTH = 80;

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const url = new URL(request.url);
  const rawAfter = url.searchParams.get("after");
  const candidate = rawAfter && rawAfter.length <= MAX_CURSOR_LENGTH ? rawAfter : null;
  const parsed = candidate ? new Date(candidate) : new Date(Number.NaN);
  const fallback = new Date(Date.now() - DEFAULT_LOOKBACK_MS);
  const after = Number.isNaN(parsed.getTime())
    ? fallback.toISOString()
    : parsed.getTime() > Date.now()
      ? new Date().toISOString()
      : candidate!;

  const items = await getDb().select({
    id: notifications.id,
    body: notifications.body,
    href: notifications.href,
    // Keep PostgreSQL's full timestamp precision for stable keyset pagination.
    createdAt: sql<string>`${notifications.createdAt}::text`,
  })
    .from(notifications)
    .where(and(
      eq(notifications.recipientId, user.id),
      notificationCursorCondition(after, url.searchParams.get("afterId")),
    ))
    .orderBy(asc(notifications.createdAt), asc(notifications.id))
    .limit(PAGE_SIZE);

  return NextResponse.json({
    items,
    hasMore: items.length === PAGE_SIZE,
  }, {
    headers: { "Cache-Control": "no-store, private" },
  });
}
