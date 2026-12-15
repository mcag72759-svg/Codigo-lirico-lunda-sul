/* eslint-disable @next/next/no-img-element */
import { MusicPlayer } from "@/components/music-player";

// Mostra ficheiros com controlos próprios, sem o leitor nativo do navegador para música.
export function MediaView({
  url,
  kind,
  title,
  artist,
  coverUrl,
  postId,
}: {
  url: string;
  kind: string;
  title?: string;
  artist?: string;
  coverUrl?: string | null;
  postId?: string;
}) {
  if (kind === "imagem") {
    return <img className="media media-img" src={url} alt={title ?? "Imagem da publicação"} loading="lazy" />;
  }
  if (kind === "video") {
    return <video className="media media-video" src={url} controls playsInline preload="metadata" />;
  }
  if (kind === "audio") {
    const downloadUrl = postId ? `/api/music/download/${postId}` : url;
    return (
      <MusicPlayer
        url={url}
        title={title}
        artist={artist}
        coverUrl={coverUrl}
        downloadUrl={downloadUrl}
      />
    );
  }
  return (
    <a className="media-doc" href={url} target="_blank" rel="noopener noreferrer">
      Abrir documento (PDF)
    </a>
  );
}
