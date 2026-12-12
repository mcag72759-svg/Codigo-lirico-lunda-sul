import { randomUUID } from "node:crypto";
import { desc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { artistApplications, communityComments, platformAdmins } from "@/lib/db/schema";
import { getArtistSession } from "@/lib/security/artist-session";
import { getAdminSession, requestOriginIsSame } from "@/lib/security/admin-session";
import { canReadCommunityPost, hasCommunityBlock } from "@/lib/community/access";
import { notifyArtist } from "@/lib/notifications";
import { rankVozPrata } from "@/lib/recommendations/social-engine";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const postId = new URL(request.url).searchParams.get("postId")?.slice(0, 80) ?? "";
  if (!postId) return NextResponse.json({ error: "Publicação inválida." }, { status: 400 });
  const [artist, admin] = await Promise.all([getArtistSession(), getAdminSession()]);
  const actorId = artist?.applicationId ?? admin?.id;
  const post = await canReadCommunityPost(postId, actorId);
  if (!post) return NextResponse.json({ error: "Esta publicação não está disponível." }, { status: 404 });
  const comments = await db.select({
    id: communityComments.id,
    body: communityComments.body,
    createdAt: communityComments.createdAt,
    authorId: communityComments.authorId,
    author: sql<string>`COALESCE(${artistApplications.stageName}, ${platformAdmins.displayName}, 'Conta removida')`,
    photoUrl: artistApplications.photoUrl,
  }).from(communityComments)
    .leftJoin(artistApplications, eq(communityComments.authorId, artistApplications.id))
    .leftJoin(platformAdmins, eq(communityComments.authorId, platformAdmins.id))
    .where(eq(communityComments.postId, postId))
    .orderBy(desc(communityComments.createdAt)).limit(50);
  // O schema actual ainda não tem votos de comentários; por isso Voz usa recência sem inventar pontuações.
  return NextResponse.json({ comments: rankVozPrata(comments) });
}

export async function POST(request: Request) {
  if (!requestOriginIsSame(request)) return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  const [artist, admin] = await Promise.all([getArtistSession(), getAdminSession()]);
  const actorId = artist?.applicationId ?? admin?.id;
  if (!actorId) return NextResponse.json({ error: "Entra na tua conta para comentar." }, { status: 401 });
  let input: unknown;
  try { input = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  const body = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const postId = typeof body.postId === "string" ? body.postId.trim().slice(0, 80) : "";
  const text = typeof body.body === "string" ? body.body.trim().slice(0, 2000) : "";
  if (!postId || !text) return NextResponse.json({ error: "Escreve um comentário." }, { status: 400 });
  const post = await canReadCommunityPost(postId, actorId);
  if (!post) return NextResponse.json({ error: "Não podes comentar esta publicação." }, { status: 403 });
  if (post.authorId && await hasCommunityBlock(actorId, post.authorId)) return NextResponse.json({ error: "Esta interacção não está disponível." }, { status: 403 });
  const [comment] = await db.insert(communityComments).values({
    id: randomUUID(),
    postId,
    authorId: actorId,
    body: text,
    createdAt: new Date(),
  }).returning({ id: communityComments.id });
  if (post.authorId && post.authorId !== actorId) {
    const [targetArtist] = await db.select({ id: artistApplications.id }).from(artistApplications)
      .where(eq(artistApplications.id, post.authorId)).limit(1);
    if (targetArtist) {
      const [author] = await db.select({ stageName: artistApplications.stageName }).from(artistApplications)
        .where(eq(artistApplications.id, actorId)).limit(1);
      await notifyArtist(post.authorId, {
        contentId: "comment:" + comment.id,
        type: "Novo comentário",
        title: (author?.stageName || "Alguém") + " comentou na tua publicação",
        href: "/comunidade",
      });
    }
  }
  return NextResponse.json({ ok: true, id: comment.id }, { status: 201 });
}
