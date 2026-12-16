import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { posts, users } from "@/db/schema";
import { isStoredMediaUrl } from "@/lib/media";
import { createMp3WithCover, safeMusicFilename } from "@/lib/music/id3";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
const MAX_COVER_BYTES = 10 * 1024 * 1024;

type RouteContext = { params: Promise<{ postId: string }> };

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  const { postId } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(postId)) {
    return Response.json({ error: "Música não encontrada." }, { status: 404 });
  }

  const [post] = await getDb()
    .select({
      title: posts.title,
      mediaUrl: posts.mediaUrl,
      mediaKind: posts.mediaKind,
      // Prefere a arte da faixa; usa a imagem pública do artista como fallback.
      coverUrl: sql<string | null>`coalesce(nullif(btrim(${posts.coverUrl}), ''), nullif(btrim(${users.avatarUrl}), ''))`,
      artistName: sql<string>`coalesce(nullif(btrim(${users.artisticName}), ''), ${users.displayName})`,
    })
    .from(posts)
    .innerJoin(users, eq(users.id, posts.authorId))
    .where(and(
      eq(posts.id, postId),
      eq(posts.kind, "musica"),
      eq(posts.mediaKind, "audio"),
      eq(posts.status, "publicado"),
      eq(users.status, "ativo"),
    ))
    .limit(1);

  if (!post || !post.mediaUrl || !post.coverUrl) {
    return Response.json({ error: "Esta música não tem uma capa disponível para descarregar." }, { status: 404 });
  }
  if (!isStoredMediaUrl(post.mediaUrl) || !isStoredMediaUrl(post.coverUrl)) {
    return Response.json({ error: "Ficheiro da música inválido." }, { status: 400 });
  }

  try {
    const [audioResponse, coverResponse] = await Promise.all([
      fetch(post.mediaUrl, { cache: "force-cache" }),
      fetch(post.coverUrl, { cache: "force-cache" }),
    ]);
    if (!audioResponse.ok || !coverResponse.ok) {
      return Response.json({ error: "Não foi possível obter os ficheiros originais." }, { status: 502 });
    }

    const audioMime = (audioResponse.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (audioMime !== "audio/mpeg") {
      return Response.json({
        error: "A capa incorporada no leitor requer um ficheiro MP3. Publica a música em formato MP3.",
      }, { status: 415 });
    }

    const coverMime = (coverResponse.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (coverMime !== "image/jpeg" && coverMime !== "image/png") {
      return Response.json({ error: "A capa tem de estar em JPG ou PNG." }, { status: 415 });
    }

    const [audioArray, coverArray] = await Promise.all([
      audioResponse.arrayBuffer(),
      coverResponse.arrayBuffer(),
    ]);
    const audio = Buffer.from(audioArray);
    const cover = Buffer.from(coverArray);

    if (audio.length === 0 || audio.length > MAX_AUDIO_BYTES) {
      return Response.json({ error: "O ficheiro de áudio ultrapassa o limite permitido." }, { status: 413 });
    }
    if (cover.length === 0 || cover.length > MAX_COVER_BYTES) {
      return Response.json({ error: "A imagem da capa ultrapassa o limite permitido." }, { status: 413 });
    }

    const title = post.title?.trim() || "Faixa de música";
    const artist = post.artistName?.trim() || "Artista independente";
    const file = createMp3WithCover(audio, cover, coverMime, {
      title,
      artist,
      album: "Código Lírico Lunda Sul",
    });
    const filename = safeMusicFilename(title, artist);
    return new Response(new Uint8Array(file), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(file.length),
        "Content-Disposition": `attachment; filename="musica.mp3"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return Response.json({ error: "Não foi possível preparar o MP3 com a capa incorporada." }, { status: 502 });
  }
}
