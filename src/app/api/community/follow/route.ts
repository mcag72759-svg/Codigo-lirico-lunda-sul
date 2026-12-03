import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { artistApplications, communityFollows, platformAdmins } from "@/lib/db/schema";
import { getArtistSession } from "@/lib/security/artist-session";
import { getAdminSession, requestOriginIsSame } from "@/lib/security/admin-session";
import { hasCommunityBlock } from "@/lib/community/access";
import { notifyArtist } from "@/lib/notifications";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!requestOriginIsSame(request)) return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  const [artist, admin] = await Promise.all([getArtistSession(), getAdminSession()]);
  const actorId = artist?.applicationId ?? admin?.id;
  if (!actorId) return NextResponse.json({ error: "Entra na tua conta para seguir perfis." }, { status: 401 });
  let input: unknown;
  try { input = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  const body = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const targetId = typeof body.artistId === "string" ? body.artistId.trim().slice(0, 80) : "";
  if (!targetId || targetId === actorId) return NextResponse.json({ error: "Perfil inválido." }, { status: 400 });
  const [artistTarget, adminTarget] = await Promise.all([
    db.select({ id: artistApplications.id }).from(artistApplications)
      .where(and(eq(artistApplications.id, targetId), eq(artistApplications.status, "approved"))).limit(1),
    db.select({ id: platformAdmins.id }).from(platformAdmins)
      .where(and(eq(platformAdmins.id, targetId), eq(platformAdmins.active, true))).limit(1),
  ]);
  if (!artistTarget[0] && !adminTarget[0]) return NextResponse.json({ error: "Este perfil não está disponível." }, { status: 404 });
  if (await hasCommunityBlock(actorId, targetId)) return NextResponse.json({ error: "Este perfil não está disponível." }, { status: 404 });

  const [existing] = await db.select({ id: communityFollows.id }).from(communityFollows)
    .where(and(eq(communityFollows.followerId, actorId), eq(communityFollows.followedId, targetId)))
    .limit(1);
  if (existing) {
    await db.delete(communityFollows).where(eq(communityFollows.id, existing.id));
    return NextResponse.json({ ok: true, following: false });
  }
  await db.insert(communityFollows).values({
    followerId: actorId, followedId: targetId, createdAt: new Date(),
  });
  if (artistTarget[0]) {
    const [actorProfile] = await db.select({ stageName: artistApplications.stageName })
      .from(artistApplications).where(eq(artistApplications.id, actorId)).limit(1);
    await notifyArtist(targetId, {
      contentId: "follow:" + randomUUID(),
      type: "Novo seguidor",
      title: actorProfile?.stageName || "Um artista começou a seguir o teu perfil",
      href: "/comunidade",
    });
  }
  return NextResponse.json({ ok: true, following: true });
}
