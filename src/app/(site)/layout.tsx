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
          <Suspense fallback={
            <BottomNav
              unreadMessages={0}
              unreadNotifications={0}
              username={user.username}
              displayName={user.displayName}
              avatarUrl={user.avatarUrl}
              accountType={user.accountType}
            />
          }>
            <FooterWithMessages user={user} />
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

async function FooterWithMessages({ user }: {
  user: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
    accountType: string;
  };
}) {
  const [unreadMessages, unreadNotifications] = await Promise.all([
    getUnreadMessageCount(user.id),
    getUnreadNotificationCount(user.id),
  ]);
  return (
    <BottomNav
      unreadMessages={unreadMessages}
      unreadNotifications={unreadNotifications}
      username={user.username}
      displayName={user.displayName}
      avatarUrl={user.avatarUrl}
      accountType={user.accountType}
    />
  );
}

async function NotificationSoundWithPreferences({ userId }: { userId: string }) {
  const preferences = await getNotificationPreferences(userId);
  return <NotificationSound soundEnabled={Boolean(preferences.soundEnabled)} />;
}
