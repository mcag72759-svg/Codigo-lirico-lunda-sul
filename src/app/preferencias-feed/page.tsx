import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { BottomNav } from "@/components/bottom-nav";
import { resetFeedFeedbackAction } from "@/app/actions/social";
import { getCurrentUser } from "@/lib/auth/session";
import { getFeedFeedbackCount } from "@/lib/queries/feed-preferences";
import { getNavigationCounts } from "@/lib/queries/navigation";

export const dynamic = "force-dynamic";

export default async function FeedPreferencesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");

  const [nav, hiddenCount] = await Promise.all([
    getNavigationCounts(user.id),
    getFeedFeedbackCount(user.id),
  ]);

  return (
    <>
      <AppHeader user={user} unreadNotifications={nav.unreadNotifications} />
      <main className="container page social-page">
        <header className="social-page-heading">
          <p className="eyebrow">Controlo das recomendações</p>
          <h1>Preferências do feed</h1>
          <p className="muted">As tuas escolhas ajudam a decidir o que aparece em Para ti e nos Reels.</p>
        </header>
        <section className="card stack">
          <div className="row between">
            <div>
              <h2>Conteúdos que marcaste como “Não me interessa”</h2>
              <p className="muted small">Estas publicações deixam de ser usadas nas tuas recomendações personalizadas.</p>
            </div>
            <strong className="studio-rank">{hiddenCount}</strong>
          </div>
          <p className="muted small">
            Podes repor esta escolha. As publicações não são apagadas; apenas deixam de estar excluídas das tuas recomendações.
          </p>
          <form action={resetFeedFeedbackAction}>
            <button type="submit" className="btn primary" disabled={hiddenCount === 0}>
              Repor recomendações
            </button>
          </form>
          {hiddenCount === 0 && <p className="muted small">Ainda não marcaste conteúdos para ocultar.</p>}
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
