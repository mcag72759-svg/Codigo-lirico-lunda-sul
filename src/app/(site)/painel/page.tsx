import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";
import { POST_KIND_LABELS, type PostKind } from "@/lib/constants";
import { formatCount, timeAgo } from "@/lib/format";
import { getCreatorStats } from "@/lib/queries/people";
import { getAuthorPosts } from "@/lib/queries/posts";

export const metadata = {
  title: "Painel profissional",
  robots: { index: false, follow: false },
};

export default async function PainelPage() {
  const user = await requireUser();
  const [stats, recent] = await Promise.all([getCreatorStats(user.id), getAuthorPosts(user.id, user.id, 0)]);

  const tiles: { label: string; value: number }[] = [
    { label: "Publicações", value: stats.publicadas },
    { label: "Seguidores", value: stats.seguidores },
    { label: "Reações (30 dias)", value: stats.reacoes30 },
    { label: "Comentários (30 dias)", value: stats.comentarios30 },
    { label: "Visualizações (30 dias)", value: stats.visualizacoes30 },
  ];

  return (
    <>
      <h1>Painel do criador</h1>

      <div className="stat-grid">
        {tiles.map((tile) => (
          <div key={tile.label} className="stat-tile">
            <strong>{formatCount(tile.value)}</strong>
            <span>{tile.label}</span>
          </div>
        ))}
      </div>

      <h2>Publicações recentes</h2>
      {recent.length === 0 && <p className="empty">Publique para ver estatísticas aqui.</p>}
      <ul className="list">
        {recent.map((post) => (
          <li key={post.id}>
            <Link href={`/publicacao/${post.id}`} className="list-item">
              <div className="grow">
                <strong className="truncate">
                  {post.title ?? (post.body.slice(0, 60) || POST_KIND_LABELS[post.kind as PostKind])}
                </strong>
                <div className="small muted">
                  {timeAgo(post.createdAt)} · {post.reactionCount} reações · {post.commentCount} comentários
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
