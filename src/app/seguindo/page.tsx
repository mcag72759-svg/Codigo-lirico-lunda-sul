import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { BottomNav } from "@/components/bottom-nav";
import { PostCard } from "@/components/post-card";
import { getCurrentUser } from "@/lib/auth/session";
import { getFollowingFeed } from "@/lib/queries/posts";
import { getNavigationCounts } from "@/lib/queries/navigation";

export const dynamic = "force-dynamic";

export default async function FollowingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");

  const [nav, posts] = await Promise.all([
    getNavigationCounts(user.id),
    getFollowingFeed(user.id, 0),
  ]);

  return (
    <>
      <AppHeader user={user} unreadNotifications={nav.unreadNotifications} />
      <main className="container page social-page">
        <header className="social-page-heading">
          <p className="eyebrow">A tua rede</p>
          <h1>A seguir</h1>
          <p className="muted">Publicações recentes de artistas e criadores que escolheste acompanhar.</p>
        </header>
        {posts.length > 0 ? (
          <section className="stack" aria-label="Publicações de quem segues">
            {posts.map((post) => <PostCard key={post.id} post={post} me={{ id: user.id, canModerate: false }} />)}
          </section>
        ) : (
          <section className="card empty-state">
            <h2>O teu feed começa com uma boa descoberta</h2>
            <p className="muted">Segue músicos, beatmakers e criadores para veres as novas publicações deles aqui.</p>
            <Link className="btn primary" href="/pessoas">Descobrir pessoas</Link>
          </section>
        )}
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
