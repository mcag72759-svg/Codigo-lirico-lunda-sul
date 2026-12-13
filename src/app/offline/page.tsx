import Link from "next/link";

export const metadata = { title: "Sem ligação" };

export default function OfflinePage() {
  return (
    <main className="offline-page">
      <section className="card stack">
        <h1>Estás sem ligação à internet</h1>
        <p className="muted">As páginas e conteúdos novos precisam de ligação. Quando a internet voltar, tenta novamente.</p>
        <Link className="btn primary" href="/">Tentar novamente</Link>
      </section>
    </main>
  );
}
