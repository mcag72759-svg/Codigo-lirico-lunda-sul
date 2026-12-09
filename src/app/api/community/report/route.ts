import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { artistApplications, communityComments, communityPosts, communityReports } from "@/lib/db/schema";
import { getArtistSession } from "@/lib/security/artist-session";
import { requestOriginIsSame } from "@/lib/security/admin-session";
import { and, eq } from "drizzle-orm";
import { canReadCommunityPost } from "@/lib/community/access";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!requestOriginIsSame(request)) return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  const artist = await getArtistSession();
  if (!artist) return NextResponse.json({ error: "Inicia sessão para enviar uma denúncia." }, { status: 401 });
  let input: unknown;
  try { input = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  const body = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const type = body.targetType === "artist" ? "artist" : body.targetType === "comment" ? "comment" : "post";
  const id = typeof body.targetId === "string" ? body.targetId.trim().slice(0, 80) : "";
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 500) : "";
  if (!id || reason.length < 5) return NextResponse.json({ error: "Indica o conteúdo e o motivo da denúncia." }, { status: 400 });
  let targetExists = false;
  if (type === "artist") {
    const [target] = await db.select({ id: artistApplications.id }).from(artistApplications)
      .where(eq(artistApplications.id, id)).limit(1);
    targetExists = Boolean(target && target.id !== artist.applicationId);
  } else if (type === "post") {
    const [target] = await db.select({ id: communityPosts.id }).from(communityPosts)
      .where(eq(communityPosts.id, id)).limit(1);
    targetExists = Boolean(target);
  } else {
    const [target] = await db.select({
      id: communityComments.id, postId: communityComments.postId, authorId: communityComments.authorId,
    }).from(communityComments).where(eq(communityComments.id, id)).limit(1);
    const readablePost = target ? await canReadCommunityPost(target.postId, artist.applicationId) : null;
    targetExists = Boolean(target && target.authorId !== artist.applicationId && readablePost);
  }
  if (!targetExists || (type === "artist" && id === artist.applicationId)) {
    return NextResponse.json({ error: "O alvo da denúncia não é válido." }, { status: 404 });
  }
  await db.insert(communityReports).values({
    reporterId: artist.applicationId, targetType: type, targetId: id,
    reason, status: "pending", createdAt: new Date(),
  });
  return NextResponse.json({ ok: true }, { status: 201 });
}
