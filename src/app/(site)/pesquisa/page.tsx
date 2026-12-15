import Link from "next/link";
import { PeopleList } from "@/components/people-list";
import { PostCard } from "@/components/post-card";
import { getPeople } from "@/lib/queries/people";
import { getTrendingHashtags, searchPosts } from "@/lib/queries/posts";
import { getViewer } from "@/lib/viewer";

export default async function PesquisaPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { user, canModerate } = await getViewer();
  const { q = "" } = await searchParams;
  const term = q.trim().slice(0, 100);
  const me = user ? { id: user.id, canModerate } : null;

  const [people, posts, hashtags] = await Promise.all([
    term ? getPeople({ viewerId: user?.id ?? null, q: term }) : Promise.resolve([]),
    term ? searchPosts(term, user?.id ?? null) : Promise.resolve([]),
    term ? Promise.resolve([]) : getTrendingHashtags(12),
  ]);

  return (
    <>
      <h1>Pesquisar</h1>
      <form method="get" className="stack">
        <input
          name="q"
          defaultValue={term}
          placeholder="Artistas, publicações ou temas"
          aria-label="Pesquisar"
          autoFocus
        />
        <button type="submit" className="btn small">Pesquisar</button>
      </form>

      {!term && (
        <section className="card stack">
          <h2>Hashtags em destaque</h2>
          {hashtags.length === 0 ? <p className="muted small">Ainda sem hashtags em destaque.</p> : (
            <div className="row wrap">
              {hashtags.map((item) => (
                <Link
                  key={item.tag}
                  className="chip"
                  href={`/pesquisa?q=%23${encodeURIComponent(item.tag)}`}
                >
                  #{item.tag}
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {term && (
        <>
          <h2>Artistas</h2>
          {people.length === 0 ? (
            <p className="muted small">Nenhum artista encontrado.</p>
          ) : (
            <PeopleList items={people} authenticated={Boolean(user)} />
          )}

          <h2>Publicações</h2>
          {posts.length === 0 && <p className="muted small">Nenhuma publicação encontrada.</p>}
          {posts.map((post) => <PostCard key={post.id} post={post} me={me} />)}
          {!user && (
            <p className="small muted">
              <Link href="/entrar">Entra</Link> para seguir artistas e interagir.
            </p>
          )}
        </>
      )}
    </>
  );
}
