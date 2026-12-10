export default function Loading() {
  return (
    <main className="cl-route-loading" aria-busy="true" aria-live="polite">
      <div className="cl-loading-wrap">
        <header className="cl-loading-brand">
          <span className="cl-loading-mark">CL<span>.</span></span>
          <span><strong>CÓDIGO LÍRICO</strong><small>CULTURA ANGOLANA</small></span>
        </header>
        <div className="cl-loading-copy">
          <span className="cl-loading-kicker">A PREPARAR A PLATAFORMA</span>
          <h1>Já estamos a chegar.</h1>
          <p>Estamos a organizar esta área para ti.</p>
        </div>
        <div className="cl-loading-skeleton" aria-hidden="true">
          <span className="cl-skeleton-line cl-skeleton-short" />
          <span className="cl-skeleton-line" />
          <span className="cl-skeleton-line cl-skeleton-medium" />
          <div className="cl-skeleton-grid"><i /><i /><i /></div>
        </div>
        <div className="cl-loading-foot"><span className="cl-loading-spinner" /> A carregar conteúdo…</div>
      </div>
    </main>
  );
}
