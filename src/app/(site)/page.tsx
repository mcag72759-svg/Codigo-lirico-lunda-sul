import Link from "next/link";
import { Suspense } from "react";
import { Composer } from "@/components/composer";
import { Icon } from "@/components/icons";
import { PeopleList } from "@/components/people-list";
import { PostCard } from "@/components/post-card";
import { StoriesViewer } from "@/components/stories-viewer";
import { getFeed, getFollowingFeed, getRecentFeed, getTrendingPosts } from "@/lib/queries/posts";
import { getSuggestions } from "@/lib/queries/people";
import { getStoriesForViewer, type StoryItem } from "@/lib/queries/stories";
import { getViewer } from "@/lib/viewer";

const PAGE_SIZE = 20;
type FeedView = "para-ti" | "seguindo" | "recentes";

const FEED_TABS: { id: FeedView; label: string }[] = [
  { id: "para-ti", label: "Para ti" },
  { id: "seguindo", label: "A seguir" },
  { id: "recentes", label: "Recentes" },
];

const RAIL_LINKS = [
  { href: "/", label: "Início", icon: "home" as const },
  { href: "/pessoas", label: "Artistas e criadores", icon: "users" as const },
  { href: "/reels", label: "Vídeos e actuações", icon: "play" as const },
  { href: "/mensagens", label: "Mensagens", icon: "message" as const },
  { href: "/oportunidades", label: "Oportunidades", icon: "calendar" as const },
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
    <div className="home-workspace">
      <aside className="home-left-rail" aria-label="Navegação da comunidade">
        <nav className="card home-rail-card">
          <p className="eyebrow">Comunidade</p>
          {RAIL_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={"home-rail-link" + (item.href === "/" ? " active" : "")}
              aria-current={item.href === "/" ? "page" : undefined}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
            </Link>
          ))}
          <Link href="#publicar" className="home-rail-publish">
            <Icon name="plus" size={18} />
            Criar publicação
          </Link>
        </nav>
        <section className="home-rail-note">
          <span className="eyebrow">Código Lírico</span>
          <strong>Da Lunda Sul para o mundo.</strong>
          <p>Um espaço para música, cultura, colaboração e novos talentos.</p>
        </section>
      </aside>

      <section className="home-main-column" aria-label="Feed da comunidade">
        <section className="page-heading home-heading">
          <div>
            <p className="eyebrow">Comunidade artística</p>
            <h1>Início</h1>
            <p className="muted small">Acompanha artistas, partilha trabalhos e descobre o que está a acontecer.</p>
          </div>
          <Link href="/notificacoes" className="home-notifications-link">
            <Icon name="bell" size={18} />
            Notificações
          </Link>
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
          <Suspense fallback={<p className="muted small">A carregar histórias…</p>}>
            <StoriesSection
              userId={user.id}
              displayName={user.displayName}
              avatarUrl={user.avatarUrl}
            />
          </Suspense>
        </section>

        <Composer
          userId={user.id}
          displayName={user.displayName}
          avatarUrl={user.avatarUrl}
        />

        <section className="feed-stream" aria-label={view === "para-ti" ? "Publicações recomendadas" : view === "seguindo" ? "Publicações de quem segues" : "Publicações recentes"}>
          {items.length === 0 && (
            <section className="card empty-feed">
              <div className="empty-feed-symbol">
                <Icon name={view === "seguindo" ? "users" : "home"} size={27} />
              </div>
              <div className="empty-feed-copy">
                <p className="eyebrow">O teu espaço na comunidade</p>
                <h2>{view === "seguindo" ? "Ainda não segues artistas." : "O teu feed está pronto para ganhar vida."}</h2>
                <p className="muted">
                  {view === "seguindo"
                    ? "Encontra músicos, beatmakers e criadores para acompanhares as novidades."
                    : "Segue criadores e partilha o teu trabalho. As publicações reais da comunidade vão aparecer aqui."}
                </p>
              </div>
              <div className="empty-feed-actions">
                <Link href="/pessoas" className="btn primary">
                  <Icon name="users" size={17} />
                  Descobrir artistas
                </Link>
                <Link href="/reels" className="btn">
                  <Icon name="play" size={17} />
                  Explorar vídeos
                </Link>
                <Link href="/oportunidades" className="btn">
                  <Icon name="calendar" size={17} />
                  Ver oportunidades
                </Link>
              </div>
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
      </section>

      <aside className="home-right-rail" aria-label="Descobrir na comunidade">
        <section className="card home-side-card">
          <div className="home-side-heading">
            <div>
              <p className="eyebrow">Novas ligações</p>
              <h2>Artistas para conhecer</h2>
            </div>
            <Link href="/pessoas">Ver todos</Link>
          </div>
          <Suspense fallback={<p className="muted small home-no-suggestions">A procurar artistas…</p>}>
            <ArtistSuggestions userId={user.id} />
          </Suspense>
        </section>

        <section className="card home-side-card home-explore-card">
          <p className="eyebrow">Explorar</p>
          <h2>Mais da comunidade</h2>
          <Link href="/pessoas"><Icon name="users" size={18} />Músicos e produtores</Link>
          <Link href="/reels"><Icon name="play" size={18} />Vídeos e actuações</Link>
          <Link href="/oportunidades"><Icon name="calendar" size={18} />Eventos e oportunidades</Link>
        </section>

        <section className="home-rail-note home-rail-note-secondary">
          <strong>Uma comunidade para criar em conjunto.</strong>
          <p>Descobre colaboradores, divulga o teu trabalho e acompanha a cena artística angolana.</p>
        </section>
      </aside>
    </div>
  );
}

async function StoriesSection({ userId, displayName, avatarUrl }: {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
}) {
  let stories: StoryItem[];
  try {
    stories = await getStoriesForViewer(userId);
  } catch {
    return <p className="muted small">As histórias não estão disponíveis neste momento.</p>;
  }

  return (
    <StoriesViewer
      stories={stories}
      currentUserId={userId}
      currentUserName={displayName}
      currentUserAvatar={avatarUrl}
    />
  );
}

async function ArtistSuggestions({ userId }: { userId: string }) {
  const suggestions = await getSuggestions(userId, 4).catch(() => []);
  return suggestions.length > 0 ? (
    <PeopleList items={suggestions} />
  ) : (
    <p className="muted small home-no-suggestions">
      As sugestões de perfis activos vão aparecer aqui. Explora a comunidade e encontra novos criadores.
    </p>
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
