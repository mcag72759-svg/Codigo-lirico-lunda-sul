/* eslint-disable @next/next/no-img-element */
// Mostra o ficheiro de uma publicação conforme o tipo (imagem, vídeo, áudio ou PDF).
export function MediaView({ url, kind, title }: { url: string; kind: string; title?: string }) {
  if (kind === "imagem") {
    return <img className="media media-img" src={url} alt={title ?? "Imagem da publicação"} loading="lazy" />;
  }
  if (kind === "video") {
    return <video className="media media-video" src={url} controls playsInline preload="metadata" />;
  }
  if (kind === "audio") {
    return <audio className="media-audio" src={url} controls preload="none" />;
  }
  return (
    <a className="media-doc" href={url} target="_blank" rel="noopener noreferrer">
      Abrir documento (PDF)
    </a>
  );
}
