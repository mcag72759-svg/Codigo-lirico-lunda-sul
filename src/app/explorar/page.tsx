import Link from "next/link";
import DiscoverySections from "../discovery-sections";
import LatestContent from "../latest-content";

export default function ExplorePage() {
  return (
    <main className="explore-page">
      <section className="explore-hero">
        <div className="explore-kicker"><span /> DESCOBERTA CULTURAL · LUNDA SUL E ANGOLA</div>
        <div className="explore-hero-content">
          <div>
            <h1>Descobre talento.<br /><em>Encontra movimento.</em></h1>
            <p>
              Conhece artistas, acompanha a agenda cultural e encontra oportunidades
              para participar, aprender e fazer crescer os teus projectos.
            </p>
          </div>
          <div className="explore-hero-actions">
            <Link href="/downloads" className="explore-primary-link">Abrir biblioteca de música e vídeo ↗</Link>
            <Link href="/hashtags" className="explore-secondary-link">Explorar temas e hashtags #</Link>
            <Link href="/comunidade" className="explore-secondary-link">Voltar ao feed</Link>
          </div>
        </div>
      </section>

      <DiscoverySections />
      <LatestContent />
    </main>
  );
}
