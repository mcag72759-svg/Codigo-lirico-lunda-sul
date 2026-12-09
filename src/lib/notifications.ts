import "server-only";
import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { artistApplications, artistNotifications } from "@/lib/db/schema";

type NewContentNotice = { contentId: string; title: string; type: string; href?: string };

const LABELS: Record<string, string> = {
  music: "Música nova", video: "Vídeo novo", podcast: "Podcast novo", message: "Nova mensagem",
  article: "Artigo novo", announcement: "Novo comunicado", event: "Novo evento",
  opportunity: "Nova oportunidade", poetry: "Nova poesia", gallery: "Nova galeria",
};

export async function notifyArtist(recipientId: string, content: NewContentNotice) {
  if (!recipientId || recipientId.length > 120) return false;
  const title = LABELS[content.type] ?? content.type;
  await db.insert(artistNotifications).values({
    id: randomUUID(),
    recipientId,
    contentId: content.contentId,
    title,
    body: content.title.trim().slice(0, 240),
    href: content.href || "/comunidade",
    createdAt: new Date(),
    readAt: null,
  }).onConflictDoNothing();
  return true;
}

export async function notifyRegisteredArtists(content: NewContentNotice) {
  const recipients = await db.select({ id: artistApplications.id })
    .from(artistApplications)
    .where(inArray(artistApplications.status, ["pending", "approved"]));
  if (!recipients.length) return 0;

  const title = LABELS[content.type] ?? "Novo conteúdo no Código Lírico";
  const body = content.title.trim().slice(0, 240);
  const now = new Date();
  await db.insert(artistNotifications).values(recipients.map((artist) => ({
    id: randomUUID(),
    recipientId: artist.id,
    contentId: content.contentId,
    title,
    body,
    href: content.href || "/downloads",
    createdAt: now,
    readAt: null,
  }))).onConflictDoNothing();
  return recipients.length;
}
