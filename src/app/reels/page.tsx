import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { BottomNav } from "@/components/bottom-nav";
import { ReelsFeed } from "@/components/reels-feed";
import { getCurrentUser } from "@/lib/auth/session";
import { getNavigationCounts } from "@/lib/queries/navigation";
import { getVideos } from "@/lib/queries/posts";

export const dynamic = "force-dynamic";

export default async function ReelsPage({
  searchParams,
}: {
  searchParams: Promise<{ feed?: string }>;
}) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  const followingOnly = params.feed === "following" && Boolean(user);
  const [nav, videos] = await Promise.all([
    user ? getNavigationCounts(user.id) : Promise.resolve({ unreadMessages: 0, unreadNotifications: 0 }),
    getVideos(user?.id ?? null, 0, followingOnly).catch(() => []),
  ]);

  return (
    <>
      <AppHeader user={user} unreadNotifications={nav.unreadNotifications} />
      <main className="reels-page">
        <header className="reels-heading">
          <div className="reels-heading-copy">
            <p className="eyebrow">Vídeos curtos · Comunidade criativa</p>
            <h1>Reels do Código Lírico</h1>
            <p className="muted small">Música, bastidores, poesia e descobertas da comunidade.</p>
          </div>
          <Link href="/#publicar" className="btn primary small">Publicar vídeo</Link>
        </header>
        <nav className="reels-tabs" aria-label="Escolher feed de vídeos">
          <Link href="/reels" className={!followingOnly ? "active" : ""}>Para ti</Link>
          {user
            ? <Link href="/reels?feed=following" className={followingOnly ? "active" : ""}>A seguir</Link>
            : <Link href="/entrar">Entrar para ver quem segues</Link>}
        </nav>
        {videos.length > 0
          ? <ReelsFeed posts={videos} user={user ? { id: user.id, username: user.username } : null} />
          : (
            <section className="card reels-empty">
              <div className="reels-empty-symbol">▶</div>
              <h2>{followingOnly ? "Ainda não há vídeos de quem segues" : "A próxima descoberta pode começar aqui"}</h2>
              <p className="muted">Publica vídeos de música, bastidores, dança, poesia e projectos criativos da Lunda Sul.</p>
              <Link href={user ? "/#publicar" : "/criar-conta"} className="btn primary">Partilhar primeiro vídeo</Link>
            </section>
          )}
      </main>
      {user &&       {user && <BottomNav
        unreadMessages={nav.unreadMessages}
        unreadNotifications={nav.unreadNotifications}
        username={user.username}
        displayName={user.displayName}
        avatarUrl={user.avatarUrl}
        accountType={user.accountType}
      />}}
    </>
  );
}
