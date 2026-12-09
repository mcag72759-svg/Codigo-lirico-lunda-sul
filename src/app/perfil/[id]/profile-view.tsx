"use client";

import Image from "next/image";
import HashtagText from "@/components/hashtag-text";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { PROFILE_ROLE_LABELS, profileTypeLabel, type ProfileType } from "@/lib/profile-types";

type ArtistProfile = {
  id: string;
  stageName: string;
  headline: string;
  municipality: string;
  genre: string;
  bio: string;
  link: string;
  photoUrl: string;
  coverPhotoUrl: string;
  accountType: string;
  profileType: ProfileType;
  socialLinks: Record<string, string>;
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
  myReaction: string | null;
  isSaved: boolean;
};
type ProfileComment = {
  id: string; body: string; createdAt: string; authorId: string; author: string; photoUrl: string;
};
type Stats = { posts: number; followers: number; following: number };
type Props = {
  artist: ArtistProfile;
  posts: ProfilePost[];
  featuredPosts: ProfilePost[];
  stats: Stats;
  isOwner: boolean;
  isAuthenticated: boolean;
  isFollowing: boolean;
};
type Tab = "posts" | "photos" | "music" | "about";

const socialPlatforms = [
  ["instagram", "Instagram"], ["facebook", "Facebook"], ["tiktok", "TikTok"],
  ["youtube", "YouTube"], ["x", "X"],
] as const;
const labels: Record<string, string> = {
  general: "Partilha", text: "Texto", music: "Música", video: "Vídeo", poetry: "Poesia",
  event: "Evento", opportunity: "Oportunidade", organization: "Organização",
  partnership: "Parceria", announcement: "Anúncio", article: "Artigo",
  gallery: "Fotografia", flyer: "Cartaz", advertisement: "Anúncio", link: "Ligação",
};

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("pt-AO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function ArtistProfileView({
  artist, posts: initialPosts, featuredPosts: initialFeatured, stats: initialStats,
  isOwner, isAuthenticated, isFollowing: initialFollowing,
}: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("posts");
  const [following, setFollowing] = useState(initialFollowing);
  const [stats, setStats] = useState(initialStats);
  const [posts, setPosts] = useState(initialPosts);
  const [featured, setFeatured] = useState(initialFeatured);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editingPost, setEditingPost] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [comments, setComments] = useState<Record<string, ProfileComment[]>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const typeLabel = profileTypeLabel(artist.profileType);
  const roleTags = artist.accountType.split(",").map(role => role.trim())
    .filter(role => role && role !== "membro")
    .map(role => PROFILE_ROLE_LABELS[role] ?? role);
  const tabs = [
    { value: "posts" as const, label: "Publicações" },
    { value: "photos" as const, label: artist.profileType === "professional" ? "Portefólio" : artist.profileType === "organization" ? "Projectos" : "Fotografias" },
    ...(artist.profileType === "artist" ? [{ value: "music" as const, label: "Música" }] : []),
    { value: "about" as const, label: "Sobre" },
  ];

  const visiblePosts = useMemo(() => {
    if (activeTab === "photos") {
      return posts.filter(post => artist.profileType === "artist"
        ? post.mediaType.startsWith("image/")
        : post.mediaType.startsWith("image/") || post.mediaType.startsWith("video/"));
    }
    if (activeTab === "music") return posts.filter(post => post.mediaType.startsWith("audio/") || post.contentType === "music");
    return posts;
  }, [activeTab, posts, artist.profileType]);

  function updatePost(postId: string, patch: Partial<ProfilePost>) {
    const apply = (items: ProfilePost[]) => items.map(post => post.id === postId ? { ...post, ...patch } : post);
    setPosts(apply);
    setFeatured(apply);
  }

  async function reactToPost(post: ProfilePost) {
    if (!isAuthenticated) {
      setNotice("Entra na tua conta para reagir a esta publicação.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/community/react", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId: post.id, reaction: "like" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível gostar desta publicação.");
      const delta = data.active ? (post.myReaction ? 0 : 1) : (post.myReaction ? -1 : 0);
      updatePost(post.id, {
        myReaction: data.active ? data.reaction : null,
        reactionCount: Math.max(0, post.reactionCount + delta),
      });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível registar a reacção.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleBookmark(post: ProfilePost) {
    if (!isAuthenticated) {
      setNotice("Entra na tua conta para guardar publicações.");
      return;
    }
    setBusy(true);
    setNotice("");
    const nextSaved = !post.isSaved;
    updatePost(post.id, { isSaved: nextSaved });
    try {
      const response = await fetch("/api/community/bookmarks", {
        method: nextSaved ? "POST" : "DELETE",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId: post.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível actualizar os guardados.");
      updatePost(post.id, { isSaved: Boolean(data.saved) });
      setNotice(data.saved ? "Publicação guardada na tua conta." : "Publicação removida dos guardados.");
    } catch (error) {
      updatePost(post.id, { isSaved: !nextSaved });
      setNotice(error instanceof Error ? error.message : "Não foi possível guardar a publicação.");
    } finally {
      setBusy(false);
    }
  }

  async function togglePostComments(postId: string) {
    const next = !expandedComments[postId];
    setExpandedComments(current => ({ ...current, [postId]: next }));
    if (!next || comments[postId]) return;
    try {
      const response = await fetch("/api/community/comments?postId=" + encodeURIComponent(postId), {
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar os comentários.");
      setComments(current => ({ ...current, [postId]: data.comments ?? [] }));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível carregar os comentários.");
    }
  }

  async function submitPostComment(event: FormEvent<HTMLFormElement>, postId: string) {
    event.preventDefault();
    const body = commentDrafts[postId]?.trim() ?? "";
    if (!body) return;
    if (!isAuthenticated) {
      setNotice("Entra na tua conta para comentar.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/community/comments", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId, body }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível publicar o comentário.");
      const latestResponse = await fetch("/api/community/comments?postId=" + encodeURIComponent(postId), {
        credentials: "same-origin",
        cache: "no-store",
      });
      const latest = await latestResponse.json();
      if (!latestResponse.ok) throw new Error(latest.error ?? "O comentário foi enviado, mas a lista não actualizou.");
      setComments(current => ({ ...current, [postId]: latest.comments ?? [] }));
      setCommentDrafts(current => ({ ...current, [postId]: "" }));
      const currentPost = posts.find(item => item.id === postId);
      if (currentPost) updatePost(postId, { commentCount: currentPost.commentCount + 1 });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível enviar o comentário.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleFollow() {
    if (!isAuthenticated) {
      setNotice("Entra na tua conta para seguir este perfil.");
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

  async function toggleFeatured(post: ProfilePost) {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/artist/featured", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId: post.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível actualizar os destaques.");
      setFeatured(current => data.featured
        ? [...current, post].slice(0, 6)
        : current.filter(item => item.id !== post.id));
      setNotice(data.featured ? "Trabalho adicionado aos destaques." : "Trabalho retirado dos destaques.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível actualizar os destaques.");
    } finally {
      setBusy(false);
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
      setFeatured(current => current.filter(post => post.id !== postId));
      setStats(current => ({ ...current, posts: Math.max(0, current.posts - 1) }));
      setEditingPost(null);
      setNotice("Publicação removida do perfil.");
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
      const update = (items: ProfilePost[]) => items.map(post => post.id === postId
        ? { ...post, title: data.post.title, body: data.post.body }
        : post);
      setPosts(update);
      setFeatured(update);
      setEditingPost(null);
      setNotice("Publicação actualizada.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível guardar a publicação.");
    } finally {
      setBusy(false);
    }
  }

  function renderPost(post: ProfilePost) {
    const isFeatured = featured.some(item => item.id === post.id);
    return <article className="artist-profile-post" id={post.id} key={post.id}>
      <header className="artist-profile-post-head">
        <span className="artist-profile-post-category">{labels[post.contentType] ?? "Publicação"}</span>
        <time>{dateLabel(post.createdAt)}</time>
        {isOwner && <div className="artist-profile-post-owner-actions">
          <button type="button" onClick={() => void toggleFeatured(post)} disabled={busy}>
            {isFeatured ? "Retirar destaque" : "Destacar"}
          </button>
          <button type="button" onClick={() => beginPostEdit(post)}>Editar</button>
        </div>}
      </header>
      {editingPost === post.id ? <div className="artist-profile-post-edit">
        <label>Título<input value={draftTitle} onChange={e => setDraftTitle(e.target.value)} maxLength={160}/></label>
        <label>Texto<textarea value={draftBody} onChange={e => setDraftBody(e.target.value)} maxLength={5000} rows={5}/></label>
        <div><button type="button" className="artist-profile-delete-post" onClick={() => void removePost(post.id)} disabled={busy}>Remover publicação</button><button type="button" onClick={() => setEditingPost(null)} disabled={busy}>Cancelar</button><button type="button" onClick={() => void savePost(post.id)} disabled={busy}>{busy ? "A guardar…" : "Guardar"}</button></div>
      </div> : <>
        {post.title && <h3><HashtagText text={post.title}/></h3>}
        {post.body && <p className="artist-profile-post-body"><HashtagText text={post.body}/></p>}
        {post.mediaUrl && post.mediaType.startsWith("image/") && <Image className="artist-profile-post-image" src={post.mediaUrl} alt={"Imagem partilhada por " + artist.stageName} width={1200} height={900} unoptimized/>}
        {post.mediaUrl && post.mediaType.startsWith("video/") && <video className="artist-profile-post-video" src={post.mediaUrl} controls playsInline preload="metadata"/>}
        {post.mediaUrl && post.mediaType.startsWith("audio/") && <audio className="artist-profile-post-audio" src={post.mediaUrl} controls preload="metadata"/>}
        {post.externalUrl && <a className="artist-profile-external-link" href={post.externalUrl} target="_blank" rel="noreferrer">Abrir ligação ↗</a>}
      </>}
      <footer className="artist-profile-post-footer">
        <button type="button" className={post.myReaction ? "artist-profile-post-liked" : ""} onClick={() => void reactToPost(post)} onContextMenu={event => event.preventDefault()} disabled={busy} aria-pressed={Boolean(post.myReaction)}>
          {post.myReaction ? "♥ Gostei" : "♡ Gostei"} · {post.reactionCount}
        </button>
        <button type="button" onClick={() => void togglePostComments(post.id)}>Comentar · {post.commentCount}</button>
        <button type="button" className={post.isSaved ? "artist-profile-post-liked" : ""} onClick={() => void toggleBookmark(post)} onContextMenu={event => event.preventDefault()} disabled={busy} aria-pressed={post.isSaved}>{post.isSaved ? "▣ Guardado" : "▢ Guardar"}</button>
        <Link href={"/comunidade#" + post.id}>Ver no feed ↗</Link>
      </footer>
      {expandedComments[post.id] && <section className="artist-profile-comments" aria-label="Comentários da publicação">
        {(comments[post.id] ?? []).length === 0
          ? <p className="community-no-comments">Ainda não há comentários.</p>
          : (comments[post.id] ?? []).map(comment => <article className="community-comment" id={"comment-"+comment.id} key={comment.id}>
              <strong>{comment.author}</strong><p><HashtagText text={comment.body}/></p>
              <small>{dateLabel(comment.createdAt)}</small>
            </article>)}
        {isAuthenticated
          ? <form className="community-comment-form" onSubmit={event => void submitPostComment(event, post.id)}>
              <input value={commentDrafts[post.id] ?? ""} onChange={event => setCommentDrafts(current => ({ ...current, [post.id]: event.target.value }))} maxLength={2000} placeholder="Escreve um comentário…" required />
              <button type="submit" disabled={busy}>Enviar</button>
            </form>
          : <p className="latest-social-login">Entra na comunidade para comentar. <Link href="/artista">Entrar ↗</Link></p>}
      </section>}
    </article>;
  }

  function renderFeatured(post: ProfilePost) {
    return <article className="artist-profile-featured-card" key={post.id}>
      <Link href={"/comunidade#" + post.id} className="artist-profile-featured-media">
        {post.mediaUrl && post.mediaType.startsWith("image/")
          ? <Image src={post.mediaUrl} alt="" width={640} height={420} unoptimized/>
          : post.mediaUrl && post.mediaType.startsWith("video/")
            ? <video src={post.mediaUrl} muted playsInline preload="metadata"/>
            : <span>{post.mediaType.startsWith("audio/") || post.contentType === "music" ? "♫" : "✦"}</span>}
      </Link>
      <div className="artist-profile-featured-copy">
        <span>{labels[post.contentType] ?? "Trabalho"}</span>
        <strong>{post.title || "Trabalho em destaque"}</strong>
        {post.body && <p>{post.body}</p>}
        {isOwner && <button type="button" onClick={() => void toggleFeatured(post)} disabled={busy}>Retirar dos destaques</button>}
      </div>
    </article>;
  }

  const safeWebsite = (() => {
    try {
      const url = new URL(artist.link);
      return url.protocol === "https:" ? url.toString() : "";
    } catch { return ""; }
  })();
  const visibleSocialLinks = socialPlatforms.filter(([key]) => {
    const value = artist.socialLinks?.[key];
    return typeof value === "string" && value.startsWith("https://");
  });

  const emptyLabel = activeTab === "photos"
    ? "Ainda não há imagens públicas nesta secção."
    : activeTab === "music"
      ? "Ainda não há música publicada."
      : "Ainda não existem publicações públicas.";

  return <main className="artist-profile-page">
    <div className="artist-profile-shell">
      <section className="artist-profile-card">
        <div className="artist-profile-cover">
          {artist.coverPhotoUrl
            ? <Image src={artist.coverPhotoUrl} alt={"Capa de " + artist.stageName} fill priority unoptimized sizes="(max-width: 900px) 100vw, 1100px"/>
            : <div className="artist-profile-cover-empty"><span>CÓDIGO LÍRICO</span><strong>{artist.stageName}</strong><small>{typeLabel}</small></div>}
          {isOwner && <Link href="/artista?tab=profile" className="artist-profile-edit-cover">Editar capa</Link>}
        </div>
        <div className="artist-profile-identity">
          <div className="artist-profile-avatar">
            {artist.photoUrl
              ? <Image src={artist.photoUrl} alt={"Fotografia de " + artist.stageName} width={144} height={144} unoptimized/>
              : <span>{artist.stageName.slice(0, 2).toUpperCase()}</span>}
          </div>
          <div className="artist-profile-main-info">
            <div className="artist-profile-title-row">
              <div>
                <span className="artist-profile-type-badge">{typeLabel}</span>
                <h1>{artist.stageName}</h1>
                <p>{artist.headline || [artist.profileType === "artist" ? artist.genre : roleTags[0], artist.municipality].filter(Boolean).join(" · ")}</p>
              </div>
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
            {artist.bio && <p className="artist-profile-bio"><HashtagText text={artist.bio}/></p>}
            {visibleSocialLinks.length > 0 && <nav className="artist-profile-social-links" aria-label="Redes sociais">
              {visibleSocialLinks.map(([key, label]) => <a key={key} href={artist.socialLinks[key]} target="_blank" rel="noreferrer">{label} ↗</a>)}
            </nav>}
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
        {isOwner && <Link href="/comunidade?composer=1" className="artist-profile-new-post">Publicar ＋</Link>}
      </nav>

      {activeTab === "posts" && featured.length > 0 && <section className="artist-profile-featured">
        <div className="artist-profile-featured-heading">
          <div><span className="artist-profile-section-kicker">ESCOLHIDOS PELO PERFIL</span><h2>Destaques</h2></div>
          <span>{featured.length} / 6</span>
        </div>
        <div className="artist-profile-featured-grid">{featured.map(renderFeatured)}</div>
      </section>}

      <div className="artist-profile-content">
        <aside className="artist-profile-sidebar">
          <section className="artist-profile-info-card">
            <span className="artist-profile-section-kicker">APRESENTAÇÃO</span>
            <h2>{artist.profileType === "member" ? "Perfil da comunidade" : "Sobre"}</h2>
            <p>{artist.bio ? <HashtagText text={artist.bio}/> : "Ainda não foi adicionada uma apresentação."}</p>
            <dl>
              {artist.municipality && <div><dt>Localização</dt><dd>{artist.municipality}</dd></div>}
              {artist.genre && <div><dt>{artist.profileType === "artist" ? "Estilo" : "Área"}</dt><dd>{artist.genre}</dd></div>}
              <div><dt>Perfil</dt><dd>{typeLabel}</dd></div>
            </dl>
            {roleTags.length > 0 && <div className="artist-profile-role-tags">{roleTags.map(role => <span key={role}>{role}</span>)}</div>}
            {safeWebsite && <a href={safeWebsite} target="_blank" rel="noreferrer">Website / portefólio ↗</a>}
          </section>
          <section className="artist-profile-info-card artist-profile-community-card">
            <span className="artist-profile-section-kicker">COMUNIDADE</span>
            <strong>{stats.followers.toLocaleString("pt-AO")}</strong>
            <p>pessoas acompanham {artist.profileType === "organization" ? "a actividade de" : "o perfil de"} {artist.stageName}</p>
            {isOwner && <Link href="/artista">Painel de gestão ↗</Link>}
          </section>
        </aside>

        <section className="artist-profile-main-column">
          {activeTab === "about"
            ? <section className="artist-profile-info-card artist-profile-about-panel">
                <span className="artist-profile-section-kicker">APRESENTAÇÃO COMPLETA</span>
                <h2>{artist.stageName}</h2>
                {artist.headline && <p className="artist-profile-headline-about">{artist.headline}</p>}
                <p>{artist.bio ? <HashtagText text={artist.bio}/> : "Ainda não foi adicionada uma apresentação."}</p>
                <dl>
                  {artist.municipality && <div><dt>Município</dt><dd>{artist.municipality}</dd></div>}
                  {artist.genre && <div><dt>{artist.profileType === "artist" ? "Género / estilo" : "Área de actividade"}</dt><dd>{artist.genre}</dd></div>}
                  <div><dt>Tipo de perfil</dt><dd>{typeLabel}</dd></div>
                </dl>
                {roleTags.length > 0 && <div className="artist-profile-role-tags">{roleTags.map(role => <span key={role}>{role}</span>)}</div>}
                {visibleSocialLinks.length > 0 && <nav className="artist-profile-social-links">{visibleSocialLinks.map(([key,label]) => <a key={key} href={artist.socialLinks[key]} target="_blank" rel="noreferrer">{label} ↗</a>)}</nav>}
                {safeWebsite && <a href={safeWebsite} target="_blank" rel="noreferrer">Website / portefólio ↗</a>}
              </section>
            : visiblePosts.length === 0
              ? <div className="artist-profile-empty"><span>✦</span><strong>{emptyLabel}</strong><p>Quando {artist.stageName} partilhar novos trabalhos, vão aparecer aqui.</p>{isOwner && <Link href="/comunidade?composer=1">Criar primeira publicação ↗</Link>}</div>
              : <div className={"artist-profile-post-list" + (activeTab === "photos" ? " is-photo-grid" : "")}>{visiblePosts.map(renderPost)}</div>}
        </section>
      </div>
      {notice && <p className="artist-profile-notice" role="status">{notice}</p>}
      <footer className="artist-profile-footer"><Link href="/comunidade">Voltar à comunidade</Link><span>© {new Date().getFullYear()} Código Lírico · Lunda Sul</span></footer>
    </div>
  </main>;
}
