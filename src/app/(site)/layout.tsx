import Link from "next/link";
import type { ReactNode } from "react";
import { logoutAction } from "@/app/actions/auth";
import { AppHeader } from "@/components/app-header";
import { BottomNav } from "@/components/bottom-nav";
import { ScrollAwareShell } from "@/components/scroll-aware-shell";
import { NotificationSound } from "@/components/notification-sound";
import { getNotificationPreferences, getUnreadMessageCount, getUnreadNotificationCount } from "@/lib/queries/inbox";
import { getSiteMode } from "@/lib/site-mode";
import { getViewer } from "@/lib/viewer";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const viewer = await getViewer();
  const mode = await getSiteMode();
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

  const [unreadNotifications, unreadMessages, preferences] = user
    ? await Promise.all([
        getUnreadNotificationCount(user.id),
        getUnreadMessageCount(user.id),
        getNotificationPreferences(user.id),
      ])
    : [0, 0, { inAppEnabled: true, soundEnabled: false, smsEnabled: false }];

  return (
    <ScrollAwareShell
      header={<AppHeader user={user} unreadNotifications={unreadNotifications} />}
      footer={user ? <BottomNav unreadMessages={unreadMessages} profileHref={"/perfil/" + user.username} /> : null}
    >
      <NotificationSound soundEnabled={Boolean(preferences.soundEnabled)} />
      <main className="container page">{children}</main>
    </ScrollAwareShell>
  );
}
