import { and, desc, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { artistNotifications } from "@/lib/db/schema";
import { getArtistSession } from "@/lib/security/artist-session";
import { getAdminSession } from "@/lib/security/admin-session";
import { requestOriginIsSame } from "@/lib/security/admin-session";
import { rankSinoPrata } from "@/lib/recommendations/social-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const [artist, admin] = await Promise.all([getArtistSession(), getAdminSession()]);
  const recipientId = admin?.id ?? artist?.applicationId;
  if (!recipientId) return NextResponse.json({ error: "Inicia sessão para consultar as notificações." }, { status: 401 });
  const items = await db.select({
    id: artistNotifications.id,
    kind: artistNotifications.kind,
    title: artistNotifications.title,
    body: artistNotifications.body,
    href: artistNotifications.href,
    createdAt: artistNotifications.createdAt,
    readAt: artistNotifications.readAt,
  }).from(artistNotifications)
    .where(eq(artistNotifications.recipientId, recipientId))
    .orderBy(desc(artistNotifications.createdAt)).limit(60);
  const unread = items.filter((item) => !item.readAt).length;
  return NextResponse.json({ items: rankSinoPrata(items), unread });
}

export async function PATCH(request: Request) {
  if (!requestOriginIsSame(request)) return NextResponse.json({ error: "Origem do pedido não permitida." }, { status: 403 });
  const [artist, admin] = await Promise.all([getArtistSession(), getAdminSession()]);
  const recipientId = admin?.id ?? artist?.applicationId;
  if (!recipientId) return NextResponse.json({ error: "Inicia sessão para gerir as notificações." }, { status: 401 });
  let input: unknown;
  try { input = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  const body = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const now = new Date();
  if (body.all === true) {
    await db.update(artistNotifications).set({ readAt: now })
      .where(and(eq(artistNotifications.recipientId, recipientId), isNull(artistNotifications.readAt)));
    return NextResponse.json({ ok: true });
  }
  const id = typeof body.id === "string" ? body.id.slice(0, 80) : "";
  if (!id) return NextResponse.json({ error: "Notificação inválida." }, { status: 400 });
  await db.update(artistNotifications).set({ readAt: now })
    .where(and(eq(artistNotifications.id, id), eq(artistNotifications.recipientId, recipientId)));
  return NextResponse.json({ ok: true });
}
