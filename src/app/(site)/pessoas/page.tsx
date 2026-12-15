import Link from "next/link";
import { PeopleList } from "@/components/people-list";
import { ACCOUNT_TYPES, ACCOUNT_TYPE_LABELS } from "@/lib/constants";
import { getPeople, getSuggestions } from "@/lib/queries/people";
import { getViewer } from "@/lib/viewer";

export default async function PessoasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tipo?: string }>;
}) {
  const { user } = await getViewer();
  const { q = "", tipo = "" } = await searchParams;
  const term = q.trim().slice(0, 100);
  const filterType = (ACCOUNT_TYPES as readonly string[]).includes(tipo) ? tipo : "";
  const searching = term !== "" || filterType !== "";

  const [people, suggestions] = await Promise.all([
    getPeople({ viewerId: user?.id ?? null, q: term, accountType: filterType }),
    !searching && user ? getSuggestions(user.id, 6).catch(() => []) : Promise.resolve([]),
  ]);

  return (
    <>
      <h1>Artistas</h1>

      <form method="get" className="stack">
        <input
          name="q"
          defaultValue={term}
          placeholder="Nome artístico ou @"
          aria-label="Pesquisar artistas"
        />
        {filterType && <input type="hidden" name="tipo" value={filterType} />}
        <button type="submit" className="btn small">Pesquisar</button>
      </form>

      <div className="chips" aria-label="Filtrar por tipo de conta">
        <Link href="/pessoas" className={`chip${filterType === "" ? " active" : ""}`}>Todos</Link>
        {ACCOUNT_TYPES.filter((type) => type !== "visitante").map((type) => (
          <Link
            key={type}
            href={`/pessoas?tipo=${type}`}
            className={`chip${filterType === type ? " active" : ""}`}
          >
            {ACCOUNT_TYPE_LABELS[type]}
          </Link>
        ))}
      </div>

      {suggestions.length > 0 && (
        <>
          <h2>Para conhecer</h2>
          <PeopleList items={suggestions} authenticated />
        </>
      )}

      <h2>{searching ? "Resultados" : "Todos os artistas"}</h2>
      {people.length === 0 ? (
        <p className="empty">
          {term ? "Não encontrámos esse perfil. Experimenta outro nome ou @." : "Ainda não há perfis nesta categoria."}
        </p>
      ) : (
        <PeopleList items={people} authenticated={Boolean(user)} />
      )}
    </>
  );
}
