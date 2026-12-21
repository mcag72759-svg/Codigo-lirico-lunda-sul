import Link from "next/link";
import { PeopleList } from "@/components/people-list";
import { ACCOUNT_TYPES, ACCOUNT_TYPE_LABELS } from "@/lib/constants";
import { getPeople } from "@/lib/queries/people";
import { getViewer } from "@/lib/viewer";

export const metadata = {
  title: "Artistas e criadores",
  description: "Descobre músicos, beatmakers, produtoras e criadores da Lunda Sul e de Angola.",
};

export default async function ArtistasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tipo?: string; localidade?: string; genero?: string }>;
}) {
  const [{ user }, params] = await Promise.all([getViewer(), searchParams]);
  const term = (params.q ?? "").trim().slice(0, 100);
  const location = (params.localidade ?? "").trim().slice(0, 80);
  const genre = (params.genero ?? "").trim().slice(0, 50);
  const accountType = (ACCOUNT_TYPES as readonly string[]).includes(params.tipo ?? "")
    && params.tipo !== "visitante"
    ? params.tipo
    : "";

  const artists = await getPeople({
    viewerId: user?.id ?? null,
    q: term,
    accountType,
    location,
    genre,
    excludeVisitors: true,
  });

  return (
    <>
      <h1>Artistas e criadores</h1>
      <p className="muted small">Encontra músicos, beatmakers, produtoras e criadores da Lunda Sul e de Angola.</p>

      <form method="get" className="stack">
        <label className="field">
          <span>Nome ou nome artístico</span>
          <input name="q" defaultValue={term} placeholder="Pesquisar artistas…" maxLength={100} />
        </label>
        <div className="grid-two">
          <label className="field">
            <span>Tipo de conta</span>
            <select name="tipo" defaultValue={accountType}>
              <option value="">Todos os tipos</option>
              {ACCOUNT_TYPES.filter((type) => type !== "visitante").map((type) => (
                <option key={type} value={type}>{ACCOUNT_TYPE_LABELS[type]}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Localidade</span>
            <input name="localidade" defaultValue={location} placeholder="Ex.: Saurimo" maxLength={80} />
          </label>
        </div>
        <label className="field">
          <span>Género musical</span>
          <input name="genero" defaultValue={genre} placeholder="Ex.: Rap, Kuduro, Drill…" maxLength={50} />
        </label>
        <button type="submit" className="btn small">Aplicar filtros</button>
        {(term || accountType || location || genre) && <Link href="/artistas" className="small muted">Limpar filtros</Link>}
      </form>

      <h2>{artists.length} {artists.length === 1 ? "perfil encontrado" : "perfis encontrados"}</h2>
      {artists.length === 0 ? (
        <p className="empty">Não encontrámos artistas com esses filtros.</p>
      ) : (
        <PeopleList items={artists} canFollow={Boolean(user)} />
      )}
    </>
  );
}
