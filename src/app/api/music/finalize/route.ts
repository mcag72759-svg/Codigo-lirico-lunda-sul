import { del, put } from "@vercel/blob";
import NodeID3 from "node-id3";
import { createWriteStream, createReadStream } from "node:fs";
import { mkdtemp, rm, stat, open } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { getCurrentUser } from "@/lib/auth/session";
import { UPLOAD_RULES } from "@/lib/constants";
import { isStoredMediaUrl } from "@/lib/media";
import { isSameOrigin } from "@/lib/security/same-origin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_COVER_BYTES = 2 * 1024 * 1024;
const MAX_TEXT = 140;

type Payload = {
  sourceUrl?: unknown;
  coverUrl?: unknown;
  title?: unknown;
  artist?: unknown;
  album?: unknown;
  year?: unknown;
  genre?: unknown;
  track?: unknown;
};

function cleanText(value: unknown, max = MAX_TEXT): string {
  return typeof value === "string" ? value.trim().replace(/[\\u0000-\\u001f\\u007f]/g, "").slice(0, max) : "";
}

function safePathPart(value: string): string {
  return value.normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "musica";
}

function jpegDimensions(buffer: Buffer): { width: number; height: number } | null {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) { offset += 1; continue; }
    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    if (length < 2 || offset + 2 + length > buffer.length) return null;
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
      return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  return null;
}

function ownedBlobUrl(value: unknown, userId: string, folder: "sources" | "covers"): string | null {
  if (typeof value !== "string" || !isStoredMediaUrl(value)) return null;
  try {
    const url = new URL(value);
    return url.pathname.startsWith(`/${userId}/music/${folder}/`) ? value : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return Response.json({ error: "Origem não permitida." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Inicia sessão para preparar a música." }, { status: 401 });

  let body: Payload;
  try {
    body = await request.json() as Payload;
  } catch {
    return Response.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const sourceUrl = ownedBlobUrl(body.sourceUrl, user.id, "sources");
  const coverUrl = ownedBlobUrl(body.coverUrl, user.id, "covers");
  const title = cleanText(body.title);
  const artist = cleanText(body.artist, 80) || user.displayName;
  const album = cleanText(body.album, 80);
  const year = cleanText(body.year, 4);
  const genre = cleanText(body.genre, 40);
  const track = cleanText(body.track, 3);

  if (!sourceUrl || !coverUrl) return Response.json({ error: "Envia primeiro o MP3 e a capa." }, { status: 400 });
  if (!title) return Response.json({ error: "Indica o título da música." }, { status: 400 });
  if (year && !/^(19|20)\\d{2}$/.test(year)) return Response.json({ error: "O ano deve ter quatro algarismos." }, { status: 400 });
  if (track && (!/^\\d{1,3}$/.test(track) || Number(track) < 1)) {
    return Response.json({ error: "A faixa deve ser um número entre 1 e 999." }, { status: 400 });
  }

  let tempDirectory = "";
  try {
    const [audioResponse, coverResponse] = await Promise.all([fetch(sourceUrl), fetch(coverUrl)]);
    if (!audioResponse.ok || !audioResponse.body || !coverResponse.ok) {
      throw new Error("Não foi possível ler os ficheiros enviados.");
    }

    const sourceLength = Number(audioResponse.headers.get("content-length") ?? 0);
    const coverLength = Number(coverResponse.headers.get("content-length") ?? 0);
    if (sourceLength > UPLOAD_RULES.audio.maxBytes) throw new Error("O MP3 ultrapassa o limite de 50 MB.");
    if (coverLength > MAX_COVER_BYTES) throw new Error("A capa final ultrapassa o limite permitido.");
    if (audioResponse.headers.get("content-type")?.split(";")[0] !== "audio/mpeg") throw new Error("O ficheiro enviado não é MP3.");
    if (coverResponse.headers.get("content-type")?.split(";")[0] !== "image/jpeg") throw new Error("A capa tem de estar em JPEG.");

    const coverArray = await coverResponse.arrayBuffer();
    if (coverArray.byteLength > MAX_COVER_BYTES) throw new Error("A capa final ultrapassa o limite permitido.");
    const coverBuffer = Buffer.from(coverArray);
    const dimensions = jpegDimensions(coverBuffer);
    if (!dimensions || dimensions.width !== 600 || dimensions.height !== 600) {
      throw new Error("A capa final tem de ser JPEG quadrado de 600 × 600 px.");
    }

    // O MP3 é descarregado por stream para disco temporário; não é carregado inteiro na memória.
    tempDirectory = await mkdtemp(join(tmpdir(), "clls-music-"));
    const audioPath = join(tempDirectory, "track.mp3");
    let receivedBytes = 0;
    const sizeGuard = new Transform({
      transform(chunk: Buffer, _encoding, callback) {
        receivedBytes += chunk.length;
        if (receivedBytes > UPLOAD_RULES.audio.maxBytes) {
          callback(new Error("O MP3 ultrapassa o limite de 50 MB."));
          return;
        }
        callback(null, chunk);
      },
    });
    await pipeline(
      Readable.fromWeb(audioResponse.body as import("node:stream/web").ReadableStream),
      sizeGuard,
      createWriteStream(audioPath, { flags: "wx" }),
    );
    if (receivedBytes < 4) throw new Error("O ficheiro MP3 está vazio ou incompleto.");

    const handle = await open(audioPath, "r");
    try {
      const signature = Buffer.alloc(4);
      await handle.read(signature, 0, 4, 0);
      const hasId3Header = signature.subarray(0, 3).toString("ascii") === "ID3";
      const hasMpegFrame = signature[0] === 0xff && (signature[1] & 0xe0) === 0xe0;
      if (!hasId3Header && !hasMpegFrame) throw new Error("O conteúdo do ficheiro não parece ser um MP3 válido.");
    } finally {
      await handle.close();
    }

    const tags = {
      title,
      artist,
      ...(album ? { album } : {}),
      ...(year ? { year } : {}),
      ...(genre ? { genre } : {}),
      ...(track ? { trackNumber: track } : {}),
      image: {
        mime: "image/jpeg",
        type: { id: 3 },
        description: "Capa frontal",
        imageBuffer: coverBuffer,
      },
    };

    const tagResult = NodeID3.write(tags, audioPath);
    if (tagResult !== true) {
      throw new Error(tagResult instanceof Error ? tagResult.message : "Não foi possível gravar as etiquetas ID3.");
    }

    const finalPath = `${user.id}/music/final/${crypto.randomUUID()}-${safePathPart(title)}-${safePathPart(artist)}.mp3`;
    const finalBlob = await put(finalPath, Readable.toWeb(createReadStream(audioPath)) as unknown as ReadableStream<Uint8Array>, {
      access: "public",
      contentType: "audio/mpeg",
      addRandomSuffix: false,
      cacheControlMaxAge: 31_536_000,
      multipart: receivedBytes > 20 * 1024 * 1024,
    });

    await del(sourceUrl).catch(() => undefined);
    const finalSize = (await stat(audioPath)).size;
    return Response.json({ audioUrl: finalBlob.url, coverUrl, size: finalSize });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível preparar esta música.";
    return Response.json({ error: message }, { status: 422 });
  } finally {
    if (tempDirectory) await rm(tempDirectory, { recursive: true, force: true }).catch(() => undefined);
  }
}
