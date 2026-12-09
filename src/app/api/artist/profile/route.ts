import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { artistApplications, platformPublications, publishedContent } from "@/lib/db/schema";
import { isSiteMaintenanceEnabled } from "@/lib/site-state";
import { getArtistSession } from "@/lib/security/artist-session";
import { requestOriginIsSame } from "@/lib/security/admin-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeHttpsUrl(value: string): string | null {
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.toString().slice(0, 2048);
  } catch {
    return null;
  }
}

export async function PATCH(request: Request) {
  if (await isSiteMaintenanceEnabled()) {
    return NextResponse.json({ error: "O Código Lírico está em manutenção." }, { status: 503 });
  }
  if (!requestOriginIsSame(request)) {
    return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  }

  const artist = await getArtistSession();
  if (!artist) return NextResponse.json({ error: "Inicia sessão para editar o teu perfil." }, { status: 401 });

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const body = input && typeof input === "object" ? input as Record<string, unknown> : {};

  const stageName = typeof body.stageName === "string" ? body.stageName.trim().slice(0, 80) : artist.stageName;
  const headline = typeof body.headline === "string" ? body.headline.trim().slice(0, 160) : artist.headline;
  const municipality = typeof body.municipality === "string" ? body.municipality.trim().slice(0, 100) : artist.municipality;
  const genre = typeof body.genre === "string" ? body.genre.trim().slice(0, 80) : artist.genre;
  const bio = typeof body.bio === "string" ? body.bio.trim().slice(0, 1200) : artist.bio;
  const rawLink = typeof body.link === "string" ? body.link.trim() : artist.link;
  const rawPhotoUrl = typeof body.photoUrl === "string" ? body.photoUrl.trim() : artist.photoUrl;
  const rawCoverUrl = typeof body.coverPhotoUrl === "string" ? body.coverPhotoUrl.trim() : artist.coverPhotoUrl;
  const link = safeHttpsUrl(rawLink);
  const photoUrl = safeHttpsUrl(rawPhotoUrl);
  const coverPhotoUrl = safeHttpsUrl(rawCoverUrl);
  const rawSocialLinks = body.socialLinks && typeof body.socialLinks === "object" ? body.socialLinks as Record<string, unknown> : artist.socialLinks;
  const socialLinks: Record<string, string> = {};
  for (const key of ["instagram", "facebook", "tiktok", "youtube", "x"]) {
    const raw = typeof rawSocialLinks?.[key] === "string" ? (rawSocialLinks[key] as string).trim() : "";
    const safe = safeHttpsUrl(raw);
    if (safe === null) return NextResponse.json({ error: "As redes sociais devem usar ligações HTTPS válidas." }, { status: 400 });
    if (safe) socialLinks[key] = safe;
  }

  if (!stageName) {
    return NextResponse.json({ error: "Indica o nome que deve aparecer no perfil." }, { status: 400 });
  }
  if (link === null) return NextResponse.json({ error: "A ligação do perfil deve começar por HTTPS." }, { status: 400 });
  if (photoUrl === null || coverPhotoUrl === null) {
    return NextResponse.json({ error: "As fotografias devem usar ligações HTTPS válidas." }, { status: 400 });
  }

  const updated = await db.transaction(async (tx) => {
    const previousNameMatches = stageName !== artist.stageName
      ? await tx.select({ id: artistApplications.id }).from(artistApplications)
          .where(and(
            eq(artistApplications.stageName, artist.stageName),
            eq(artistApplications.status, "approved"),
          ))
      : [];
    const legacyNameIsUnambiguous = previousNameMatches.length === 1 &&
      previousNameMatches[0].id === artist.applicationId;

    const [record] = await tx.update(artistApplications)
      .set({
        stageName,
        headline,
        municipality,
        genre,
        bio,
        link,
        photoUrl,
        coverPhotoUrl,
        socialLinks,
        updatedAt: new Date(),
      })
      .where(and(
        eq(artistApplications.id, artist.applicationId),
        eq(artistApplications.status, "approved"),
      ))
      .returning({
        id: artistApplications.id,
        stageName: artistApplications.stageName,
        headline: artistApplications.headline,
        municipality: artistApplications.municipality,
        genre: artistApplications.genre,
        bio: artistApplications.bio,
        link: artistApplications.link,
        photoUrl: artistApplications.photoUrl,
        coverPhotoUrl: artistApplications.coverPhotoUrl,
        socialLinks: artistApplications.socialLinks,
      });

    if (record && stageName !== artist.stageName) {
      // Older platform records stored an author's display name as text.
      // Keep those labels in sync while new community and media records resolve
      // the name through artistApplications at read time.
      await tx.update(platformPublications)
        .set({ author: stageName, updatedAt: new Date() })
        .where(eq(platformPublications.createdBy, artist.applicationId));
      if (legacyNameIsUnambiguous) {
        await tx.update(publishedContent)
          .set({ artist: stageName })
          .where(eq(publishedContent.artist, artist.stageName));
      }
    }
    return record;
  });

  if (!updated) return NextResponse.json({ error: "O perfil já não está disponível para edição." }, { status: 404 });
  return NextResponse.json({ ok: true, artist: updated });
}
