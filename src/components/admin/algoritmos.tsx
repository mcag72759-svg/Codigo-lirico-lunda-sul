import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { AUTOMATION_MANIFEST, AI_ALGORITHM_MANIFEST } from "@/lib/algorithms/advanced";

type AlgorithmRow = {
  algorithm_id: number; slug: string; name: string; category: string;
  purpose: string; enabled: boolean; weight: string | number;
};

const CATEGORY_LABELS: Record<string,string> = {
  ranking: "Classificação", discovery: "Descoberta", safety: "Segurança", maintenance: "Manutenção",
};
type DisplayRow = { id:number; slug:string; name:string; category:string; purpose:string; status:string };

export async function AdminAlgorithms() {
  const stored = await getDb().execute(sql`
    select algorithm_id, slug, name, category, purpose, enabled, weight
    from social_algorithm_catalog
    order by algorithm_id
  `) as unknown as AlgorithmRow[];

  const rows: DisplayRow[] = [
    ...stored.map((item) => ({
      id:item.algorithm_id, slug:item.slug, name:item.name, category:item.category,
      purpose:item.purpose, status:item.enabled ? "Persistido no PostgreSQL" : "Desactivado no catálogo",
    })),
    ...AUTOMATION_MANIFEST.map((item) => ({
      id:item.id, slug:item.slug, name:item.name, category:item.category,
      purpose:item.purpose, status:"Regra no motor · disparadores por ligar",
    })),
    ...AI_ALGORITHM_MANIFEST.map((item) => ({
      id:item.id, slug:item.slug, name:item.name, category:"ranking",
      purpose:item.purpose, status:"Pontuação heurística · integrada no feed",
    })),
  ].sort((a,b)=>a.id-b.id);

  const counts = rows.reduce<Record<string,number>>((acc,row) => {
    acc[row.category] = (acc[row.category] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <section className="stack">
      <div className="stat-grid">
        <div className="stat-tile"><strong>{rows.length}</strong><span>Módulos definidos</span></div>
        <div className="stat-tile"><strong>{stored.length}</strong><span>Registos persistidos na base</span></div>
        <div className="stat-tile"><strong>{AUTOMATION_MANIFEST.length}</strong><span>Regras avaliáveis no motor</span></div>
        <div className="stat-tile"><strong>{AI_ALGORITHM_MANIFEST.length}</strong><span>Sinais de pontuação inteligente</span></div>
      </div>
      <p className="muted small">Os 45 sinais são pontuações locais explicáveis, não um modelo generativo ou ML treinado. Contribuem para o ranking do feed. As 50 regras produzem decisões quando recebem eventos; os disparadores e as filas de execução ainda precisam de ligação. Segurança e moderação continuam sob revisão humana, sem suspensão ou remoção automática.</p>
      <div className="admin-row">
        {Object.entries(counts).map(([category,total]) => (
          <span className="kind-badge" key={category}>{CATEGORY_LABELS[category] ?? category}: {total}</span>
        ))}
      </div>
      <div className="table-wrap admin-table">
        <table>
          <thead><tr><th>ID</th><th>Algoritmo</th><th>Categoria</th><th>Estado</th><th>Finalidade</th></tr></thead>
          <tbody>
            {rows.map((item)=>(
              <tr key={item.id}>
                <td>{item.id}</td>
                <td><strong>{item.name}</strong><div className="small muted">{item.slug}</div></td>
                <td>{CATEGORY_LABELS[item.category] ?? item.category}</td>
                <td className="small">{item.status}</td>
                <td className="small">{item.purpose}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
