"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

// Renderiza o anexo no formato correcto. O áudio usa capa e download directo do Blob.
export function MediaView({
  url,
  kind,
  title,
  coverUrl,
  posterUrl,
  artistName,
  postId,
}: {
  url: string;
  kind: string;
  title?: string;
  coverUrl?: string | null;
  posterUrl?: string | null;
  artistName?: string;
  postId?: string;
}) {
  const [dataSaver, setDataSaver] = useState(false);

  useEffect(() => {
    const update = () => setDataSaver(window.localStorage.getItem("clls-data-saver") === "1");
    update();
    window.addEventListener("clls-data-saver", update);
    return () => window.removeEventListener("clls-data-saver", update);
  }, []);

  if (kind === "imagem") {
    return <Image className="media media-img" src={url} alt={title ?? "Imagem da publicação"} width={1200} height={900} sizes="(max-width: 680px) 100vw, 640px" quality={dataSaver ? 45 : 75} />;
  }
  if (kind === "video") {
    return <video className="media media-video" src={url} poster={posterUrl ?? undefined} controls playsInline preload={dataSaver ? "none" : "metadata"} />;
  }
  if (kind === "audio") {
    const downloadUrl = postId ? `/api/music/${postId}/download` : undefined;
    return (
      <section className="audio-player" aria-label="Leitor de música">
        <div className="audio-player-head">
          {coverUrl ? (
            <Image className="audio-player-cover" src={coverUrl} alt={title ? `Capa de ${title}` : "Capa da música"} width={96} height={96} sizes="96px" quality={dataSaver ? 45 : 75} />
          ) : (
            <div className="audio-player-cover audio-player-cover-empty" aria-hidden="true">♫</div>
          )}
          <div className="audio-player-copy">
            <strong>{title || "Faixa de áudio"}</strong>
            {artistName && <span>{artistName}</span>}
            {downloadUrl && coverUrl && (
              <a className="audio-download" href={downloadUrl} download>
                <span aria-hidden="true">↓</span>
                Descarregar MP3 com capa
              </a>
            )}
          </div>
        </div>
        <audio className="media-audio" src={url} controls preload="none">
          O teu navegador não suporta reprodução de áudio.
        </audio>
      </section>
    );
  }
  return (
    <a className="media-doc" href={url} target="_blank" rel="noopener noreferrer">
      Abrir documento (PDF)
    </a>
  );
}
