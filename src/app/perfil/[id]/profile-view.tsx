"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

type ArtistProfile = {
  id: string;
  stageName: string;
  municipality: string;
  genre: string;
  bio: string;
  link: string;
  photoUrl: string;
  coverPhotoUrl: string;
};
type ProfilePost = {
  id: string;
  title: string;
  contentType: string;
  body: string;
  mediaUrl: string;
  mediaType: string;
  externalUrl: string;
  createdAt: string;
  reactionCount: number;
  commentCount: number;
};
type Stats = { posts: number; followers: number; following: number };
type Props = {
  artist: ArtistProfile;
  posts: ProfilePost[];
  stats: Stats;
  isOwner: boolean;
  isAuthenticated: boolean;
  isFollowing: boolean;
};
type Tab = "posts" | "photos" | "music" | "about";

const tabs: { value: Tab; label: string }[] = [
  { value: "posts", label: "Publicações" },
  { value: "photos", label: "Fotografias" },
  { value: "music", label: "Música" },
  { value: "about", label: "Sobre" },
];
const labels: Record<string, string> = {
  general: "Partilha", text: "Texto", music: "Música", video: "Vídeo", poetry: "Poesia",
  event: "Evento", opportunity: "Oportunidade", organization: "Organização",
  partnership: "Parceria", announcement: "Anúncio", article: "Artigo",
  gallery: "Fotografia", flyer: "Cartaz", advertisement: "Anúncio", link: "Ligação",
};

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("pt-AO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function ArtistProfileView({ artist, posts: initialPosts, stats: initialStats, isOwner, isAuthenticated, isFollowing: initialFollowing }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("posts");
  const [following, setFollowing] = useState(initialFollowing);
  const [stats, setStats] = useState(initialStats);
  const [posts, setPosts] = useState(initialPosts);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editingPost, setEditingPost] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");

  const visiblePosts = useMemo(() => {
    if (activeTab === "photos") return posts.filter(post => post.mediaType.startsWith("image/"));
    if (activeTab === "music") return posts.filter(post => post.mediaType.startsWith("audio/") || post.contentType === "music");
    return posts;
  }, [activeTab, posts]);

  async function toggleFollow() {
    if (!isAuthenticated) {
      setNotice("Entra na tua conta para seguir este artista.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/community/follow", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ artistId: artist.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível actualizar o seguimento.");
      setFollowing(Boolean(data.following));
      setStats(current => ({ ...current, followers: Math.max(0, current.followers + (data.following ? 1 : -1)) }));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível seguir o perfil.");
    } finally {
      setBusy(false);
    }
  }

  async function shareProfile() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: artist.stageName + " · Código Lírico", url });
      else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setNotice("Ligação do perfil copiada.");
      } else setNotice("Este navegador não permite partilhar automaticamente.");
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") setNotice("Não foi possível partilhar o perfil.");
    }
  }

  function beginPostEdit(post: ProfilePost) {
    setEditingPost(post.id);
    setDraftTitle(post.title);
    setDraftBody(post.body);
    setNotice("");
  }

  async function removePost(postId: string) {
    if (!window.confirm("Remover esta publicação do teu perfil e do feed?")) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/community/posts", {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: postId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível remover a publicação.");
      setPosts(current => current.filter(post => post.id !== postId));
      setStats(current => ({ ...current, posts: Math.max(0, current.posts - 1) }));
      setEditingPost(null);
      setNotice("Publicação removida do perfil. O registo foi preservado para moderação e auditoria.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível remover a publicação.");
    } finally {
      setBusy(false);
    }
  }

  async function savePost(postId: string) {
    if (!draftTitle.trim()) { setNotice("O título da publicação não pode ficar vazio."); return; }
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/community/posts", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: postId, title: draftTitle.trim(), body: draftBody.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível editar a publicação.");
      setPosts(current => current.map(post => post.id === postId ? { ...post, title: data.post.title, body: data.post.body } : post));
      setEditingPost(null);
      setNotice("Publicação actualizada.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível guardar a publicação.");
    } finally {
      setBusy(false);
    }
  }

  function renderPost(post: ProfilePost) {
    return <article className="artist-profile-post" id={post.id} key={post.id}>
      <header className="artist-profile-post-head">
        <span className="artist-profile-post-category">{labels[post.contentType] ?? "Publicação"}</span>
        <time>{dateLabel(post.createdAt)}</time>
        {isOwner && <button type="button" onClick={() => beginPostEdit(post)}>Editar</button>}
      </header>
      {editingPost === post.id ? <div className="artist-profile-post-edit">
        <label>Título<input value={draftTitle} onChange={e => setDraftTitle(e.target.value)} maxLength={160}/></label>
        <label>Texto<textarea value={draftBody} onChange={e => setDraftBody(e.target.value)} maxLength={5000} rows={5}/></label>
        <div><button type="button" className="artist-profile-delete-post" onClick={() => void removePost(post.id)} disabled={busy}>Remover publicação</button><button type="button" onClick={() => setEditingPost(null)} disabled={busy}>Cancelar</button><button type="button" onClick={() => void savePost(post.id)} disabled={busy}>{busy ? "A guardar…" : "Guardar"}</button></div>
      </div> : <>
        {post.title && <h3>{post.title}</h3>}
        {post.body && <p className="artist-profile-post-body">{post.body}</p>}
        {post.mediaUrl && post.mediaType.startsWith("image/") && <Image className="artist-profile-post-image" src={post.mediaUrl} alt={"Imagem partilhada por " + artist.stageName} width={1200} height={900} unoptimized/>}
        {post.mediaUrl && post.mediaType.startsWith("video/") && <video className="artist-profile-post-video" src={post.mediaUrl} controls playsInline preload="metadata"/>}
        {post.mediaUrl && post.mediaType.startsWith("audio/") && <audio className="artist-profile-post-audio" src={post.mediaUrl} controls preload="metadata"/>}
        {post.externalUrl && <a className="artist-profile-external-link" href={post.externalUrl} target="_blank" rel="noreferrer">Abrir ligação ↗</a>}
      </>}
      <footer className="artist-profile-post-footer">
        <span>♡ {post.reactionCount} reacções</span>
        <span>◌ {post.commentCount} comentários</span>
        <Link href={"/comunidade#" + post.id}>Ver no feed ↗</Link>
      </footer>
    </article>;
  }

  const safeWebsite = (() => {
    try {
      const url = new URL(artist.link);
      return url.protocol === "https:" ? url.toString() : "";
    } catch { return ""; }
  })();

  return <main className="artist-profile-page">
    <div className="artist-profile-shell">
      <section className="artist-profile-card">
        <div className="artist-profile-cover">
          {artist.coverPhotoUrl
            ? <Image src={artist.coverPhotoUrl} alt={"Capa de " + artist.stageName} fill priority unoptimized sizes="(max-width: 900px) 100vw, 1100px"/>
            : <div className="artist-profile-cover-empty"><span>CÓDIGO LÍRICO</span><strong>{artist.stageName}</strong><small>DA LUNDA SUL PARA O MUNDO</small></div>}
          {isOwner && <Link href="/artista?tab=profile" className="artist-profile-edit-cover">Editar capa</Link>}
        </div>
        <div className="artist-profile-identity">
          <div className="artist-profile-avatar">
            {artist.photoUrl
              ? <Image src={artist.photoUrl} alt={"Fotografia de " + artist.stageName} width={144} height={144} unoptimized/>
              : <span>{artist.stageName.slice(0, 2).toUpperCase()}</span>}
          </div>
          <div className="artist-profile-main-info">
            <div className="artist-profile-title-row"><div><h1>{artist.stageName}</h1><p>{artist.genre} · {artist.municipality}</p></div>
              <div className="artist-profile-actions">
                {isOwner
                  ? <Link href="/artista?tab=profile" className="artist-profile-primary-action">Editar perfil</Link>
                  : isAuthenticated
                    ? <button type="button" className={following ? "artist-profile-follow is-following" : "artist-profile-follow"} onClick={() => void toggleFollow()} disabled={busy}>{following ? "A seguir" : "Seguir"}</button>
                    : <Link href="/" className="artist-profile-follow">Entrar para seguir</Link>}
                {!isOwner && <Link href={"/mensagens?to=" + encodeURIComponent(artist.id)} className="artist-profile-message-action">Mensagem</Link>}
                <button type="button" className="artist-profile-share-action" onClick={() => void shareProfile()}>Partilhar</button>
              </div>
            </div>
            {artist.bio && <p className="artist-profile-bio">{artist.bio}</p>}
            <div className="artist-profile-stats">
              <span><strong>{stats.posts.toLocaleString("pt-AO")}</strong> publicações</span>
              <span><strong>{stats.followers.toLocaleString("pt-AO")}</strong> seguidores</span>
              <span><strong>{stats.following.toLocaleString("pt-AO")}</strong> a seguir</span>
            </div>
            {safeWebsite && <a className="artist-profile-website" href={safeWebsite} target="_blank" rel="noreferrer">{new URL(safeWebsite).hostname} ↗</a>}
          </div>
        </div>
      </section>

      <nav className="artist-profile-tabs" aria-label="Secções do perfil">
        {tabs.map(tab => <button type="button" key={tab.value} className={activeTab === tab.value ? "active" : ""} onClick={() => setActiveTab(tab.value)}>{tab.label}</button>)}
        {isOwner && <Link href="/artista?tab=publish" className="artist-profile-new-post">Criar publicação ＋</Link>}
      </nav>

      <div className="artist-profile-content">
        <aside className="artist-profile-sidebar">
          <section className="artist-profile-info-card">
            <span className="artist-profile-section-kicker">APRESENTAÇÃO</span>
            <h2>Sobre</h2>
            <p>{artist.bio || "Este artista ainda não escreveu uma biografia."}</p>
            <dl>
              <div><dt>Localização</dt><dd>{artist.municipality}</dd></div>
              <div><dt>Estilo</dt><dd>{artist.genre}</dd></div>
            </dl>
            {safeWebsite && <a href={safeWebsite} target="_blank" rel="noreferrer">Website / portefólio ↗</a>}
          </section>
          <section className="artist-profile-info-card artist-profile-community-card">
            <span className="artist-profile-section-kicker">COMUNIDADE</span>
            <strong>{stats.followers.toLocaleString("pt-AO")}</strong>
            <p>pessoas acompanham o trabalho de {artist.stageName}</p>
            {isOwner && <Link href="/artista">Abrir estúdio de artista ↗</Link>}
          </section>
        </aside>

        <section className="artist-profile-main-column">
          {activeTab === "about"
            ? <section className="artist-profile-info-card artist-profile-about-panel"><span className="artist-profile-section-kicker">BIOGRAFIA</span><h2>Conhece {artist.stageName}</h2><p>{artist.bio || "Este artista ainda não escreveu uma biografia."}</p><dl><div><dt>Município</dt><dd>{artist.municipality}</dd></div><div><dt>Género</dt><dd>{artist.genre}</dd></div></dl>{safeWebsite && <a href={safeWebsite} target="_blank" rel="noreferrer">Website / portefólio ↗</a>}</section>
            : visiblePosts.length === 0
              ? <div className="artist-profile-empty"><span>✦</span><strong>{activeTab === "photos" ? "Ainda não há fotografias públicas." : activeTab === "music" ? "Ainda não há música publicada." : "Ainda não existem publicações públicas."}</strong><p>Quando {artist.stageName} partilhar novos trabalhos, vão aparecer aqui.</p>{isOwner && <Link href="/artista?tab=publish">Criar primeira publicação ↗</Link>}</div>
              : <div className={"artist-profile-post-list" + (activeTab === "photos" ? " is-photo-grid" : "")}>{visiblePosts.map(renderPost)}</div>}
        </section>
      </div>
      {notice && <p className="artist-profile-notice" role="status">{notice}</p>}
      <footer className="artist-profile-footer"><Link href="/comunidade">Voltar à comunidade</Link><span>© {new Date().getFullYear()} Código Lírico · Lunda Sul</span></footer>
    </div>
  </main>;
}
