import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { artistFeaturedPosts, communityPosts } from "@/lib/db/schema";
import { getArtistSession } from "@/lib/security/artist-session";
import { requestOriginIsSame } from "@/lib/security/admin-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!requestOriginIsSame(request)) {
    return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  }
  const artist = await getArtistSession();
  if (!artist) return NextResponse.json({ error: "Entra na tua conta para organizar os destaques." }, { status: 401 });

  let input: unknown;
  try { input = await request.json(); }
  catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  const body = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const postId = typeof body.postId === "string" ? body.postId.trim().slice(0, 80) : "";
  if (!postId) return NextResponse.json({ error: "Publicação inválida." }, { status: 400 });

  const [post] = await db.select({ id: communityPosts.id })
    .from(communityPosts)
    .where(and(
      eq(communityPosts.id, postId),
      eq(communityPosts.authorId, artist.applicationId),
      eq(communityPosts.status, "approved"),
    ))
    .limit(1);
  if (!post) return NextResponse.json({ error: "Só podes destacar uma publicação tua que já esteja publicada." }, { status: 404 });

  const [existing] = await db.select({ position: artistFeaturedPosts.position })
    .from(artistFeaturedPosts)
    .where(and(
      eq(artistFeaturedPosts.artistId, artist.applicationId),
      eq(artistFeaturedPosts.postId, postId),
    ))
    .limit(1);

  if (existing) {
    await db.delete(artistFeaturedPosts).where(and(
      eq(artistFeaturedPosts.artistId, artist.applicationId),
      eq(artistFeaturedPosts.postId, postId),
    ));
    return NextResponse.json({ ok: true, featured: false });
  }

  const current = await db.select({ position: artistFeaturedPosts.position })
    .from(artistFeaturedPosts)
    .where(eq(artistFeaturedPosts.artistId, artist.applicationId));
  if (current.length >= 6) {
    return NextResponse.json({ error: "O perfil permite até seis trabalhos em destaque. Retira um antes de adicionar outro." }, { status: 409 });
  }
  const used = new Set(current.map(item => item.position));
  const position = [1, 2, 3, 4, 5, 6].find(value => !used.has(value)) ?? current.length + 1;
  await db.insert(artistFeaturedPosts).values({
    artistId: artist.applicationId,
    postId,
    position,
    createdAt: new Date(),
  });
  return NextResponse.json({ ok: true, featured: true, position }, { status: 201 });
}
