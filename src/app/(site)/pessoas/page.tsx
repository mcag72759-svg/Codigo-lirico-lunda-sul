import Link from "next/link";
import { PeopleList } from "@/components/people-list";
import { ACCOUNT_TYPES, ACCOUNT_TYPE_LABELS } from "@/lib/constants";
import { requireUser } from "@/lib/auth/guards";
import { getPeople, getSuggestions } from "@/lib/queries/people";

export const metadata = {
  title: "Artistas e criadores",
  description: "Encontra músicos, beatmakers, produtoras e criadores da Lunda Sul e de Angola.",
};

export default async function PessoasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tipo?: string }>;
}) {
  const user = await requireUser();
  const { q = "", tipo = "" } = await searchParams;
  const term = q.trim().slice(0, 100);
  const filterType = (ACCOUNT_TYPES as readonly string[]).includes(tipo) ? tipo : "";
  const searching = term !== "" || filterType !== "";

  const [people, suggestions] = await Promise.all([
    getPeople({ viewerId: user.id, q: term, accountType: filterType }),
    searching ? Promise.resolve([]) : getSuggestions(user.id, 6),
  ]);

  return (
    <>
      <h1>Pessoas</h1>

      <form method="get" className="stack">
        <input name="q" defaultValue={term} placeholder="Nome, nome artístico ou utilizador" aria-label="Pesquisar pessoas" />
        {filterType && <input type="hidden" name="tipo" value={filterType} />}
        <button type="submit" className="btn small">Pesquisar</button>
      </form>

      <div className="chips" aria-label="Filtrar por tipo de conta">
        <Link href="/pessoas" className={`chip${filterType === "" ? " active" : ""}`}>Todos</Link>
        {ACCOUNT_TYPES.map((type) => (
          <Link key={type} href={`/pessoas?tipo=${type}`} className={`chip${filterType === type ? " active" : ""}`}>
            {ACCOUNT_TYPE_LABELS[type]}
          </Link>
        ))}
      </div>

      {suggestions.length > 0 && (
        <>
          <h2>Pessoas a conhecer</h2>
          <PeopleList items={suggestions} />
        </>
      )}

      <h2>{searching ? "Resultados" : "Todas as pessoas"}</h2>
      {people.length === 0 ? <p className="empty">Nenhuma pessoa encontrada.</p> : <PeopleList items={people} />}
    </>
  );
}
