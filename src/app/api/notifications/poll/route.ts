import { and, asc, gt, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { notifications } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const url = new URL(request.url);
  const raw = url.searchParams.get("after");
  const parsed = raw ? new Date(raw) : new Date(Date.now() - 30_000);
  const after = Number.isNaN(parsed.getTime())
    ? new Date(Date.now() - 30_000)
    : new Date(Math.min(Date.now(), parsed.getTime()));

  const items = await getDb().select({
    id: notifications.id,
    body: notifications.body,
    href: notifications.href,
    createdAt: notifications.createdAt,
  })
    .from(notifications)
    .where(and(eq(notifications.recipientId, user.id), gt(notifications.createdAt, after)))
    .orderBy(asc(notifications.createdAt))
    .limit(30);

  return NextResponse.json({
    items,
    checkedAt: new Date().toISOString(),
  }, {
    headers: { "Cache-Control": "no-store, private" },
  });
}
