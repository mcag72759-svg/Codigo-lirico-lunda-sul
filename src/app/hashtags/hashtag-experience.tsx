"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type TrendingTag = { tag: string; count: number; href: string };
type HashtagItem = {
  id: string;
  kind: "post" | "media" | "comment" | "artist" | "event" | "opportunity";
  title: string;
  author: string;
  description: string;
  imageUrl: string;
  createdAt: string | null;
  href: string;
};
type Data = {
  tag?: string;
  total?: number;
  counts?: { posts: number; media: number; comments: number; artists: number; events: number; opportunities: number };
  items?: HashtagItem[];
  trending?: TrendingTag[];
};
type Filter = "all" | "post" | "media" | "comment" | "artist" | "event" | "opportunity";

const labels: { id: Filter; label: string }[] = [
  { id: "all", label: "Tudo" }, { id: "post", label: "Publicações" },
  { id: "media", label: "Música e vídeo" }, { id: "comment", label: "Comentários" },
  { id: "artist", label: "Artistas" }, { id: "event", label: "Eventos" },
  { id: "opportunity", label: "Oportunidades" },
];

function formatDate(value: string | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("pt-AO", { dateStyle: "medium", timeZone: "Africa/Luanda" }).format(new Date(value));
}

export default function HashtagExperience({ tag }: { tag?: string }) {
  const [data, setData] = useState<Data>({});
  const [filter, setFilter] = useState<Filter>("all");
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const url = tag ? "/api/hashtags?tag=" + encodeURIComponent(tag) : "/api/hashtags";
    fetch(url, { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Não foi possível carregar as hashtags.");
        if (!controller.signal.aborted) setData(result);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoaded(true); });
    return () => controller.abort();
  }, [tag]);

  const items = useMemo(() => (data.items ?? []).filter(item =>
    filter === "all" || item.kind === filter,
  ), [data.items, filter]);

  return <main className="cl-hashtag-page">
    <header className="cl-hashtag-header">
      <Link href="/pesquisa" className="cl-hashtag-back">← Pesquisa global</Link>
      <span className="cl-search-eyebrow">DESCOBERTA POR ASSUNTO</span>
      {tag ? <><h1>#{data.tag ?? tag}</h1><p>Publicações, criadores e conversas públicas associados a este tema.</p></>
        : <><h1>Temas em <em>destaque.</em></h1><p>Descobre o que a comunidade está a publicar e conversa sobre os mesmos assuntos.</p></>}
      {tag && <div className="cl-hashtag-count">{loaded ? (data.total ?? 0) + " resultados públicos" : "A procurar…"}</div>}
    </header>

    {!tag && <section className="cl-hashtag-search">
      <label htmlFor="hashtag-search">Procurar um assunto</label>
      <form onSubmit={event => {
        event.preventDefault();
        const value = search.trim().replace(/^#+/, "");
        if (value) window.location.href = "/hashtags/" + encodeURIComponent(value.toLocaleLowerCase("pt-AO"));
      }}>
        <span aria-hidden="true">#</span>
        <input id="hashtag-search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Ex.: Rap, Saurimo, CulturaAngolana" autoComplete="off"/>
        <button type="submit" disabled={!search.trim()}>Pesquisar</button>
      </form>
    </section>}

    {failed ? <p className="cl-hashtag-empty" role="alert">Não foi possível carregar os temas. Tenta novamente quando houver ligação.</p>
      : !loaded ? <p className="cl-hashtag-empty">A carregar temas…</p>
      : !tag ? <section className="cl-trending-tags">
          <div className="cl-hashtag-section-head"><div><span>ÚLTIMOS 7 DIAS</span><h2>Temas populares</h2></div><small>{(data.trending ?? []).length} assuntos</small></div>
          {(data.trending ?? []).length === 0
            ? <div className="cl-hashtag-empty">Ainda não existem hashtags suficientes. Usa uma hashtag relevante numa publicação pública para começar um tema.</div>
            : <div className="cl-trending-grid">{(data.trending ?? []).map((item, index) => <Link className="cl-trending-tag" key={item.tag} href={item.href}>
                <span className="cl-trending-rank">{String(index + 1).padStart(2, "0")}</span>
                <strong>#{item.tag}</strong>
                <small>{item.count} {item.count === 1 ? "publicação" : "publicações"}</small>
                <b>↗</b>
              </Link>)}</div>}
        </section>
      : <section className="cl-hashtag-results">
          <nav className="cl-hashtag-filters" aria-label="Filtrar resultados da hashtag">
            {labels.map(item => <button type="button" key={item.id} className={filter === item.id ? "active" : ""} aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>{item.label}</button>)}
          </nav>
          {items.length === 0
            ? <div className="cl-hashtag-empty">Ainda não encontrámos conteúdo público com esta hashtag nesta secção.</div>
            : <div className="cl-hashtag-result-list">{items.map(item => <article className="cl-hashtag-result" key={item.kind + ":" + item.id}>
                {item.imageUrl && <Image src={item.imageUrl} alt="" width={76} height={76} unoptimized/>}
                <div className="cl-hashtag-result-copy">
                  <span>{labels.find(label => label.id === item.kind)?.label ?? "Publicação"}{item.createdAt ? " · " + formatDate(item.createdAt) : ""}</span>
                  <strong>{item.title}</strong>
                  <small>{item.author}</small>
                  {item.description && <p>{item.description}</p>}
                </div>
                <Link href={item.href} aria-label={"Abrir " + item.title}>Abrir ↗</Link>
              </article>)}</div>}
        </section>}
    <footer className="cl-hashtag-footer"><Link href="/comunidade">Voltar ao feed</Link><Link href="/pesquisa">Pesquisa global</Link></footer>
  </main>;
}
