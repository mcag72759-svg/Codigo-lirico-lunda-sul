import { and, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { posts, users } from "@/db/schema";
import { isStoredMediaUrl } from "@/lib/media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function filenamePart(value: string): string {
  return value.normalize("NFC")
    .replace(/[\u0000-\u001f\u007f\/\\<>:"|?*]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100) || "Música";
}

function asciiFallback(value: string): string {
  return value.normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-zA-Z0-9 ._-]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/"/g, "'");
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return new Response("Música não encontrada.", { status: 404 });
  }
  const [post] = await getDb()
    .select({
      title: posts.title,
      mediaUrl: posts.mediaUrl,
      mediaKind: posts.mediaKind,
      kind: posts.kind,
      status: posts.status,
      artist: users.displayName,
    })
    .from(posts)
    .innerJoin(users, eq(users.id, posts.authorId))
    .where(and(eq(posts.id, id), eq(posts.status, "publicado"), eq(posts.kind, "musica"), eq(users.status, "ativo")))
    .limit(1);

  if (!post || post.mediaKind !== "audio" || !post.mediaUrl || !isStoredMediaUrl(post.mediaUrl)) {
    return new Response("Música não encontrada.", { status: 404 });
  }

  const upstream = await fetch(post.mediaUrl);
  if (!upstream.ok || !upstream.body) return new Response("Ficheiro indisponível.", { status: 502 });

  const filename = `${filenamePart(post.title ?? "Música")} - ${filenamePart(post.artist)}.mp3`;
  const fallback = asciiFallback(filename);
  const encoded = encodeURIComponent(filename).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  const headers = new Headers({
    "Content-Type": "audio/mpeg",
    "Content-Disposition": `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`,
    "Cache-Control": "public, max-age=3600",
    "X-Content-Type-Options": "nosniff",
  });
  const length = upstream.headers.get("content-length");
  if (length) headers.set("Content-Length", length);

  return new Response(upstream.body, { status: 200, headers });
}
