import { and, desc, eq, gt, ilike, isNull, lte, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  artistApplications, artistMedia, communityComments, communityEvents,
  communityPosts, culturalOpportunities, platformPublications, publishedContent,
} from "@/lib/db/schema";
import { extractHashtags, isValidHashtag, normalizeHashtag } from "@/lib/hashtags";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type HashtagItem = {
  id: string;
  kind: "post" | "media" | "comment" | "artist" | "event" | "opportunity";
  title: string;
  author: string;
  description: string;
  imageUrl: string;
  createdAt: Date | null;
  href: string;
};

function hasTag(values: (string | null | undefined)[], tag: string) {
  return values.some(value => value ? extractHashtags(value).includes(tag) : false);
}

function encodeTag(tag: string) {
  return "/hashtags/" + encodeURIComponent(tag);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rawTag = url.searchParams.get("tag");
  const now = new Date();

  if (!rawTag) {
    const since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const [posts, media, legacy, current, comments, artists, events, opportunities] = await Promise.all([
      db.select({ title: communityPosts.title, body: communityPosts.body, createdAt: communityPosts.createdAt })
        .from(communityPosts)
        .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
        .where(and(
          eq(communityPosts.status, "approved"),
          eq(communityPosts.visibility, "public"),
          eq(artistApplications.status, "approved"),
          gt(communityPosts.createdAt, since),
          or(isNull(communityPosts.scheduledAt), lte(communityPosts.scheduledAt, now)),
        )).orderBy(desc(communityPosts.createdAt)).limit(800),
      db.select({ title: artistMedia.title, description: artistMedia.description, createdAt: artistMedia.createdAt })
        .from(artistMedia)
        .innerJoin(artistApplications, eq(artistMedia.applicationId, artistApplications.id))
        .where(and(
          eq(artistMedia.status, "approved"),
          eq(artistMedia.downloadAllowed, true),
          eq(artistApplications.status, "approved"),
          gt(artistMedia.createdAt, since),
        )).orderBy(desc(artistMedia.createdAt)).limit(400),
      db.select({ title: publishedContent.title, description: publishedContent.description, createdAt: publishedContent.createdAt })
        .from(publishedContent).where(gt(publishedContent.createdAt, since))
        .orderBy(desc(publishedContent.createdAt)).limit(300),
      db.select({ title: platformPublications.title, description: platformPublications.description, createdAt: platformPublications.createdAt })
        .from(platformPublications)
        .where(and(
          eq(platformPublications.status, "published"),
          gt(platformPublications.createdAt, since),
        )).orderBy(desc(platformPublications.createdAt)).limit(300),
      db.select({ title: communityPosts.title, description: communityComments.body, createdAt: communityComments.createdAt })
        .from(communityComments)
        .innerJoin(communityPosts, eq(communityComments.postId, communityPosts.id))
        .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
        .where(and(
          eq(communityPosts.status, "approved"),
          eq(communityPosts.visibility, "public"),
          eq(artistApplications.status, "approved"),
          gt(communityComments.createdAt, since),
          or(isNull(communityPosts.scheduledAt), lte(communityPosts.scheduledAt, now)),
        )).orderBy(desc(communityComments.createdAt)).limit(600),
      db.select({ title: artistApplications.headline, description: artistApplications.bio, createdAt: artistApplications.updatedAt })
        .from(artistApplications)
        .where(and(eq(artistApplications.status, "approved"), gt(artistApplications.updatedAt, since)))
        .orderBy(desc(artistApplications.updatedAt)).limit(200),
      db.select({ title: communityEvents.title, description: communityEvents.description, createdAt: communityEvents.createdAt })
        .from(communityEvents)
        .where(and(
          eq(communityEvents.status, "published"),
          gt(communityEvents.createdAt, since),
          or(isNull(communityEvents.endsAt), gt(communityEvents.endsAt, now)),
        )).orderBy(desc(communityEvents.createdAt)).limit(200),
      db.select({ title: culturalOpportunities.title, description: culturalOpportunities.description, createdAt: culturalOpportunities.createdAt })
        .from(culturalOpportunities)
        .where(and(eq(culturalOpportunities.status, "published"), gt(culturalOpportunities.createdAt, since)))
        .orderBy(desc(culturalOpportunities.createdAt)).limit(200),
    ]);

    const counts = new Map<string, number>();
    const latest = new Map<string, Date>();
    const recentContent: { title: string; description: string; createdAt: Date }[] = [
      ...posts.map(item => ({ title: item.title, description: item.body, createdAt: item.createdAt })),
      ...media.map(item => ({ title: item.title, description: item.description, createdAt: item.createdAt })),
      ...legacy.map(item => ({ title: item.title, description: item.description, createdAt: item.createdAt })),
      ...current.map(item => ({ title: item.title, description: item.description, createdAt: item.createdAt })),
      ...comments.map(item => ({ title: item.title, description: item.description, createdAt: item.createdAt })),
      ...artists.map(item => ({ title: item.title, description: item.description, createdAt: item.createdAt })),
      ...events.map(item => ({ title: item.title, description: item.description, createdAt: item.createdAt })),
      ...opportunities.map(item => ({ title: item.title, description: item.description, createdAt: item.createdAt })),
    ];
    for (const item of recentContent) {
      for (const tag of extractHashtags([item.title, item.description].filter(Boolean).join(" "))) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
        const old = latest.get(tag);
        if (!old || item.createdAt > old) latest.set(tag, item.createdAt);
      }
    }
    const trending = [...counts.entries()]
      .sort(([a, ac], [b, bc]) => bc - ac || (latest.get(b)?.getTime() ?? 0) - (latest.get(a)?.getTime() ?? 0))
      .slice(0, 20)
      .map(([tag, count]) => ({ tag, count, href: encodeTag(tag) }));

    return NextResponse.json({ trending, period: "7d" }, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  }

  const tag = normalizeHashtag(rawTag);
  if (!isValidHashtag(tag)) {
    return NextResponse.json({ error: "Hashtag inválida.", tag, items: [] }, { status: 400 });
  }
  const pattern = "%#" + tag.replace(/[\\%_]/g, "\\$&") + "%";
  const [posts, media, legacy, current, comments, artists, events, opportunities] = await Promise.all([
    db.select({
      id: communityPosts.id, title: communityPosts.title, body: communityPosts.body,
      author: artistApplications.stageName, imageUrl: artistApplications.photoUrl,
      mediaUrl: communityPosts.mediaUrl, mediaType: communityPosts.mediaType,
      createdAt: communityPosts.createdAt,
    }).from(communityPosts)
      .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
      .where(and(
        eq(communityPosts.status, "approved"),
        eq(communityPosts.visibility, "public"),
        eq(artistApplications.status, "approved"),
        or(isNull(communityPosts.scheduledAt), lte(communityPosts.scheduledAt, now)),
        or(ilike(communityPosts.title, pattern), ilike(communityPosts.body, pattern)),
      )).orderBy(desc(communityPosts.createdAt)).limit(100),
    db.select({
      id: artistMedia.id, title: artistMedia.title, description: artistMedia.description,
      author: artistApplications.stageName, imageUrl: artistApplications.photoUrl,
      mediaUrl: artistMedia.mediaUrl, mediaType: artistMedia.mimeType,
      createdAt: artistMedia.createdAt,
    }).from(artistMedia)
      .innerJoin(artistApplications, eq(artistMedia.applicationId, artistApplications.id))
      .where(and(
        eq(artistMedia.status, "approved"),
        eq(artistMedia.downloadAllowed, true),
        eq(artistApplications.status, "approved"),
        or(ilike(artistMedia.title, pattern), ilike(artistMedia.description, pattern)),
      )).orderBy(desc(artistMedia.createdAt)).limit(100),
    db.select({
      id: publishedContent.id, title: publishedContent.title, description: publishedContent.description,
      author: publishedContent.artist, imageUrl: publishedContent.imageUrl,
      mediaUrl: publishedContent.audioUrl, mediaType: publishedContent.type,
      createdAt: publishedContent.createdAt,
    }).from(publishedContent)
      .where(or(
        ilike(publishedContent.title, pattern),
        ilike(publishedContent.description, pattern),
      )).orderBy(desc(publishedContent.createdAt)).limit(100),
    db.select({
      id: platformPublications.id, title: platformPublications.title, description: platformPublications.description,
      author: platformPublications.author, imageUrl: platformPublications.imageUrl,
      mediaUrl: platformPublications.mediaUrl, mediaType: platformPublications.type,
      createdAt: platformPublications.createdAt,
    }).from(platformPublications)
      .where(and(
        eq(platformPublications.status, "published"),
        or(
          ilike(platformPublications.title, pattern),
          ilike(platformPublications.description, pattern),
        ),
      )).orderBy(desc(platformPublications.createdAt)).limit(100),
    db.select({
      id: communityComments.id, body: communityComments.body, title: communityPosts.title,
      author: artistApplications.stageName, postId: communityPosts.id, createdAt: communityComments.createdAt,
    }).from(communityComments)
      .innerJoin(communityPosts, eq(communityComments.postId, communityPosts.id))
      .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
      .where(and(
        eq(communityPosts.status, "approved"),
        eq(communityPosts.visibility, "public"),
        eq(artistApplications.status, "approved"),
        or(isNull(communityPosts.scheduledAt), lte(communityPosts.scheduledAt, now)),
        ilike(communityComments.body, pattern),
      )).orderBy(desc(communityComments.createdAt)).limit(80),
    db.select({
      id: artistApplications.id, stageName: artistApplications.stageName,
      headline: artistApplications.headline, bio: artistApplications.bio,
      municipality: artistApplications.municipality, photoUrl: artistApplications.photoUrl,
    }).from(artistApplications)
      .where(and(
        eq(artistApplications.status, "approved"),
        or(
          ilike(artistApplications.headline, pattern),
          ilike(artistApplications.bio, pattern),
        ),
      )).limit(50),
    db.select({
      id: communityEvents.id, title: communityEvents.title, description: communityEvents.description,
      category: communityEvents.category, municipality: communityEvents.municipality,
      startsAt: communityEvents.startsAt, createdAt: communityEvents.createdAt,
    }).from(communityEvents)
      .where(and(
        eq(communityEvents.status, "published"),
        or(isNull(communityEvents.endsAt), gt(communityEvents.endsAt, now)),
        or(ilike(communityEvents.title, pattern), ilike(communityEvents.description, pattern)),
      )).orderBy(desc(communityEvents.createdAt)).limit(50),
    db.select({
      id: culturalOpportunities.id, title: culturalOpportunities.title, description: culturalOpportunities.description,
      category: culturalOpportunities.category, location: culturalOpportunities.location,
      createdAt: culturalOpportunities.createdAt,
    }).from(culturalOpportunities)
      .where(and(
        eq(culturalOpportunities.status, "published"),
        or(isNull(culturalOpportunities.deadline), gt(culturalOpportunities.deadline, now)),
        or(ilike(culturalOpportunities.title, pattern), ilike(culturalOpportunities.description, pattern)),
      )).orderBy(desc(culturalOpportunities.createdAt)).limit(50),
  ]);

  const items: HashtagItem[] = [
    ...posts.filter(item => hasTag([item.title, item.body], tag)).map(item => ({
      id: item.id, kind: item.mediaUrl ? "media" as const : "post" as const,
      title: item.title || "Publicação", author: item.author, description: item.body,
      imageUrl: item.mediaType.startsWith("image/") ? item.mediaUrl : item.imageUrl,
      createdAt: item.createdAt, href: "/comunidade#" + item.id,
    })),
    ...media.filter(item => hasTag([item.title, item.description], tag)).map(item => ({
      id: item.id, kind: "media" as const, title: item.title, author: item.author,
      description: item.description, imageUrl: item.imageUrl, createdAt: item.createdAt,
      href: "/downloads?ficheiro=" + encodeURIComponent(item.id) + "#download-" + encodeURIComponent(item.id),
    })),
    ...legacy.filter(item => hasTag([item.title, item.description], tag)).map(item => ({
      id: item.id, kind: "media" as const, title: item.title, author: item.author,
      description: item.description, imageUrl: item.imageUrl, createdAt: item.createdAt,
      href: "/downloads?ficheiro=" + encodeURIComponent(item.id) + "#download-" + encodeURIComponent(item.id),
    })),
    ...current.filter(item => hasTag([item.title, item.description], tag)).map(item => ({
      id: item.id, kind: "post" as const, title: item.title, author: item.author,
      description: item.description, imageUrl: item.imageUrl, createdAt: item.createdAt,
      href: "/explorar#publicacoes",
    })),
    ...comments.filter(item => hasTag([item.body], tag)).map(item => ({
      id: item.id, kind: "comment" as const, title: item.title || "Comentário",
      author: item.author, description: item.body, imageUrl: "",
      createdAt: item.createdAt, href: "/comunidade#" + item.postId,
    })),
    ...artists.filter(item => hasTag([item.headline, item.bio], tag)).map(item => ({
      id: item.id, kind: "artist" as const, title: item.stageName,
      author: item.municipality, description: item.headline || item.bio,
      imageUrl: item.photoUrl, createdAt: null, href: "/perfil/" + item.id,
    })),
    ...events.filter(item => hasTag([item.title, item.description, item.category], tag)).map(item => ({
      id: item.id, kind: "event" as const, title: item.title, author: item.municipality,
      description: item.description, imageUrl: "", createdAt: item.createdAt, href: "/eventos",
    })),
    ...opportunities.filter(item => hasTag([item.title, item.description, item.category], tag)).map(item => ({
      id: item.id, kind: "opportunity" as const, title: item.title, author: item.location,
      description: item.description, imageUrl: "", createdAt: item.createdAt, href: "/oportunidades",
    })),
  ];

  const unique = new Map<string, HashtagItem>();
  for (const item of items) unique.set(item.kind + ":" + item.id, item);
  const ordered = [...unique.values()].sort((a, b) =>
    (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0),
  ).slice(0, 160);

  return NextResponse.json({
    tag,
    total: ordered.length,
    counts: {
      posts: ordered.filter(item => item.kind === "post").length,
      media: ordered.filter(item => item.kind === "media").length,
      comments: ordered.filter(item => item.kind === "comment").length,
      artists: ordered.filter(item => item.kind === "artist").length,
      events: ordered.filter(item => item.kind === "event").length,
      opportunities: ordered.filter(item => item.kind === "opportunity").length,
    },
    items: ordered,
  }, {
    headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" },
  });
}
