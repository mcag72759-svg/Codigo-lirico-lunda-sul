import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { BottomNav } from "@/components/bottom-nav";
import { getCurrentUser } from "@/lib/auth/session";
import { getCreatorAnalytics, type CreatorAnalytics } from "@/lib/queries/creator-analytics";
import { getNavigationCounts } from "@/lib/queries/navigation";
import { formatCount, timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

function Metric({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <article className="studio-metric">
      <span className="muted small">{label}</span>
      <strong>{formatCount(value)}</strong>
      <span className="muted tiny">{note}</span>
    </article>
  );
}

export default async function CreatorStudioPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");

  const [nav, loaded] = await Promise.all([
    getNavigationCounts(user.id),
    getCreatorAnalytics(user.id).then((data) => ({ data, ready: true })).catch(() => ({ data: null as CreatorAnalytics | null, ready: false })),
  ]);

  return (
    <>
      <AppHeader user={user} unreadNotifications={nav.unreadNotifications} />
      <main className="container page social-page creator-studio">
        <header className="social-page-heading">
          <p className="eyebrow">Espaço profissional</p>
          <h1>Estúdio do Criador</h1>
          <p className="muted">Acompanha o alcance do teu trabalho e decide o que publicar a seguir.</p>
        </header>

        {loaded.ready && loaded.data ? (
          <>
            <p className="studio-period muted small">Resumo dos últimos 30 dias · apenas os teus conteúdos</p>
            <section className="studio-metrics">
              <Metric label="Publicações" value={loaded.data.postsLast30Days} note="novas publicações" />
              <Metric label="Visualizações" value={loaded.data.viewsLast30Days} note="dias contabilizados" />
              <Metric label="Reacções" value={loaded.data.reactionsLast30Days} note="interacções" />
              <Metric label="Comentários" value={loaded.data.commentsLast30Days} note="conversas" />
              <Metric label="Reposts" value={loaded.data.repostsLast30Days} note="partilhas pela comunidade" />
            </section>

            <section className="card stack">
              <div className="row between">
                <h2>Conteúdos com mais visualizações</h2>
                <span className="muted small">Últimos 30 dias</span>
              </div>
              {loaded.data.topPosts.length === 0 ? (
                <p className="muted">Quando publicares, as métricas vão aparecer aqui.</p>
              ) : loaded.data.topPosts.map((post, index) => (
                <article className="studio-post-row" key={post.id}>
                  <span className="studio-rank">{index + 1}</span>
                  <div className="grow">
                    <Link href={`/publicacao/${post.id}`} className="author">{post.title || post.kind}</Link>
                    <p className="muted small">{timeAgo(post.createdAt)} · {post.reactions} reacções · {post.comments} comentários · {post.reposts} reposts</p>
                  </div>
                  <strong>{formatCount(post.views)}</strong>
                </article>
              ))}
            </section>
          </>
        ) : (
          <section className="card">
            <h2>Métricas em preparação</h2>
            <p className="muted">Não foi possível ler todas as métricas. Confirma se as migrações sociais estão aplicadas e tenta novamente.</p>
          </section>
        )}

        <section className="studio-tools">
          <Link href="/reels" className="card studio-tool">
            <strong>Reels</strong><span className="muted small">Descobre o que a comunidade está a publicar.</span>
          </Link>
          <Link href="/historias" className="card studio-tool">
            <strong>Histórias</strong><span className="muted small">Partilha bastidores durante 24 horas.</span>
          </Link>
          <Link href="/pesquisa" className="card studio-tool">
            <strong>Descoberta</strong><span className="muted small">Pesquisa artistas, publicações e hashtags.</span>
          </Link>
        </section>
      </main>
      <BottomNav
        unreadMessages={nav.unreadMessages}
        unreadNotifications={nav.unreadNotifications}
        username={user.username}
        displayName={user.displayName}
        avatarUrl={user.avatarUrl}
        accountType={user.accountType}
      />
    </>
  );
}
