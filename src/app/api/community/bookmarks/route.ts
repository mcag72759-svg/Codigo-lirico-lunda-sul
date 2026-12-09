import { and, desc, eq, inArray, isNull, lte, notInArray, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  artistApplications, communityBlocks, communityBookmarks, communityFollows, communityPosts,
} from "@/lib/db/schema";
import { getArtistSession } from "@/lib/security/artist-session";
import { getAdminSession, requestOriginIsSame } from "@/lib/security/admin-session";
import { canReadCommunityPost } from "@/lib/community/access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getViewer() {
  const [artist, admin] = await Promise.all([getArtistSession(), getAdminSession()]);
  return {
    artist,
    admin,
    actorId: artist?.applicationId ?? admin?.id ?? null,
  };
}

export async function GET() {
  const { artist, actorId } = await getViewer();
  if (!actorId) {
    return NextResponse.json({ error: "Inicia sessão para ver os teus guardados." }, { status: 401 });
  }

  const [followRows, blockedRows, savedRows] = await Promise.all([
    db.select({ id: communityFollows.followedId }).from(communityFollows)
      .where(eq(communityFollows.followerId, actorId)),
    db.select({ blockerId: communityBlocks.blockerId, blockedId: communityBlocks.blockedId })
      .from(communityBlocks)
      .where(or(eq(communityBlocks.blockerId, actorId), eq(communityBlocks.blockedId, actorId))),
    db.select({ postId: communityBookmarks.postId, createdAt: communityBookmarks.createdAt })
      .from(communityBookmarks)
      .where(eq(communityBookmarks.actorId, actorId))
      .orderBy(desc(communityBookmarks.createdAt))
      .limit(300),
  ]);

  const ids = savedRows.map(row => row.postId);
  if (!ids.length) {
    return NextResponse.json({ items: [] }, {
      headers: { "Cache-Control": "private, no-store", "Vary": "Cookie" },
    });
  }

  const followedIds = followRows.map(row => row.id);
  const blockedIds = blockedRows.map(row => row.blockerId === actorId ? row.blockedId : row.blockerId);
  const visibility = artist
    ? or(
        eq(communityPosts.visibility, "public"),
        eq(communityPosts.authorId, actorId),
        ...(followedIds.length
          ? [and(eq(communityPosts.visibility, "followers"), inArray(communityPosts.authorId, followedIds))]
          : []),
      )
    : eq(communityPosts.visibility, "public");

  const posts = await db.select({
    id: communityPosts.id,
    authorId: communityPosts.authorId,
    title: communityPosts.title,
    contentType: communityPosts.contentType,
    body: communityPosts.body,
    mediaUrl: communityPosts.mediaUrl,
    mediaType: communityPosts.mediaType,
    createdAt: communityPosts.createdAt,
    author: artistApplications.stageName,
    photoUrl: artistApplications.photoUrl,
    genre: artistApplications.genre,
  }).from(communityBookmarks)
    .innerJoin(communityPosts, eq(communityBookmarks.postId, communityPosts.id))
    .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
    .where(and(
      eq(communityBookmarks.actorId, actorId),
      inArray(communityPosts.id, ids),
      eq(communityPosts.status, "approved"),
      eq(artistApplications.status, "approved"),
      or(isNull(communityPosts.scheduledAt), lte(communityPosts.scheduledAt, new Date())),
      visibility,
      ...(blockedIds.length ? [notInArray(communityPosts.authorId, blockedIds)] : []),
    ))
    .orderBy(desc(communityBookmarks.createdAt));

  const savedAt = new Map(savedRows.map(row => [row.postId, row.createdAt.toISOString()]));
  return NextResponse.json({
    items: posts.map(post => ({
      ...post,
      createdAt: post.createdAt.toISOString(),
      savedAt: savedAt.get(post.id) ?? null,
      isSaved: true,
    })),
  }, {
    headers: { "Cache-Control": "private, no-store", "Vary": "Cookie" },
  });
}

export async function POST(request: Request) {
  if (!requestOriginIsSame(request)) {
    return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  }
  const { actorId } = await getViewer();
  if (!actorId) return NextResponse.json({ error: "Inicia sessão para guardar publicações." }, { status: 401 });

  let input: unknown;
  try { input = await request.json(); } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const body = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const postId = typeof body.postId === "string" ? body.postId.trim().slice(0, 80) : "";
  if (!postId) return NextResponse.json({ error: "Publicação inválida." }, { status: 400 });

  const post = await canReadCommunityPost(postId, actorId);
  const [communityPost] = await db.select({ id: communityPosts.id }).from(communityPosts)
    .where(eq(communityPosts.id, postId)).limit(1);
  if (!post || !communityPost) {
    return NextResponse.json({ error: "Só podes guardar publicações da comunidade que estejam disponíveis." }, { status: 403 });
  }

  await db.insert(communityBookmarks).values({
    actorId,
    postId,
    createdAt: new Date(),
  }).onConflictDoNothing();

  return NextResponse.json({ ok: true, saved: true });
}

export async function DELETE(request: Request) {
  if (!requestOriginIsSame(request)) {
    return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  }
  const { actorId } = await getViewer();
  if (!actorId) return NextResponse.json({ error: "Inicia sessão para gerir os teus guardados." }, { status: 401 });

  let input: unknown;
  try { input = await request.json(); } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const body = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const postId = typeof body.postId === "string" ? body.postId.trim().slice(0, 80) : "";
  if (!postId) return NextResponse.json({ error: "Publicação inválida." }, { status: 400 });

  await db.delete(communityBookmarks).where(and(
    eq(communityBookmarks.actorId, actorId),
    eq(communityBookmarks.postId, postId),
  ));
  return NextResponse.json({ ok: true, saved: false });
}
