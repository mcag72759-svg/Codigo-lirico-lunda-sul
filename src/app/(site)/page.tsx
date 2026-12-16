import Link from "next/link";
import { Composer } from "@/components/composer";
import { PostCard } from "@/components/post-card";
import { getFeed, getFollowingFeed, getRecentFeed, getTrendingPosts } from "@/lib/queries/posts";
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

  const items = view === "seguindo" ? await getFollowingFeed(user.id, page)
    : view === "recentes" ? await getRecentFeed(user.id, page)
    : await getFeed(user.id, page);

  const me = { id: user.id, canModerate };

  return (
    <div className="home-feed">
      <header className="home-feed-heading">
        <h1>Início</h1>
      </header>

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

      <Composer
        userId={user.id}
        displayName={user.displayName}
        avatarUrl={user.avatarUrl}
      />

      <section className="feed-stream" aria-label={view === "para-ti" ? "Publicações recomendadas" : view === "seguindo" ? "Publicações de quem segues" : "Publicações recentes"}>
        {items.length === 0 ? (
          <p className="empty muted" role="status">Ainda não há publicações nesta vista.</p>
        ) : (
          items.map((post) => <PostCard key={post.id} post={post} me={me} />)
        )}
      </section>

      {items.length === PAGE_SIZE && (
        <Link
          href={"/?vista=" + view + "&pagina=" + (page + 1)}
          className="btn block"
        >
          Carregar mais
        </Link>
      )}
    </div>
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
