import type { MediaKind } from "@/lib/constants";

// Só aceita ficheiros guardados no Vercel Blob (evita que publicações apontem para sites externos).
export function isStoredMediaUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}

// Tipo de ficheiro esperado por cada tipo de publicação que exige média.
export const REQUIRED_MEDIA_BY_KIND: Partial<Record<string, MediaKind>> = {
  video: "video",
  musica: "audio",
  foto: "imagem",
};

export function mediaKindFromMime(mime: string): MediaKind | null {
  if (mime.startsWith("image/")) return "imagem";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (mime === "application/pdf") return "documento";
  return null;
}
