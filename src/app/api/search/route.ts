import { and, desc, eq, ilike, isNull, lte, or, gt } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rankBuscaPrata } from "@/lib/recommendations/social-engine";
import {
  artistApplications, artistMedia, communityComments, communityEvents, communityPosts,
  culturalOpportunities, platformPublications, publishedContent,
} from "@/lib/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SearchItem = {
  id: string;
  type: string;
  title: string;
  artist: string;
  genre: string;
  description: string;
  audioUrl: string;
  imageUrl: string;
  authorId: string | null;
  createdAt: Date;
  href: string;
};

function isMedia(item: Pick<SearchItem, "type" | "audioUrl" | "imageUrl">) {
  const type = item.type.toLowerCase();
  const url = (item.audioUrl || item.imageUrl).split(/[?#]/, 1)[0].toLowerCase();
  return ["audio", "music", "video", "podcast", "gallery", "image"].includes(type) ||
    /\.(mp3|m4a|wav|ogg|oga|aac|flac|mp4|webm|mov|ogv|jpg|jpeg|png|webp)$/.test(url);
}

function searchHref(item: SearchItem, library: boolean) {
  return library
    ? "/downloads?ficheiro=" + encodeURIComponent(item.id) + "#download-" + encodeURIComponent(item.id)
    : "/explorar?publicacao=" + encodeURIComponent(item.id) + "#publication-" + encodeURIComponent(item.id);
}

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("q") ?? "";
  const query = raw.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 80);
  if (query.length < 2) {
    return NextResponse.json({ artists: [], posts: [], media: [], events: [], opportunities: [] }, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const escaped = query.replace(/[\\%_]/g, "\\$&");
  const pattern = "%" + escaped + "%";
  const now = new Date();

  const [
    artists, communityRows, artistMediaRows, legacyRows, platformRows, commentRows, eventRows, opportunityRows,
  ] = await Promise.all([
    db.select({
      id: artistApplications.id,
      stageName: artistApplications.stageName,
      headline: artistApplications.headline,
      municipality: artistApplications.municipality,
      genre: artistApplications.genre,
      bio: artistApplications.bio,
      photoUrl: artistApplications.photoUrl,
      profileType: artistApplications.profileType,
    }).from(artistApplications)
      .where(and(eq(artistApplications.status, "approved"), or(
        ilike(artistApplications.stageName, pattern),
        ilike(artistApplications.headline, pattern),
        ilike(artistApplications.municipality, pattern),
        ilike(artistApplications.genre, pattern),
        ilike(artistApplications.bio, pattern),
      )))
      .orderBy(desc(artistApplications.updatedAt)).limit(30),

    db.select({
      id: communityPosts.id,
      title: communityPosts.title,
      type: communityPosts.contentType,
      body: communityPosts.body,
      mediaUrl: communityPosts.mediaUrl,
      mediaType: communityPosts.mediaType,
      externalUrl: communityPosts.externalUrl,
      artist: artistApplications.stageName,
      genre: artistApplications.genre,
      authorId: communityPosts.authorId,
      createdAt: communityPosts.createdAt,
    }).from(communityPosts)
      .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
      .where(and(
        eq(communityPosts.status, "approved"),
        eq(communityPosts.visibility, "public"),
        eq(artistApplications.status, "approved"),
        or(isNull(communityPosts.scheduledAt), lte(communityPosts.scheduledAt, now)),
        or(
          ilike(communityPosts.title, pattern),
          ilike(communityPosts.body, pattern),
          ilike(artistApplications.stageName, pattern),
          ilike(artistApplications.genre, pattern),
          ilike(communityPosts.location, pattern),
        ),
      ))
      .orderBy(desc(communityPosts.createdAt)).limit(30),

    db.select({
      id: artistMedia.id,
      type: artistMedia.kind,
      title: artistMedia.title,
      artist: artistApplications.stageName,
      genre: artistMedia.genre,
      description: artistMedia.description,
      audioUrl: artistMedia.mediaUrl,
      imageUrl: artistApplications.photoUrl,
      authorId: artistMedia.applicationId,
      createdAt: artistMedia.createdAt,
    }).from(artistMedia)
      .innerJoin(artistApplications, eq(artistMedia.applicationId, artistApplications.id))
      .where(and(
        eq(artistMedia.status, "approved"),
        eq(artistMedia.downloadAllowed, true),
        eq(artistApplications.status, "approved"),
        or(
          ilike(artistMedia.title, pattern),
          ilike(artistMedia.description, pattern),
          ilike(artistMedia.genre, pattern),
          ilike(artistApplications.stageName, pattern),
        ),
      ))
      .orderBy(desc(artistMedia.createdAt)).limit(30),

    db.select({
      id: publishedContent.id,
      type: publishedContent.type,
      title: publishedContent.title,
      artist: publishedContent.artist,
      genre: publishedContent.genre,
      description: publishedContent.description,
      audioUrl: publishedContent.audioUrl,
      imageUrl: publishedContent.imageUrl,
      createdAt: publishedContent.createdAt,
    }).from(publishedContent)
      .where(or(
        ilike(publishedContent.title, pattern),
        ilike(publishedContent.artist, pattern),
        ilike(publishedContent.genre, pattern),
        ilike(publishedContent.description, pattern),
      ))
      .orderBy(desc(publishedContent.createdAt)).limit(30),

    db.select({
      id: platformPublications.id,
      type: platformPublications.type,
      title: platformPublications.title,
      artist: platformPublications.author,
      genre: platformPublications.category,
      description: platformPublications.description,
      audioUrl: platformPublications.mediaUrl,
      imageUrl: platformPublications.imageUrl,
      createdAt: platformPublications.createdAt,
    }).from(platformPublications)
      .where(and(
        or(
          eq(platformPublications.status, "published"),
          and(eq(platformPublications.status, "scheduled"), lte(platformPublications.scheduledAt, now)),
        ),
        or(
          ilike(platformPublications.title, pattern),
          ilike(platformPublications.author, pattern),
          ilike(platformPublications.category, pattern),
          ilike(platformPublications.description, pattern),
        ),
      ))
      .orderBy(desc(platformPublications.createdAt)).limit(30),

    db.select({
      id: communityComments.id,
      title: communityPosts.title,
      type: communityPosts.contentType,
      body: communityComments.body,
      mediaUrl: communityPosts.mediaUrl,
      mediaType: communityPosts.mediaType,
      artist: artistApplications.stageName,
      genre: artistApplications.genre,
      authorId: communityPosts.authorId,
      createdAt: communityComments.createdAt,
    }).from(communityComments)
      .innerJoin(communityPosts, eq(communityComments.postId, communityPosts.id))
      .innerJoin(artistApplications, eq(communityPosts.authorId, artistApplications.id))
      .where(and(
        eq(communityPosts.status, "approved"),
        eq(communityPosts.visibility, "public"),
        eq(artistApplications.status, "approved"),
        or(isNull(communityPosts.scheduledAt), lte(communityPosts.scheduledAt, now)),
        ilike(communityComments.body, pattern),
      ))
      .orderBy(desc(communityComments.createdAt)).limit(30),

    db.select({
      id: communityEvents.id,
      title: communityEvents.title,
      category: communityEvents.category,
      municipality: communityEvents.municipality,
      venue: communityEvents.venue,
      startsAt: communityEvents.startsAt,
      organizer: communityEvents.organizer,
      description: communityEvents.description,
      registrationUrl: communityEvents.registrationUrl,
    }).from(communityEvents)
      .where(and(
        eq(communityEvents.status, "published"),
        or(isNull(communityEvents.endsAt), gt(communityEvents.endsAt, now)),
        or(
          ilike(communityEvents.title, pattern),
          ilike(communityEvents.category, pattern),
          ilike(communityEvents.municipality, pattern),
          ilike(communityEvents.venue, pattern),
          ilike(communityEvents.organizer, pattern),
          ilike(communityEvents.description, pattern),
        ),
      ))
      .orderBy(desc(communityEvents.startsAt)).limit(20),

    db.select({
      id: culturalOpportunities.id,
      title: culturalOpportunities.title,
      category: culturalOpportunities.category,
      location: culturalOpportunities.location,
      deadline: culturalOpportunities.deadline,
      description: culturalOpportunities.description,
      applicationUrl: culturalOpportunities.applicationUrl,
      eligibility: culturalOpportunities.eligibility,
    }).from(culturalOpportunities)
      .where(and(
        eq(culturalOpportunities.status, "published"),
        or(isNull(culturalOpportunities.deadline), gt(culturalOpportunities.deadline, now)),
        or(
          ilike(culturalOpportunities.title, pattern),
          ilike(culturalOpportunities.category, pattern),
          ilike(culturalOpportunities.location, pattern),
          ilike(culturalOpportunities.eligibility, pattern),
          ilike(culturalOpportunities.description, pattern),
        ),
      ))
      .orderBy(desc(culturalOpportunities.createdAt)).limit(20),
  ]);

  const communityItems: SearchItem[] = communityRows.map(row => {
    const image = row.mediaType.startsWith("image/");
    const item: SearchItem = {
      id: row.id, type: row.type, title: row.title, artist: row.artist, genre: row.genre,
      description: row.body, audioUrl: image ? "" : row.mediaUrl, imageUrl: image ? row.mediaUrl : "",
      authorId: row.authorId, createdAt: row.createdAt, href: "",
    };
    item.href = isMedia(item)
      ? "/downloads?ficheiro=" + encodeURIComponent(item.id) + "#download-" + encodeURIComponent(item.id)
      : "/comunidade#" + encodeURIComponent(item.id);
    return item;
  });

  const storedItems: SearchItem[] = [
    ...artistMediaRows.map(row => ({
      ...row,
      description: row.description,
      href: "/downloads?ficheiro=" + encodeURIComponent(row.id) + "#download-" + encodeURIComponent(row.id),
    })),
    ...legacyRows.map(row => {
      const item: SearchItem = { ...row, authorId: null, href: "" };
      item.href = searchHref(item, isMedia(item));
      return item;
    }),
    ...platformRows.map(row => {
      const item: SearchItem = { ...row, authorId: null, href: "" };
      item.href = searchHref(item, isMedia(item));
      return item;
    }),
  ];

  const comments: SearchItem[] = commentRows.map(row => ({
    id: row.id,
    type: "comment",
    title: row.title || "Comentário numa publicação",
    artist: row.artist,
    genre: row.genre,
    description: row.body,
    audioUrl: "",
    imageUrl: "",
    authorId: row.authorId,
    createdAt: row.createdAt,
    href: "/comunidade#comment-" + encodeURIComponent(row.id),
  }));

  const postCandidates = [
    ...communityItems.filter(item => !isMedia(item)),
    ...storedItems.filter(item => !isMedia(item)),
  ];
  const posts = rankBuscaPrata(postCandidates, query, now).slice(0, 40);
  const mediaCandidates = [
    ...communityItems.filter(isMedia),
    ...storedItems.filter(isMedia),
  ];
  const media = rankBuscaPrata(mediaCandidates, query, now).slice(0, 40);

  return NextResponse.json({
    artists,
    posts,
    media,
    comments,
    events: eventRows,
    opportunities: opportunityRows,
  }, {
    headers: { "Cache-Control": "private, no-store", "Vary": "Cookie" },
  });
}
