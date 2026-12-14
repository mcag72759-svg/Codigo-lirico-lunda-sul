import Link from "next/link";
import { Composer } from "@/components/composer";
import { PostCard } from "@/components/post-card";
import { StoriesViewer } from "@/components/stories-viewer";
import { getFeed, getFollowingFeed, getRecentFeed, getTrendingPosts } from "@/lib/queries/posts";
import { getStoriesForViewer, type StoryItem } from "@/lib/queries/stories";
import { getViewer } from "@/lib/viewer";

const PAGE_SIZE = 20;
type FeedView = "para-ti" | "seguindo" | "recentes";

const FEED_TABS: { id: FeedView; label: string }[] = [
  { id: "para-ti", label: "Para ti" },
  { id: "seguindo", label: "A seguir" },
  { id: "recentes", label: "Recentes" },
];

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; vista?: string }>;
}) {
  const { user, canModerate } = await getViewer();
  if (!user) return <Landing />;

  const params = await searchParams;
  const page = Math.max(0, Number.parseInt(params.pagina ?? "0", 10) || 0);
  const view: FeedView = params.vista === "seguindo" || params.vista === "recentes"
    ? params.vista
    : "para-ti";

  const [items, storyResult] = await Promise.all([
    view === "seguindo" ? getFollowingFeed(user.id, page)
      : view === "recentes" ? getRecentFeed(user.id, page)
      : getFeed(user.id, page),
    getStoriesForViewer(user.id)
      .then((stories) => ({ stories, ready: true }))
      .catch(() => ({ stories: [] as StoryItem[], ready: false })),
  ]);

  const me = { id: user.id, canModerate };

  return (
    <>
      <section className="page-heading home-heading">
        <div>
          <h1>Início</h1>
          <p className="muted small">A comunidade artística da Lunda Sul e de Angola.</p>
        </div>
        <Link href="/notificacoes" className="home-notifications-link">Notificações</Link>
      </section>

      <nav className="feed-tabs" aria-label="Separadores do Início">
        {FEED_TABS.map((tab) => (
          <Link
            key={tab.id}
            href={tab.id === "para-ti" ? "/" : "/?vista=" + tab.id}
            className={"feed-tab" + (view === tab.id ? " active" : "")}
            aria-current={view === tab.id ? "page" : undefined}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      <section className="home-stories-section" aria-label="Histórias">
        {storyResult.ready ? (
          <StoriesViewer
            stories={storyResult.stories}
            currentUserId={user.id}
            currentUserName={user.displayName}
            currentUserAvatar={user.avatarUrl}
          />
        ) : (
          <p className="muted small">As histórias não estão disponíveis neste momento.</p>
        )}
      </section>

      <Composer
        userId={user.id}
        displayName={user.displayName}
        avatarUrl={user.avatarUrl}
      />

      <section className="feed-stream" aria-label={view === "para-ti" ? "Publicações recomendadas" : view === "seguindo" ? "Publicações de quem segues" : "Publicações recentes"}>
        {items.length === 0 && (
          <section className="card empty-feed">
            <h2>{view === "seguindo" ? "Ainda não segues artistas" : "O teu Início está a começar"}</h2>
            <p className="muted">
              {view === "seguindo"
                ? "Descobre músicos, beatmakers e produtores e acompanha as novidades deles."
                : "Quando a comunidade publicar, as novidades vão aparecer aqui. Também podes descobrir novos criadores."}
            </p>
            <Link href="/pessoas" className="btn primary">Descobrir artistas</Link>
          </section>
        )}

        {items.map((post) => <PostCard key={post.id} post={post} me={me} />)}
      </section>

      {items.length === PAGE_SIZE && (
        <Link
          href={"/?vista=" + view + "&pagina=" + (page + 1)}
          className="btn block"
        >
          Ver mais publicações
        </Link>
      )}
    </>
  );
}

async function Landing() {
  const trending = await getTrendingPosts(null, 5);

  return (
    <>
      <section className="landing">
        <h1 className="hero-title">Código Lírico</h1>
        <p className="muted">
          A rede social dos artistas da Lunda Sul e de Angola. Partilhe música, poesia, vídeos e oportunidades
          num só lugar.
        </p>
        <div className="row">
          <Link href="/criar-conta" className="btn primary">Criar conta</Link>
          <Link href="/entrar" className="btn">Entrar</Link>
        </div>
      </section>

      <h2>Em destaque</h2>
      {trending.length === 0 && <p className="empty">Ainda sem publicações em destaque.</p>}
      {trending.map((post) => <PostCard key={post.id} post={post} me={null} />)}
    </>
  );
}
