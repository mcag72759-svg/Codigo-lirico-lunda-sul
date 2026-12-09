"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

type Artist = {
  id: string; stageName: string; headline: string; municipality: string;
  genre: string; bio: string; photoUrl: string; profileType: string;
};
type MediaItem = {
  id: string; type: string; title: string; artist: string; genre: string;
  description: string; audioUrl: string; imageUrl: string; authorId?: string | null;
  createdAt: string;
};
type EventItem = { id: string; title: string; category: string; municipality: string; venue: string; description: string; organizer: string; startsAt: string | null; registrationUrl: string };
type OpportunityItem = { id: string; title: string; category: string; location: string; description: string; deadline: string | null; applicationUrl: string };
type Discovery = { artists?: Artist[]; events?: EventItem[]; opportunities?: OpportunityItem[] };
type Kind = "all" | "people" | "posts" | "media" | "events" | "opportunities";

const tabs: { id: Kind; label: string }[] = [
  { id: "all", label: "Tudo" }, { id: "people", label: "Pessoas" },
  { id: "posts", label: "Publicações" }, { id: "media", label: "Música e vídeo" },
  { id: "events", label: "Eventos" }, { id: "opportunities", label: "Oportunidades" },
];
const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-AO");
const dateLabel = (value: string | null) => value
  ? new Intl.DateTimeFormat("pt-AO", { dateStyle: "medium", timeZone: "Africa/Luanda" }).format(new Date(value))
  : "";

export default function SearchExperience({ initialQuery }: { initialQuery: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [kind, setKind] = useState<Kind>("all");
  const [artists, setArtists] = useState<Artist[]>([]);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    inputRef.current?.focus();
    const controller = new AbortController();
    Promise.all([
      fetch("/api/discovery", { cache: "no-store", signal: controller.signal }),
      fetch("/api/content", { cache: "no-store", signal: controller.signal }),
    ]).then(async ([discoveryResponse, contentResponse]) => {
      if (!discoveryResponse.ok || !contentResponse.ok) throw new Error("search unavailable");
      const [discovery, content] = await Promise.all([
        discoveryResponse.json() as Promise<Discovery>,
        contentResponse.json() as Promise<MediaItem[]>,
      ]);
      if (controller.signal.aborted) return;
      setArtists(discovery.artists ?? []);
      setEvents(discovery.events ?? []);
      setOpportunities(discovery.opportunities ?? []);
      setItems(content ?? []);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    }).finally(() => {
      if (!controller.signal.aborted) setLoaded(true);
    });
    return () => controller.abort();
  }, []);

  const q = normalize(query.trim());
  const filtered = useMemo(() => {
    const matches = (parts: (string | null | undefined)[]) =>
      !q || parts.some(part => part && normalize(part).includes(q));
    return {
      artists: artists.filter(item => matches([item.stageName, item.headline, item.municipality, item.genre, item.bio])),
      posts: items.filter(item => matches([item.title, item.artist, item.genre, item.description])),
      media: items.filter(item =>
        (["music", "video", "podcast"].includes(item.type) ||
          Boolean(item.audioUrl && /\.(mp3|m4a|wav|ogg|mp4|webm)(\?|$)/i.test(item.audioUrl)))
        && matches([item.title, item.artist, item.genre, item.description])),
      events: events.filter(item => matches([item.title, item.category, item.municipality, item.venue, item.organizer, item.description])),
      opportunities: opportunities.filter(item => matches([item.title, item.category, item.location, item.description])),
    };
  }, [artists, items, events, opportunities, q]);

  const count = filtered.artists.length + filtered.posts.length + filtered.events.length + filtered.opportunities.length;
  const shown = kind === "people" ? filtered.artists.length
    : kind === "posts" ? filtered.posts.length
    : kind === "media" ? filtered.media.length
    : kind === "events" ? filtered.events.length
    : kind === "opportunities" ? filtered.opportunities.length
    : count;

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
    {!loaded ? <p className="cl-search-status" role="status">A procurar na comunidade…</p>
      : failed ? <p className="cl-search-empty" role="alert">Não foi possível carregar a pesquisa. Verifica a ligação e tenta novamente.</p>
      : !query.trim() ? <section className="cl-search-suggestions"><strong>Começa por pesquisar</strong><p>Escreve um nome, género musical, publicação ou local para encontrares resultados.</p><div>{["MC AG EIGI", "Rap", "Saurimo", "Música"].map(suggestion => <button key={suggestion} type="button" onClick={() => { setQuery(suggestion); inputRef.current?.focus(); }}>{suggestion}</button>)}</div></section>
      : shown === 0 ? <p className="cl-search-empty">Não encontrámos resultados para “{query}”. Experimenta outro termo.</p>
      : <div className="cl-search-results">
        {(kind === "all" || kind === "people") && filtered.artists.length > 0 && <section><h2>Pessoas <small>{filtered.artists.length}</small></h2><div className="cl-search-people">{filtered.artists.map(person => <Link className="cl-search-person" key={person.id} href={"/perfil/" + person.id}>
          <span className="cl-search-avatar">{person.photoUrl ? <Image src={person.photoUrl} alt="" width={56} height={56} unoptimized/> : person.stageName.slice(0,2).toUpperCase()}</span>
          <span><strong>{person.stageName}</strong><small>{[person.genre, person.municipality].filter(Boolean).join(" · ") || person.headline || "Perfil da comunidade"}</small></span><b>↗</b>
        </Link>)}</div></section>}
        {(kind === "all" || kind === "posts" || kind === "media") && (kind === "media" ? filtered.media : filtered.posts).length > 0 && <section><h2>{kind === "media" ? "Música e vídeo" : "Publicações"} <small>{(kind === "media" ? filtered.media : filtered.posts).length}</small></h2><div className="cl-search-content">{(kind === "media" ? filtered.media : filtered.posts).map(item => <Link className="cl-search-result" key={item.id} href={item.authorId && artists.some(person => person.id === item.authorId) ? "/perfil/" + item.authorId : "/explorar?publicacao=" + encodeURIComponent(item.id) + "#publication-" + encodeURIComponent(item.id)}>
          {item.imageUrl && <Image src={item.imageUrl} alt="" width={76} height={64} unoptimized/>}
          <span><small>{item.type === "music" ? "MÚSICA" : item.type === "video" ? "VÍDEO" : item.type.toUpperCase()} · {item.genre}</small><strong>{item.title}</strong><span>{item.artist}{item.description ? " · " + item.description.slice(0, 100) : ""}</span></span><b>↗</b>
        </Link>)}</div></section>}
        {(kind === "all" || kind === "events") && filtered.events.length > 0 && <section><h2>Eventos <small>{filtered.events.length}</small></h2><div className="cl-search-content">{filtered.events.map(item => <article className="cl-search-result" key={item.id}><span><small>{item.category} · {item.municipality}</small><strong>{item.title}</strong><span>{item.organizer} · {item.venue} {dateLabel(item.startsAt)}</span></span>{item.registrationUrl?.startsWith("https://") && <a href={item.registrationUrl} target="_blank" rel="noreferrer">Inscrição ↗</a>}</article>)}</div></section>}
        {(kind === "all" || kind === "opportunities") && filtered.opportunities.length > 0 && <section><h2>Oportunidades <small>{filtered.opportunities.length}</small></h2><div className="cl-search-content">{filtered.opportunities.map(item => <article className="cl-search-result" key={item.id}><span><small>{item.category} · {item.location}</small><strong>{item.title}</strong><span>{item.description.slice(0, 150)}{item.deadline ? " · Prazo: " + dateLabel(item.deadline) : ""}</span></span>{item.applicationUrl?.startsWith("https://") && <a href={item.applicationUrl} target="_blank" rel="noreferrer">Candidatura ↗</a>}</article>)}</div></section>}
      </div>}
    {loaded && !failed && query.trim() && <p className="cl-search-count" aria-live="polite">{shown} resultado(s) nesta secção · {count} no total</p>}
  </main>;
}
