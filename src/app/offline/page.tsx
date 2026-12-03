import Link from "next/link";
export const metadata = { title: "Sem ligação — Código Lírico", robots: { index: false } };
export default function OfflinePage() {
  return <main className="offline-page"><div className="offline-heart" aria-hidden="true">CL</div><h1>Estás sem internet</h1><p>O Código Lírico precisa de ligação para carregar conteúdo novo. Assim que a rede voltar, tenta novamente. As páginas privadas e as mensagens não ficam guardadas offline.</p><Link className="button button-light" href="/">Tentar novamente</Link></main>;
}
