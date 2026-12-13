import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Composer } from "@/components/composer";
import { PostCard } from "@/components/post-card";
import { getSuggestions } from "@/lib/queries/people";
import { getFeed, getTrendingPosts } from "@/lib/queries/posts";
import { getViewer } from "@/lib/viewer";

const PAGE_SIZE = 20;

export default async function HomePage({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
  const { user, canModerate } = await getViewer();
  if (!user) return <Landing />;

  const { pagina } = await searchParams;
  const page = Math.max(0, Number.parseInt(pagina ?? "0", 10) || 0);
  const [items, suggestions] = await Promise.all([
    getFeed(user.id, page),
    page === 0 ? getSuggestions(user.id, 6) : Promise.resolve([]),
  ]);
  const me = { id: user.id, canModerate };

  return (
    <>
      <section className="page-heading">
        <h1>Início</h1>
        <p className="muted small">Publicações e descobertas da comunidade artística.</p>
      </section>
      <Composer userId={user.id} />

      {suggestions.length > 0 && (
        <section className="card stack">
          <div className="section-title">
            <h2>Pessoas a conhecer</h2>
            <Link href="/pessoas" className="small">Ver todas</Link>
          </div>
          <ul className="list">
            {suggestions.map((person) => (
              <li key={person.id} className="list-item">
                <Link href={"/perfil/" + person.username}>
                  <Avatar src={person.avatarUrl} name={person.displayName} size={40} />
                </Link>
                <div className="grow">
                  <Link href={"/perfil/" + person.username} className="author">{person.displayName}</Link>
                  <div className="muted small">@{person.username}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {items.length === 0 && (
        <p className="empty">Ainda não há publicações para si. Siga pessoas para descobrir o que partilham.</p>
      )}
      {items.map((post) => <PostCard key={post.id} post={post} me={me} />)}

      {items.length === PAGE_SIZE && (
        <Link href={"/?pagina=" + (page + 1)} className="btn block">Ver mais</Link>
      )}
    </>
  );
}

async function Landing() {
  const trending = await getTrendingPosts(null, 5);

  return (
    <>
      <section className="landing">
        <h1 className="hero-title">Código Lírico</h1>
        <p className="muted">
          A rede social dos artistas da Lunda Sul e de Angola. Partilhe música, poesia, vídeos e oportunidades
          num só lugar.
        </p>
        <div className="row">
          <Link href="/criar-conta" className="btn primary">Criar conta</Link>
          <Link href="/entrar" className="btn">Entrar</Link>
        </div>
      </section>

      <h2>Em destaque</h2>
      {trending.length === 0 && <p className="empty">Ainda sem publicações em destaque.</p>}
      {trending.map((post) => <PostCard key={post.id} post={post} me={null} />)}
    </>
  );
}
