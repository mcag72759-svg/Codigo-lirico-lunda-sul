import { ALGORITHM_MANIFEST } from "@/lib/algorithms/engine";

const MODE_LABELS = {
  ranking: "Classificação",
  discovery: "Descoberta",
  safety: "Segurança",
  maintenance: "Manutenção",
} as const;

const MODE_ORDER = ["ranking", "discovery", "safety", "maintenance"] as const;

export function AdminAlgorithms() {
  const counts = Object.fromEntries(
    MODE_ORDER.map((mode) => [mode, ALGORITHM_MANIFEST.filter((algorithm) => algorithm.mode === mode).length]),
  ) as Record<(typeof MODE_ORDER)[number], number>;

  return (
    <section className="stack">
      <div className="stat-grid">
        <div className="stat-tile"><strong>{ALGORITHM_MANIFEST.length}</strong><span>Algoritmos no motor TypeScript</span></div>
        <div className="stat-tile"><strong>30</strong><span>Entradas confirmadas no catálogo SQL de produção</span></div>
        <div className="stat-tile"><strong>100</strong><span>Algoritmos adicionais no código, ainda sem migração SQL de produção</span></div>
      </div>

      <section className="card stack">
        <h2>Estado de sincronização</h2>
        <p className="muted small">Verificação de 15 de Dezembro de 2026: a base de produção contém 30 registos SQL (IDs 1–30). Os algoritmos 31–130 existem no motor TypeScript e a migração correspondente foi validada numa branch isolada, mas ainda não foi aplicada à produção. Este painel não os apresenta como sincronizados na base de dados.</p>
        <div className="admin-row">
          {MODE_ORDER.map((mode) => (
            <span key={mode} className="kind-badge">{MODE_LABELS[mode]}: {counts[mode]}</span>
          ))}
        </div>
      </section>

      <section className="card stack">
        <h2>Catálogo de algoritmos</h2>
        <p className="muted small">Catálogo de leitura. Os pesos e as regras de segurança continuam definidos no motor e nas migrações; não há interruptores de produção nesta página.</p>
        <div className="table-wrap admin-table">
          <table>
            <thead><tr><th>ID</th><th>Algoritmo</th><th>Função</th><th>Área</th><th>Peso</th></tr></thead>
            <tbody>
              {ALGORITHM_MANIFEST.map((algorithm) => (
                <tr key={algorithm.id}>
                  <td>{algorithm.id}</td>
                  <td><strong>{algorithm.name}</strong></td>
                  <td className="small">{algorithm.purpose}</td>
                  <td><span className="kind-badge">{MODE_LABELS[algorithm.mode]}</span></td>
                  <td className="small">{algorithm.weight === undefined ? "Motor base" : algorithm.weight.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
