import Link from "next/link";
import { redirect } from "next/navigation";
import HomeLogin from "./home-login";
import { getAdminSession } from "@/lib/security/admin-session";
import { getArtistSession } from "@/lib/security/artist-session";

// A entrada tem de verificar sempre a sessão no servidor.
// Evita que uma página inicial em cache volte a pedir login a quem já está autenticado.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function HomePage() {
  const [admin, artist] = await Promise.all([
    getAdminSession(),
    getArtistSession(),
  ]);

  if (admin) redirect("/admin/publicar");
  if (artist) redirect("/comunidade");

  return (
    <main className="welcome-page">
      <div className="welcome-shell">
        <header className="welcome-header">
          <Link className="welcome-brand" href="/" aria-label="Código Lírico">
            <span className="welcome-brand-mark">CL<span>.</span></span>
            <span className="welcome-brand-copy">
              <strong>CÓDIGO LÍRICO</strong>
              <small>CULTURA INDEPENDENTE · ANGOLA</small>
            </span>
          </Link>
          <span className="welcome-header-note">REDE SOCIAL E ARTÍSTICA</span>
        </header>

        <section className="welcome-main">
          <div className="welcome-intro">
            <p className="welcome-kicker"><span /> DA LUNDA SUL PARA ANGOLA E PARA O MUNDO</p>
            <h1>A cultura tem voz.<br /><em>Encontra o teu palco.</em></h1>
            <p className="welcome-description">
              Uma comunidade para descobrir artistas, ouvir música, partilhar ideias e criar novas oportunidades.
              Entra, explora e faz parte do movimento cultural angolano.
            </p>
            <div className="welcome-topics" aria-label="O que podes encontrar">
              <span>MÚSICA</span>
              <span>POESIA</span>
              <span>ARTE</span>
              <span>COMUNIDADE</span>
              <span>OPORTUNIDADES</span>
            </div>
            <div className="welcome-note">
              <span className="welcome-note-dot" />
              Navegação pública gratuita. Conta gratuita para publicar e participar.
            </div>
          </div>

          <HomeLogin />
        </section>

        <footer className="welcome-footer">
          <span>© {new Date().getFullYear()} CÓDIGO LÍRICO · LUNDA SUL, ANGOLA</span>
          <span>Uma plataforma independente para a criatividade angolana.</span>
          <nav aria-label="Informação legal">
            <Link href="/termos">Termos</Link>
            <Link href="/privacidade">Privacidade</Link>
          </nav>
        </footer>
      </div>
    </main>
  );
}
