import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { logoutAction } from "@/app/actions/auth";
import { AppHeader } from "@/components/app-header";
import { BottomNav } from "@/components/bottom-nav";
import { NotificationSound } from "@/components/notification-sound";
import { ScrollAwareShell } from "@/components/scroll-aware-shell";
import { getNotificationPreferences, getUnreadMessageCount, getUnreadNotificationCount } from "@/lib/queries/inbox";
import { getSiteMode } from "@/lib/site-mode";
import { getViewer } from "@/lib/viewer";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  // The site-mode lookup is independent of the session lookup; do not serialize them.
  const [viewer, mode] = await Promise.all([getViewer(), getSiteMode()]);
  const user = viewer.user;

  if (mode === "manutencao" && !viewer.canSite) {
    return (
      <ScrollAwareShell header={<AppHeader user={user} unreadNotifications={0} />}>
        <main className="maintenance">
          <section className="card stack" style={{ maxWidth: 420 }}>
            <h1>Estamos em manutenção</h1>
            <p className="muted">O Código Lírico está temporariamente indisponível. Voltamos em breve.</p>
            <div className="row">
              <Link href="/entrar" className="btn primary">Entrar</Link>
              {user && (
                <form action={logoutAction}>
                  <button type="submit" className="btn">Terminar sessão</button>
                </form>
              )}
            </div>
          </section>
        </main>
      </ScrollAwareShell>
    );
  }

  return (
    <ScrollAwareShell
      header={
        <Suspense fallback={<AppHeader user={user} unreadNotifications={0} />}>
          <HeaderWithNotifications user={user} />
        </Suspense>
      }
      footer={
        user ? (
          <Suspense fallback={<BottomNav unreadMessages={0} profileHref={"/perfil/" + user.username} />}>
            <FooterWithMessages userId={user.id} username={user.username} />
          </Suspense>
        ) : null
      }
    >
      {user && (
        <Suspense fallback={null}>
          <NotificationSoundWithPreferences userId={user.id} />
        </Suspense>
      )}
      <main className="container page">{children}</main>
    </ScrollAwareShell>
  );
}

async function HeaderWithNotifications({ user }: { user: Awaited<ReturnType<typeof getViewer>>["user"] }) {
  const unreadNotifications = user ? await getUnreadNotificationCount(user.id) : 0;
  return <AppHeader user={user} unreadNotifications={unreadNotifications} />;
}

async function FooterWithMessages({ userId, username }: { userId: string; username: string }) {
  const unreadMessages = await getUnreadMessageCount(userId);
  return <BottomNav unreadMessages={unreadMessages} profileHref={"/perfil/" + username} />;
}

async function NotificationSoundWithPreferences({ userId }: { userId: string }) {
  const preferences = await getNotificationPreferences(userId);
  return <NotificationSound soundEnabled={Boolean(preferences.soundEnabled)} />;
}
