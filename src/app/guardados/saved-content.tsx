"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import HashtagText from "@/components/hashtag-text";

type SavedPost = {
  id: string;
  authorId: string;
  title: string;
  contentType: string;
  body: string;
  mediaUrl: string;
  mediaType: string;
  createdAt: string;
  savedAt: string | null;
  author: string;
  photoUrl: string;
  genre: string;
  isSaved: true;
};

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("pt-AO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Luanda",
  }).format(new Date(value));
}

export default function SavedContent() {
  const [items, setItems] = useState<SavedPost[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [authorized, setAuthorized] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  async function load() {
    const response = await fetch("/api/community/bookmarks", {
      credentials: "same-origin",
      cache: "no-store",
    });
    const data = await response.json();
    if (response.status === 401) {
      setAuthorized(false);
      setItems([]);
      return;
    }
    if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar os guardados.");
    setAuthorized(true);
    setItems(data.items ?? []);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/community/bookmarks", { credentials: "same-origin", cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (response.status === 401) {
          if (active) setAuthorized(false);
          return;
        }
        if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar os guardados.");
        if (active) {
          setAuthorized(true);
          setItems(data.items ?? []);
        }
      })
      .catch(error => {
        if (active) setNotice(error instanceof Error ? error.message : "Falha ao carregar a colecção.");
      })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  async function remove(postId: string) {
    if (busyId) return;
    const previous = items;
    setBusyId(postId);
    setItems(current => current.filter(item => item.id !== postId));
    setNotice("");
    try {
      const response = await fetch("/api/community/bookmarks", {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível remover o guardado.");
      setNotice("Publicação removida da tua colecção.");
    } catch (error) {
      setItems(previous);
      setNotice(error instanceof Error ? error.message : "Não foi possível actualizar a colecção.");
    } finally {
      setBusyId(null);
    }
  }

  return <main className="cl-saved-page">
    <header className="cl-saved-heading">
      <Link href="/comunidade" className="cl-saved-back">← Voltar ao feed</Link>
      <span className="cl-search-eyebrow">A TUA COLECÇÃO PRIVADA</span>
      <h1>Publicações <em>guardadas.</em></h1>
      <p>Guarda publicações que queres consultar mais tarde. A colecção fica ligada à tua conta e acompanha-te noutros dispositivos.</p>
      <span className="cl-saved-total">{items.length} {items.length === 1 ? "publicação guardada" : "publicações guardadas"}</span>
    </header>

    {notice && <p className="cl-saved-notice" role="status">{notice}</p>}
    {!loaded ? <p className="cl-saved-empty">A carregar a tua colecção…</p>
      : !authorized ? <section className="cl-saved-empty">
          <strong>Inicia sessão para ver os teus guardados.</strong>
          <p>As publicações guardadas são privadas e só aparecem na conta que as guardou.</p>
          <Link href="/artista" className="cl-saved-login">Entrar na conta ↗</Link>
        </section>
      : items.length === 0 ? <section className="cl-saved-empty">
          <span aria-hidden="true">▢</span>
          <strong>A tua colecção ainda está vazia.</strong>
          <p>No feed, toca em «Guardar» numa publicação para a encontrares aqui mais tarde.</p>
          <Link href="/comunidade" className="cl-saved-login">Explorar publicações ↗</Link>
        </section>
      : <section className="cl-saved-grid" aria-label="As tuas publicações guardadas">
        {items.map(item => <article className="cl-saved-card" key={item.id}>
          <header className="cl-saved-card-author">
            <span className="cl-saved-avatar">{item.photoUrl
              ? <Image src={item.photoUrl} alt="" width={40} height={40} unoptimized/>
              : item.author.slice(0, 2).toUpperCase()}</span>
            <span><strong>{item.author}</strong><small>{dateLabel(item.createdAt)}{item.genre ? " · " + item.genre : ""}</small></span>
          </header>
          <div className="cl-saved-card-content">
            <span className="cl-saved-kind">{item.contentType.toUpperCase()}</span>
            <h2><HashtagText text={item.title || "Publicação da comunidade"}/></h2>
            {item.body && <p><HashtagText text={item.body}/></p>}
          </div>
          {item.mediaUrl && item.mediaType.startsWith("image/") && <Image className="cl-saved-media-image" src={item.mediaUrl} alt="" width={960} height={720} unoptimized/>}
          {item.mediaUrl && item.mediaType.startsWith("video/") && <video className="cl-saved-media" src={item.mediaUrl} controls playsInline preload="metadata"/>}
          {item.mediaUrl && item.mediaType.startsWith("audio/") && <audio className="cl-saved-media-audio" src={item.mediaUrl} controls preload="metadata"/>}
          <footer className="cl-saved-card-actions">
            <Link href={"/comunidade#" + item.id}>Abrir no feed ↗</Link>
            <button type="button" disabled={busyId === item.id} onClick={() => void remove(item.id)}>
              {busyId === item.id ? "A actualizar…" : "Remover dos guardados"}
            </button>
          </footer>
        </article>)}
      </section>}
  </main>;
}
