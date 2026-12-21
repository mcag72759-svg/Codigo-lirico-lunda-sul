import Link from "next/link";
import { PeopleList } from "@/components/people-list";
import { PostCard } from "@/components/post-card";
import { getPeople } from "@/lib/queries/people";
import { getTrendingHashtags, searchPosts } from "@/lib/queries/posts";
import { getViewer } from "@/lib/viewer";

export const metadata = {
  title: "Pesquisar",
  description: "Pesquisa artistas, criadores, publicações e hashtags no Código Lírico Lunda Sul.",
};

export default async function PesquisaPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { user, canModerate } = await getViewer();
  const { q = "" } = await searchParams;
  const term = q.trim().slice(0, 100);
  const me = user ? { id: user.id, canModerate } : null;

  const people = term ? await getPeople({ viewerId: user?.id ?? null, q: term, excludeVisitors: true }) : [];
  const [posts, hashtags] = await Promise.all([
    term ? searchPosts(term, user?.id ?? null) : Promise.resolve([]),
    term ? Promise.resolve([]) : getTrendingHashtags(12),
  ]);

  return (
    <>
      <h1>Pesquisar</h1>
      <form method="get" className="stack">
        <input name="q" defaultValue={term} placeholder="Pessoas, publicações, temas…" aria-label="Pesquisar" autoFocus />
        <button type="submit" className="btn small">Pesquisar</button>
      </form>

      {!term && (
        <section className="card stack">
          <h2>Hashtags em destaque</h2>
          {hashtags.length === 0 ? <p className="muted small">Ainda não há hashtags em tendência.</p> : (
            <div className="row wrap">
              {hashtags.map((item) => <Link key={item.tag} className="chip" href={`/pesquisa?q=%23${encodeURIComponent(item.tag)}`}>#{item.tag}</Link>)}
            </div>
          )}
          <p className="muted small">Também pode escrever uma hashtag com ou sem # para pesquisar publicações em toda a plataforma.</p>
        </section>
      )}

      {term && (
        <>
          <h2>Pessoas</h2>
          {people.length === 0 ? <p className="muted small">Nenhuma pessoa encontrada.</p> : <PeopleList items={people} canFollow={Boolean(user)} />}

          <h2>Publicações</h2>
          {posts.length === 0 && <p className="muted small">Nenhuma publicação encontrada.</p>}
          {posts.map((post) => (
            <PostCard key={post.id} post={post} me={me} />
          ))}
          {!user && (
            <p className="small muted">
              <Link href="/entrar">Entre</Link> para ver pessoas e seguir criadores.
            </p>
          )}
        </>
      )}
    </>
  );
}
