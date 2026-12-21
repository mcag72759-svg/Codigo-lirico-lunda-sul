import Link from "next/link";
import { Icon } from "@/components/icons";
import { getVideos } from "@/lib/queries/posts";
import { getViewer } from "@/lib/viewer";

const PAGE_SIZE = 10;

// Vídeos em ecrã inteiro, um de cada vez, com deslize vertical.
export const metadata = {
  title: "Vídeos",
  description: "Assiste a vídeos de músicos e criadores da Lunda Sul e de Angola.",
};

export default async function VideosPage({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
  const { user } = await getViewer();
  const { pagina } = await searchParams;
  const page = Math.max(0, Number.parseInt(pagina ?? "0", 10) || 0);
  const items = await getVideos(user?.id ?? null, page);

  return (
    <>
      <h1 className="sr-only">Vídeos</h1>
      <div className="reels">
        {items.length === 0 && <p className="empty">Ainda não há vídeos.</p>}
        {items.map((post) => (
          <section key={post.id} className="reel" aria-label={post.title ?? "Vídeo"}>
            {post.mediaUrl && post.mediaKind === "video" ? (
              <video src={post.mediaUrl} controls playsInline preload="metadata" />
            ) : (
              <div className="reel-link">
                {post.linkUrl ? (
                  <a className="link-card" href={post.linkUrl} target="_blank" rel="noopener noreferrer nofollow">
                    Abrir vídeo
                  </a>
                ) : (
                  <span>Sem ficheiro de vídeo</span>
                )}
              </div>
            )}

            <div className="reel-info">
              <strong>{post.author.displayName}</strong>
              {post.title && <div>{post.title}</div>}
              {post.body && <p className="small reel-meta">{post.body}</p>}
            </div>

            <div className="reel-actions">
              <Link href={`/publicacao/${post.id}`} className="icon-btn" aria-label="Ver comentários">
                <Icon name="message" />
              </Link>
              <span className="small">{post.reactionCount}</span>
            </div>
          </section>
        ))}
      </div>

      {items.length === PAGE_SIZE && (
        <Link href={`/videos?pagina=${page + 1}`} className="btn block">Mais vídeos</Link>
      )}
    </>
  );
}
