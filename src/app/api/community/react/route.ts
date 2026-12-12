import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { artistApplications, communityReactions, platformAdmins } from "@/lib/db/schema";
import { getArtistSession } from "@/lib/security/artist-session";
import { getAdminSession, requestOriginIsSame } from "@/lib/security/admin-session";
import { canReadCommunityPost, hasCommunityBlock } from "@/lib/community/access";
import { notifyReaction } from "@/lib/notifications";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const postId=new URL(request.url).searchParams.get("postId")?.trim().slice(0,80)??"";
  if(!postId)return NextResponse.json({error:"Publicação inválida."},{status:400});
  const [artist,admin]=await Promise.all([getArtistSession(),getAdminSession()]);
  const viewerId=admin?.id??artist?.applicationId;
  const post=await canReadCommunityPost(postId,viewerId??undefined);
  if(!post)return NextResponse.json({error:"Esta publicação não está disponível."},{status:404});
  const rows=await db.select({
    actorId:communityReactions.actorId,
    reaction:communityReactions.reaction,
    stageName:artistApplications.stageName,
    photoUrl:artistApplications.photoUrl,
    adminName:platformAdmins.displayName,
  }).from(communityReactions)
    .leftJoin(artistApplications,eq(communityReactions.actorId,artistApplications.id))
    .leftJoin(platformAdmins,eq(communityReactions.actorId,platformAdmins.id))
    .where(eq(communityReactions.contentId,postId))
    .orderBy(desc(communityReactions.createdAt))
    .limit(100);
  return NextResponse.json({
    people:rows.map(row=>({
      actorId:row.actorId,
      reaction:row.reaction,
      stageName:row.stageName??row.adminName??"Membro da comunidade",
      photoUrl:row.photoUrl??"",
    })),
  });
}

export async function POST(request: Request) {
  if (!requestOriginIsSame(request)) return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  const [artist, admin] = await Promise.all([getArtistSession(), getAdminSession()]);
  const actorId = admin?.id ?? artist?.applicationId ?? null;
  if (!actorId) return NextResponse.json({ error: "Entra na tua conta para gostar de publicações." }, { status: 401 });
  let input: unknown;
  try { input = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  const body = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const postId = typeof body.postId === "string" ? body.postId.trim().slice(0, 80) : "";
  const allowedReactions = ["like","love","care","haha","wow","sad","angry"] as const;
  const kind = allowedReactions.includes(body.reaction as typeof allowedReactions[number])
    ? body.reaction as typeof allowedReactions[number]
    : "like";
  if (!postId) return NextResponse.json({ error: "Publicação inválida." }, { status: 400 });
  const post = await canReadCommunityPost(postId, actorId);
  if (!post || (post.authorId && await hasCommunityBlock(actorId, post.authorId))) {
    return NextResponse.json({ error: "Esta publicação não está disponível para interacção." }, { status: 403 });
  }
  const [existing] = await db.select({ id: communityReactions.id, reaction: communityReactions.reaction })
    .from(communityReactions)
    .where(and(eq(communityReactions.actorId, actorId), eq(communityReactions.contentId, postId)))
    .limit(1);
  if (kind === null || existing?.reaction === kind) {
    if (existing) await db.delete(communityReactions).where(eq(communityReactions.id, existing.id));
    return NextResponse.json({ ok: true, active: false, reaction: null });
  }
  await db.insert(communityReactions).values({
    actorId, contentId: postId, reaction: kind, createdAt: new Date(),
  }).onConflictDoUpdate({
    target: [communityReactions.actorId,communityReactions.contentId],
    set: { reaction: kind, createdAt: new Date() },
  });
  if (!existing && post.authorId && post.authorId !== actorId) {
    const [actorProfile] = await db.select({ stageName: artistApplications.stageName })
      .from(artistApplications).where(eq(artistApplications.id, actorId)).limit(1);
    const [actorAdmin] = await db.select({ displayName: platformAdmins.displayName })
      .from(platformAdmins).where(eq(platformAdmins.id, actorId)).limit(1);

    await notifyReaction({
      recipientId: post.authorId,
      actorId,
      actorName: actorProfile?.stageName ?? actorAdmin?.displayName ?? "Um membro",
      contentId: postId,
      contentTitle: post.title || "a tua publicação",
      href: post.href,
    });
  }
  return NextResponse.json({ ok: true, active: true, reaction: kind });
}
