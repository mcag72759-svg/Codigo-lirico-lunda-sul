import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { BottomNav } from "@/components/bottom-nav";
import { StoriesViewer } from "@/components/stories-viewer";
import { StoryComposer } from "@/components/story-composer";
import { getCurrentUser } from "@/lib/auth/session";
import { getStoriesForViewer, type StoryItem } from "@/lib/queries/stories";
import { getNavigationCounts } from "@/lib/queries/navigation";

export const dynamic = "force-dynamic";

export default async function StoriesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");

  const [nav, loaded] = await Promise.all([
    getNavigationCounts(user.id),
    getStoriesForViewer(user.id).then((items) => ({ items, ready: true })).catch(() => ({ items: [] as StoryItem[], ready: false })),
  ]);

  return (
    <>
      <AppHeader user={user} unreadNotifications={nav.unreadNotifications} />
      <main className="container page social-page">
        <header className="social-page-heading">
          <p className="eyebrow">Momentos que desaparecem</p>
          <h1>Histórias</h1>
          <p className="muted">Partilha bastidores, pequenos momentos e novidades com quem te segue.</p>
        </header>

        {loaded.ready ? (
          <>
            <StoryComposer userId={user.id} />
            <StoriesViewer stories={loaded.items} currentUserId={user.id} currentUserName={user.displayName} currentUserAvatar={user.avatarUrl} />
          </>
        ) : (
          <section className="card">
            <h2>Histórias em activação</h2>
            <p className="muted">A estrutura de histórias está pronta no código. A base de dados ainda precisa de receber a migração social antes de poderes publicar aqui.</p>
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
