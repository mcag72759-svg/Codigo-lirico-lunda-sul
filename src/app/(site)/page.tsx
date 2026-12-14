import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Composer } from "@/components/composer";
import { Icon } from "@/components/icons";
import { PostCard } from "@/components/post-card";
import { getSuggestions } from "@/lib/queries/people";
import { getFeed, getTrendingPosts } from "@/lib/queries/posts";
import { getViewer } from "@/lib/viewer";

const PAGE_SIZE = 20;

const PLATFORM_AREAS = [
  { href: "/seguindo", label: "A seguir", description: "Publicações das pessoas que acompanhas.", icon: "users" },
  { href: "/reels", label: "Reels", description: "Vídeos verticais, música e novos criadores.", icon: "play" },
  { href: "/historias", label: "Histórias", description: "Momentos da comunidade durante 24 horas.", icon: "image" },
  { href: "/pessoas", label: "Artistas", description: "Descobre músicos, beatmakers e produtores.", icon: "users" },
  { href: "/oportunidades", label: "Oportunidades", description: "Eventos, parcerias e oportunidades culturais.", icon: "store" },
  { href: "/mensagens", label: "Mensagens", description: "Conversas directas e contactos profissionais.", icon: "message" },
  { href: "/estudio", label: "Estúdio", description: "Acompanha o desempenho do teu conteúdo.", icon: "chart" },
  { href: "/pesquisa", label: "Pesquisa", description: "Encontra artistas, publicações e hashtags.", icon: "search" },
] as const;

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
        <p className="muted small">A tua comunidade artística, num só lugar.</p>
      </section>

      <section className="card stack platform-hub" aria-labelledby="platform-hub-title">
        <div className="section-title">
          <h2 id="platform-hub-title">Explora o Código Lírico</h2>
          <Link href="/preferencias-feed" className="small">Personalizar</Link>
        </div>
        <p className="muted small platform-intro">
          Da comunidade ao vídeo curto, da música às oportunidades: entra directamente na área que procuras.
        </p>
        <nav className="platform-grid" aria-label="Áreas da plataforma">
          {PLATFORM_AREAS.map((area) => (
            <Link key={area.href} href={area.href} className="platform-tile">
              <span className="platform-tile-icon"><Icon name={area.icon} size={20} /></span>
              <span className="platform-tile-copy">
                <strong>{area.label}</strong>
                <small>{area.description}</small>
              </span>
              <span className="platform-tile-arrow" aria-hidden="true">›</span>
            </Link>
          ))}
        </nav>
        <p className="platform-algorithms">
          <strong>30 algoritmos activos.</strong> Trabalham em conjunto para organizar relevância, tendências,
          descoberta, oportunidades e segurança, sem substituir as tuas escolhas.
        </p>
      </section>

      <section className="stack" id="feed" aria-labelledby="feed-title">
        <div className="section-title">
          <h2 id="feed-title">Partilhar com a comunidade</h2>
          <Link href="/seguindo" className="small">Ver A seguir</Link>
        </div>
        <Composer userId={user.id} />
      </section>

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
        <p className="empty">O teu feed está a começar. Segue artistas e explora a comunidade para receberes publicações relevantes.</p>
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
