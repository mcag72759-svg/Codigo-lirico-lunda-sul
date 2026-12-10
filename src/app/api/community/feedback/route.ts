import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { communityFeedFeedback } from "@/lib/db/schema";
import { canReadCommunityPost } from "@/lib/community/access";
import { getArtistSession } from "@/lib/security/artist-session";
import { getAdminSession, requestOriginIsSame } from "@/lib/security/admin-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getActorId() {
  const [artist, admin] = await Promise.all([getArtistSession(), getAdminSession()]);
  return admin?.id ?? artist?.applicationId ?? null;
}

export async function POST(request: Request) {
  if (!requestOriginIsSame(request)) {
    return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  }

  const actorId = await getActorId();
  if (!actorId) {
    return NextResponse.json({ error: "Entra na tua conta para guardar esta preferência." }, { status: 401 });
  }

  let input: unknown;
  try { input = await request.json(); } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const body = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const postId = typeof body.postId === "string" ? body.postId.trim().slice(0, 80) : "";
  if (!postId) return NextResponse.json({ error: "Publicação inválida." }, { status: 400 });

  const post = await canReadCommunityPost(postId, actorId);
  if (!post || post.authorId === actorId) {
    return NextResponse.json({ error: "Esta publicação não pode ser ocultada." }, { status: 404 });
  }

  await db.insert(communityFeedFeedback).values({
    actorId,
    postId,
    feedback: "hide",
    createdAt: new Date(),
  }).onConflictDoUpdate({
    target: [communityFeedFeedback.actorId, communityFeedFeedback.postId],
    set: { feedback: "hide", createdAt: new Date() },
  });

  return NextResponse.json({ ok: true, hidden: true });
}

export async function DELETE(request: Request) {
  if (!requestOriginIsSame(request)) {
    return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  }
  const actorId = await getActorId();
  if (!actorId) return NextResponse.json({ error: "Entra na tua conta para gerir preferências." }, { status: 401 });

  let input: unknown;
  try { input = await request.json(); } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const body = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const postId = typeof body.postId === "string" ? body.postId.trim().slice(0, 80) : "";
  if (!postId) return NextResponse.json({ error: "Publicação inválida." }, { status: 400 });

  await db.delete(communityFeedFeedback).where(and(
    eq(communityFeedFeedback.actorId, actorId),
    eq(communityFeedFeedback.postId, postId),
  ));
  return NextResponse.json({ ok: true, hidden: false });
}
