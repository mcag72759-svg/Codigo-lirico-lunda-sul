import Link from "next/link";
import type { ReactNode } from "react";
import { logoutAction } from "@/app/actions/auth";
import { AppHeader } from "@/components/app-header";
import { BottomNav } from "@/components/bottom-nav";
import { getUnreadNotificationCount } from "@/lib/queries/inbox";
import { getSiteMode } from "@/lib/site-mode";
import { getViewer } from "@/lib/viewer";

// Casca comum do site: cabeçalho, conteúdo e navegação inferior (só com sessão iniciada).
export default async function SiteLayout({ children }: { children: ReactNode }) {
  const viewer = await getViewer();
  const mode = await getSiteMode();

  if (mode === "manutencao" && !viewer.canSite) {
    return (
      <>
        <AppHeader user={viewer.user} isStaff={viewer.isStaff} />
        <main className="maintenance">
          <section className="card stack" style={{ maxWidth: 420 }}>
            <h1>Estamos em manutenção</h1>
            <p className="muted">O Código Lírico está temporariamente indisponível. Voltamos em breve.</p>
            <div className="row">
              <Link href="/entrar" className="btn primary">Entrar</Link>
              {viewer.user && (
                <form action={logoutAction}>
                  <button type="submit" className="btn">Terminar sessão</button>
                </form>
              )}
            </div>
          </section>
        </main>
      </>
    );
  }

  const unread = viewer.user ? await getUnreadNotificationCount(viewer.user.id) : 0;

  return (
    <>
      <AppHeader user={viewer.user} isStaff={viewer.isStaff} />
      <main className="container page">{children}</main>
      {viewer.user && <BottomNav unread={unread} profileHref={`/perfil/${viewer.user.username}`} />}
    </>
  );
}
