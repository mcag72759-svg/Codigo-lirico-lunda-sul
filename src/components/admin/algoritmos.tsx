import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";

type AlgorithmRow = {
  algorithm_id: number; slug: string; name: string; category: string;
  purpose: string; enabled: boolean; weight: string | number;
};

const CATEGORY_LABELS: Record<string,string> = {
  ranking: "Classificação", discovery: "Descoberta", safety: "Segurança", maintenance: "Manutenção",
};

export async function AdminAlgorithms() {
  const rows = await getDb().execute(sql`
    select algorithm_id, slug, name, category, purpose, enabled, weight
    from social_algorithm_catalog
    order by algorithm_id
  `) as unknown as AlgorithmRow[];
  const counts = rows.reduce<Record<string,number>>((acc,row) => {
    acc[row.category] = (acc[row.category] ?? 0) + 1;
    return acc;
  }, {});
  return (
    <section className="stack">
      <div className="stat-grid">
        <div className="stat-tile"><strong>{rows.length}</strong><span>Registados na base de dados</span></div>
        <div className="stat-tile"><strong>{rows.filter(x=>x.enabled).length}</strong><span>Activos no catálogo</span></div>
        <div className="stat-tile"><strong>50</strong><span>Regras novas no código</span></div>
        <div className="stat-tile"><strong>45</strong><span>Módulos de pontuação inteligente</span></div>
      </div>
      <p className="muted small">As regras de segurança apenas sinalizam eventos para revisão humana. Nenhum algoritmo suspende contas ou apaga conteúdo sozinho. Os módulos de pontuação são heurísticas locais explicáveis, não um modelo generativo.</p>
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
              <tr key={item.algorithm_id}>
                <td>{item.algorithm_id}</td>
                <td><strong>{item.name}</strong><div className="small muted">{item.slug}</div></td>
                <td>{CATEGORY_LABELS[item.category] ?? item.category}</td>
                <td>{item.enabled ? "Activo" : "Desactivado"}</td>
                <td className="small">{item.purpose}</td>
              </tr>
            ))}
            {rows.length===0 && <tr><td colSpan={5} className="muted">O catálogo ainda não está preenchido.</td></tr>}
          </tbody>
        </table>
      </div>
      {rows.length < 125 && <p className="small muted">O catálogo da base ainda tem {rows.length} registos. Os 95 módulos novos já estão descritos no código; a migração do catálogo precisa de passar pelo ambiente de validação antes de ser aplicada na produção.</p>}
    </section>
  );
}
