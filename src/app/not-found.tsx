import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container page">
      <div className="card stack">
        <h1>Página não encontrada</h1>
        <p className="muted">O conteúdo que procura pode ter sido removido ou nunca ter existido.</p>
        <Link href="/" className="btn primary">Voltar ao início</Link>
      </div>
    </main>
  );
}
