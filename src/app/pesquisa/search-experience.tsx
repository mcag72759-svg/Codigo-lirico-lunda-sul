"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

type Artist = {
  id: string; stageName: string; headline: string; municipality: string;
  genre: string; bio: string; photoUrl: string; profileType: string;
};
type SearchItem = {
  id: string; type: string; title: string; artist: string; genre: string;
  description: string; audioUrl: string; imageUrl: string; authorId: string | null;
  createdAt: string; href: string;
};
type EventItem = {
  id: string; title: string; category: string; municipality: string; venue: string;
  description: string; organizer: string; startsAt: string | null; registrationUrl: string;
};
type OpportunityItem = {
  id: string; title: string; category: string; location: string; description: string;
  deadline: string | null; applicationUrl: string; eligibility: string;
};
type SearchResults = {
  artists: Artist[]; posts: SearchItem[]; media: SearchItem[]; comments: SearchItem[];
  events: EventItem[]; opportunities: OpportunityItem[];
};
type Kind = "all" | "people" | "posts" | "media" | "comments" | "events" | "opportunities";
type TrendingTag = { tag: string; count: number; href: string };
type TrendingResponse = { trending?: TrendingTag[] };
type HashtagData = { tag: string; total: number; items: { id: string; kind: string; title: string; author: string; description: string; imageUrl: string; createdAt: string | null; href: string }[] };

const emptyResults: SearchResults = {
  artists: [], posts: [], media: [], comments: [], events: [], opportunities: [],
};
const tabs: { id: Kind; label: string }[] = [
  { id: "all", label: "Tudo" }, { id: "people", label: "Pessoas" },
  { id: "posts", label: "Publicações" }, { id: "media", label: "Música e vídeo" },
  { id: "comments", label: "Comentários" }, { id: "events", label: "Eventos" }, { id: "opportunities", label: "Oportunidades" },
];
const dateLabel = (value: string | null) => value
  ? new Intl.DateTimeFormat("pt-AO", { dateStyle: "medium", timeZone: "Africa/Luanda" }).format(new Date(value))
  : "";
const typeLabel = (value: string) => {
  const type = value.toLowerCase();
  if (type === "music" || type === "audio") return "MÚSICA";
  if (type === "video") return "VÍDEO";
  if (type === "podcast") return "PODCAST";
  if (type === "gallery" || type === "image") return "FOTOGRAFIA";
  return type ? type.toUpperCase() : "PUBLICAÇÃO";
};

export default function SearchExperience({ initialQuery }: { initialQuery: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [kind, setKind] = useState<Kind>("all");
  const [results, setResults] = useState<SearchResults>(emptyResults);
  const [tagResults, setTagResults] = useState<HashtagData | null>(null);
  const [trendingTags, setTrendingTags] = useState<TrendingTag[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/hashtags", { cache: "force-cache", signal: controller.signal })
      .then(response => response.ok ? response.json() as Promise<TrendingResponse> : Promise.resolve({ trending: [] }))
      .then(data => { if (!controller.signal.aborted) setTrendingTags(data.trending ?? []); })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- limpa resultados antigos quando a pesquisa deixa de ter um termo válido.
      setResults(emptyResults);
      setTagResults(null);
      setLoaded(true);
      setFailed(false);
      return;
    }

    const hashtag = term.startsWith("#") ? term.slice(1).split(/\s+/, 1)[0] : "";
    const controller = new AbortController();
    setLoaded(false);
    setFailed(false);
    const timer = window.setTimeout(async () => {
      try {
        const endpoint = hashtag
          ? "/api/hashtags?tag=" + encodeURIComponent(hashtag)
          : "/api/search?q=" + encodeURIComponent(term);
        const response = await fetch(endpoint, {
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Não foi possível pesquisar neste momento.");
        if (hashtag) {
          const data = await response.json() as HashtagData;
          if (controller.signal.aborted) return;
          setTagResults(data);
          setResults(emptyResults);
        } else {
          const data = await response.json() as SearchResults;
          if (controller.signal.aborted) return;
          setTagResults(null);
          setResults({
            artists: data.artists ?? [],
            posts: data.posts ?? [],
            media: data.media ?? [],
            comments: data.comments ?? [],
            events: data.events ?? [],
            opportunities: data.opportunities ?? [],
          });
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoaded(true);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const hashtagQuery = query.trim().startsWith("#");
  const count = results.artists.length + results.posts.length + results.media.length + results.comments.length +
    results.events.length + results.opportunities.length;
  const shown = kind === "people" ? results.artists.length
    : kind === "posts" ? results.posts.length
    : kind === "media" ? results.media.length
    : kind === "comments" ? results.comments.length
    : kind === "events" ? results.events.length
    : kind === "opportunities" ? results.opportunities.length
    : count;

  const show = useMemo(() => ({
    artists: kind === "all" || kind === "people",
    posts: kind === "all" || kind === "posts",
    media: kind === "all" || kind === "media",
    comments: kind === "all" || kind === "comments",
    events: kind === "all" || kind === "events",
    opportunities: kind === "all" || kind === "opportunities",
  }), [kind]);

  return <main className="cl-search-page">
    <header className="cl-search-heading">
      <Link href="/comunidade" className="cl-search-back">← Voltar ao início</Link>
      <span className="cl-search-eyebrow">PESQUISA NA COMUNIDADE</span>
      <h1>Encontra o que <em>procuras.</em></h1>
      <p>Pesquisa artistas, publicações, música, vídeos, eventos e oportunidades.</p>
    </header>
    <form className="cl-search-form" role="search" onSubmit={event => event.preventDefault()}>
      <span aria-hidden="true">⌕</span>
      <input
        ref={inputRef}
        autoFocus
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        aria-label="Pesquisar artistas e conteúdos"
        placeholder="Nome de artista, música, tema ou evento…"
        value={query}
        onChange={event => setQuery(event.target.value)}
      />
      {query && <button type="button" onClick={() => { setQuery(""); inputRef.current?.focus(); }} aria-label="Limpar pesquisa">×</button>}
    </form>
    <nav className="cl-search-tabs" aria-label="Filtrar resultados">
      {tabs.map(tab => <button key={tab.id} type="button" className={kind === tab.id ? "active" : ""} aria-pressed={kind === tab.id} onClick={() => setKind(tab.id)}>{tab.label}</button>)}
    </nav>
    {!query.trim()
      ? <section className="cl-search-suggestions"><strong>Começa por pesquisar</strong><p>Escreve um nome, género musical, publicação ou local para encontrares resultados.</p><div>{["MC AG EIGI", "Rap", "Saurimo", "Música"].map(suggestion => <button key={suggestion} type="button" onClick={() => { setQuery(suggestion); inputRef.current?.focus(); }}>{suggestion}</button>)}</div>
          {trendingTags.length > 0 && <div className="cl-search-trending"><strong>Temas em destaque</strong>{trendingTags.slice(0,8).map(item => <Link key={item.tag} href={item.href}>#{item.tag}</Link>)}</div>}
        </section>
      : query.trim().length < 2
        ? <p className="cl-search-status">Escreve pelo menos 2 caracteres para pesquisar.</p>
        : !loaded
          ? <p className="cl-search-status" role="status">A procurar na comunidade…</p>
          : failed
            ? <p className="cl-search-empty" role="alert">Não foi possível carregar a pesquisa. Verifica a ligação e tenta novamente.</p>
            : hashtagQuery
              ? !tagResults || tagResults.total === 0
                ? <p className="cl-search-empty">Ainda não encontrámos conteúdo público com {query}. Confirma a escrita ou publica esse tema com a hashtag.</p>
                : <section className="cl-search-hashtag-results">
                    <div className="cl-search-hashtag-heading"><div><span>HASHTAG GLOBAL</span><h2>#{tagResults.tag}</h2><small>{tagResults.total} resultados públicos</small></div><Link href={"/hashtags/" + encodeURIComponent(tagResults.tag)}>Abrir página do tema ↗</Link></div>
                    <div className="cl-search-content">{tagResults.items.slice(0,40).map(item => <Link className="cl-search-result" key={item.kind + ":" + item.id} href={item.href}>
                      {item.imageUrl && <Image src={item.imageUrl} alt="" width={76} height={64} unoptimized/>}
                      <span><small>{item.kind.toUpperCase()}{item.createdAt ? " · " + dateLabel(item.createdAt) : ""}</small><strong>{item.title}</strong><span>{item.author}{item.description ? " · " + item.description.slice(0,100) : ""}</span></span><b>↗</b>
                    </Link>)}</div>
                  </section>
              : shown === 0
                ? <p className="cl-search-empty">Não encontrámos resultados para “{query}”. Experimenta outro termo.</p>
                : <div className="cl-search-results">
                {show.artists && results.artists.length > 0 && <section><h2>Pessoas <small>{results.artists.length}</small></h2><div className="cl-search-people">{results.artists.map(person => <Link className="cl-search-person" key={person.id} href={"/perfil/" + person.id}>
                  <span className="cl-search-avatar">{person.photoUrl ? <Image src={person.photoUrl} alt="" width={56} height={56} unoptimized/> : person.stageName.slice(0,2).toUpperCase()}</span>
                  <span><strong>{person.stageName}</strong><small>{[person.genre, person.municipality].filter(Boolean).join(" · ") || person.headline || "Perfil da comunidade"}</small></span><b>↗</b>
                </Link>)}</div></section>}
                {show.posts && results.posts.length > 0 && <section><h2>Publicações <small>{results.posts.length}</small></h2><div className="cl-search-content">{results.posts.map(item => <Link className="cl-search-result" key={item.id} href={item.href}>
                  {item.imageUrl && <Image src={item.imageUrl} alt="" width={76} height={64} unoptimized/>}
                  <span><small>{typeLabel(item.type)} · {item.genre}</small><strong>{item.title || "Publicação"}</strong><span>{item.artist}{item.description ? " · " + item.description.slice(0, 100) : ""}</span></span><b>↗</b>
                </Link>)}</div></section>}
                {show.media && results.media.length > 0 && <section><h2>Música e vídeo <small>{results.media.length}</small></h2><div className="cl-search-content">{results.media.map(item => <Link className="cl-search-result" key={item.id} href={item.href}>
                  {item.imageUrl && <Image src={item.imageUrl} alt="" width={76} height={64} unoptimized/>}
                  <span><small>{typeLabel(item.type)} · {item.genre}</small><strong>{item.title}</strong><span>{item.artist}{item.description ? " · " + item.description.slice(0, 100) : ""}</span></span><b>↗</b>
                </Link>)}</div></section>}
                {show.comments && results.comments.length > 0 && <section><h2>Comentários <small>{results.comments.length}</small></h2><div className="cl-search-content">{results.comments.map(item => <Link className="cl-search-result" key={item.id} href={item.href}>
                  <span><small>COMENTÁRIO · {item.artist}</small><strong>{item.title || "Comentário"}</strong><span>{item.description}</span></span><b>↗</b>
                </Link>)}</div></section>}
                {show.events && results.events.length > 0 && <section><h2>Eventos <small>{results.events.length}</small></h2><div className="cl-search-content">{results.events.map(item => <article className="cl-search-result" key={item.id}><span><small>{item.category} · {item.municipality}</small><strong>{item.title}</strong><span>{item.organizer} · {item.venue} {dateLabel(item.startsAt)}</span></span>{item.registrationUrl?.startsWith("https://") && <a href={item.registrationUrl} target="_blank" rel="noreferrer">Inscrição ↗</a>}</article>)}</div></section>}
                {show.opportunities && results.opportunities.length > 0 && <section><h2>Oportunidades <small>{results.opportunities.length}</small></h2><div className="cl-search-content">{results.opportunities.map(item => <article className="cl-search-result" key={item.id}><span><small>{item.category} · {item.location}</small><strong>{item.title}</strong><span>{item.description.slice(0, 150)}{item.deadline ? " · Prazo: " + dateLabel(item.deadline) : ""}</span></span>{item.applicationUrl?.startsWith("https://") && <a href={item.applicationUrl} target="_blank" rel="noreferrer">Candidatura ↗</a>}</article>)}</div></section>}
              </div>}
    {loaded && !failed && query.trim().length >= 2 && !hashtagQuery && <p className="cl-search-count" aria-live="polite">{shown} resultado(s) nesta secção · {count} no total</p>}
  </main>;
}
