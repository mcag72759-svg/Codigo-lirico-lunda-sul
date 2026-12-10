"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { Globe2, LockKeyhole, Music2, Play } from "lucide-react";
import type { FormEvent } from "react";
import ReactionBar from "./reaction-bar";
import PostMenu, { type MenuAction } from "./post-menu";
import { deleteOwnPostAction, setOwnPostFeaturedAction, setPostBookmarkAction, updateOwnPostAction, updateOwnPostVisibilityAction } from "@/lib/actions/post-actions";

export type PostCardVariant = "feed" | "library" | "profile" | "detail";
export type PostCardData = {
  id: string; title?: string; body?: string; description?: string; contentType?: string; type?: string;
  author?: string; artist?: string; authorId?: string | null; municipality?: string; city?: string; genre?: string;
  photoUrl?: string; avatarUrl?: string; mediaUrl?: string; mediaType?: string; audioUrl?: string; imageUrl?: string;
  externalUrl?: string; link?: string; createdAt?: string | Date; visibility?: string; status?: string;
  reactionCount?: number; reactionSummary?: { reaction: string; count: number }[]; commentCount?: number; viewCount?: number;
  myReaction?: string | null; isMine?: boolean; isFollowing?: boolean; isSaved?: boolean; isAuthenticated?: boolean; isAdmin?: boolean; featured?: boolean; recommendationReason?: string | null;
};
type Props = { post: PostCardData; variant?: PostCardVariant; onFollow?: (authorId: string) => void; onPostDeleted?: (postId: string) => void; onPostUpdated?: (postId: string, update: Partial<PostCardData>) => void };
type Comment = { id: string; body: string; createdAt: string; authorId: string; author: string; photoUrl: string };
const labels: Record<string,string> = { music:"Música", photo:"Foto", gallery:"Foto", video:"Vídeo", poetry:"Poesia", opportunity:"Oportunidade", announcement:"Anúncio", advertisement:"Anúncio", partnership:"Parceria", link:"Link", flyer:"Panfleto", text:"Texto", general:"Texto", article:"Texto", event:"Oportunidade", podcast:"Música", organization:"Parceria" };
function timeAgo(value?: string | Date) {
  if (!value) return "agora";
  const seconds = Math.round(((value instanceof Date ? value : new Date(value)).getTime() - Date.now()) / 1000);
  const units: [number, Intl.RelativeTimeFormatUnit][] = [[31536000,"year"],[2592000,"month"],[604800,"week"],[86400,"day"],[3600,"hour"],[60,"minute"]];
  const format = new Intl.RelativeTimeFormat("pt-PT", { numeric:"auto" });
  for (const [size, unit] of units) if (Math.abs(seconds) >= size || unit === "minute") return format.format(Math.round(seconds / size), unit);
  return "agora";
}
function shape(raw: PostCardData) {
  const body = (raw.body ?? raw.description ?? "").trim();
  const title = (raw.title ?? "").trim();
  const mediaUrl = raw.mediaUrl || raw.audioUrl || raw.imageUrl || "";
  let mediaType = raw.mediaType || "";
  if (!mediaType && raw.audioUrl) mediaType = /\.(mp4|webm|mov)(\?|$)/i.test(raw.audioUrl) ? "video" : /\.(mp3|m4a|wav|ogg)(\?|$)/i.test(raw.audioUrl) ? "audio" : "image";
  if (!mediaType && (raw.type === "music" || raw.type === "podcast")) mediaType = "audio";
  if (!mediaType && raw.type === "video") mediaType = "video";
  if (!mediaType && mediaUrl) {
    const path = mediaUrl.split(/[?#]/, 1)[0].toLowerCase();
    if (/\\.(mp3|m4a|wav|ogg|oga|aac|flac)$/.test(path)) mediaType = "audio";
    else if (/\\.(mp4|webm|mov|ogv)$/.test(path)) mediaType = "video";
    else if (/\\.(jpg|jpeg|png|webp|gif|avif)$/.test(path)) mediaType = "image";
  }
  return { ...raw, body, title, mediaUrl, mediaType, author: raw.author || raw.artist || "Criador", type: raw.contentType || raw.type || "text" };
}

export default function PostCard({ post: raw, variant = "feed", onFollow, onPostDeleted, onPostUpdated }: Props) {
  const post = shape(raw);
  const [captionOpen, setCaptionOpen] = useState(variant === "detail");
  const [commentsOpen, setCommentsOpen] = useState(variant === "detail");
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [featured, setFeatured] = useState(Boolean(post.featured));
  const [saved, setSaved] = useState(Boolean(post.isSaved));
  const [visibility, setVisibility] = useState(post.visibility || "public");
  const [notice, setNotice] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [titleDraft, setTitleDraft] = useState(post.title);
  const [bodyDraft, setBodyDraft] = useState(post.body);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const isVideo = post.mediaType.startsWith("video") || post.type === "video";
  const isAudio = post.mediaType.startsWith("audio") || post.type === "music" || post.type === "podcast";
  const isImage = post.mediaType.startsWith("image") || (!isAudio && !isVideo && Boolean(post.mediaUrl));
  const repeatedTitle = Boolean(post.title && post.body.toLocaleLowerCase("pt-PT").startsWith(post.title.toLocaleLowerCase("pt-PT")));
  const authorHref = post.authorId ? "/perfil/" + encodeURIComponent(post.authorId) : "/perfil";
  const url = "/publicacao/" + encodeURIComponent(post.id);

  async function loadComments() {
    const response = await fetch("/api/community/comments?postId=" + encodeURIComponent(post.id), { credentials:"same-origin", cache:"no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Não foi possível carregar os comentários.");
    setComments(data.comments || []);
  }
  async function toggleComments() {
    const next = !commentsOpen; setCommentsOpen(next);
    if (next && comments === null) { try { await loadComments(); } catch (error) { setNotice(error instanceof Error ? error.message : "Falha ao carregar comentários."); } }
  }
  async function comment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!draft.trim() || busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/community/comments", { method:"POST", credentials:"same-origin", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ postId:post.id, body:draft.trim() }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Não foi possível comentar.");
      setDraft(""); await loadComments(); onPostUpdated?.(post.id, { commentCount:(post.commentCount || 0) + 1 });
    } catch (error) { setNotice(error instanceof Error ? error.message : "O comentário falhou."); }
    finally { setBusy(false); }
  }
  async function share() {
    const shareUrl = new URL(url, window.location.origin).toString();
    try { if (navigator.share) await navigator.share({ title:post.title || labels[post.type] || "Publicação", text:post.body.slice(0,160), url:shareUrl }); else { await navigator.clipboard.writeText(shareUrl); setNotice("Ligação copiada."); } }
    catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) setNotice("Não foi possível partilhar."); }
  }
  async function reportOrHide(type: "report" | "hide") {
    setBusy(true);
    try {
      const response = await fetch(type === "report" ? "/api/community/report" : "/api/community/feedback", { method:"POST", credentials:"same-origin", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(type === "report" ? { targetType:"post", targetId:post.id, reason:"Conteúdo para revisão." } : { postId:post.id, feedback:"hide" }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Não foi possível concluir.");
      setNotice(type === "hide" ? "Publicação ocultada do teu feed." : "Denúncia enviada.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Falha na acção."); }
    finally { setBusy(false); }
  }
  async function menuAction(action: MenuAction) {
    if (action === "share") { await share(); return; }
    if (action === "copy") { try { await navigator.clipboard.writeText(new URL(url, window.location.origin).toString()); setNotice("Ligação copiada."); } catch { setNotice("Não foi possível copiar."); } return; }
    if (action === "download") { if (post.mediaUrl) { const a = document.createElement("a"); a.href = post.mediaUrl; a.download = ""; a.click(); } return; }
    if (action === "report" || action === "hide") { await reportOrHide(action); return; }
    if (action === "edit") { setEditOpen(true); return; }
    if (action === "feature") { setBusy(true); try { const result = await setOwnPostFeaturedAction(post.id, !featured); setFeatured(result.featured); onPostUpdated?.(post.id,{featured:result.featured}); } catch (error) { setNotice(error instanceof Error ? error.message : "Falha ao fixar."); } finally { setBusy(false); } return; }
    if (action === "visibility") { const next = visibility === "followers" ? "public" : "followers"; setBusy(true); try { const result = await updateOwnPostVisibilityAction(post.id,next); setVisibility(result.visibility); onPostUpdated?.(post.id,{visibility:next}); } catch (error) { setNotice(error instanceof Error ? error.message : "Falha ao alterar visibilidade."); } finally { setBusy(false); } return; }
    if (action === "delete") { if (!window.confirm("Apagar esta publicação?")) return; setBusy(true); try { await deleteOwnPostAction(post.id); onPostDeleted?.(post.id); } catch (error) { setNotice(error instanceof Error ? error.message : "Falha ao apagar."); } finally { setBusy(false); } return; }
    if (action === "save") {
      const next = !saved;
      setBusy(true);
      try { await setPostBookmarkAction(post.id, next); setSaved(next); onPostUpdated?.(post.id,{isSaved:next}); }
      catch (error) { setNotice(error instanceof Error ? error.message : "Não foi possível guardar."); }
      finally { setBusy(false); }
      return;
    }
    if (action === "warn" || action === "suspend" || action === "remove") {
      if (!window.confirm("Confirmas esta acção de moderação?")) return;
      setBusy(true);
      try {
        const response = await fetch("/api/admin/community-moderation", { method:"POST", credentials:"same-origin", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ action, postId:post.id, artistId:post.authorId, reason:"Acção administrativa após revisão." }) });
        const data = await response.json(); if (!response.ok) throw new Error(data.error || "A moderação falhou.");
        if (action === "remove") onPostDeleted?.(post.id); else setNotice(action === "warn" ? "Aviso enviado." : "Conta suspensa.");
      } catch (error) { setNotice(error instanceof Error ? error.message : "Falha na moderação."); }
      finally { setBusy(false); }
    }
  }
  async function edit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    try { await updateOwnPostAction({ postId:post.id, title:titleDraft, body:bodyDraft }); onPostUpdated?.(post.id,{title:titleDraft,body:bodyDraft}); setEditOpen(false); setNotice("Publicação actualizada."); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Falha ao editar."); }
    finally { setBusy(false); }
  }
  async function play() {
    const media = isVideo ? video.current : audio.current;
    if (!media) return;
    try { if (media.paused) await media.play(); else media.pause(); } catch { setNotice("Não foi possível reproduzir."); }
  }

  const short = variant === "library";
  return <article id={"post-" + post.id} className={"cl-post-card cl-post-card-" + variant} data-post-id={post.id}>
    <header className="cl-post-head">
      <Link href={authorHref} className="cl-post-avatar" aria-label={"Abrir perfil de " + post.author}>
        {post.photoUrl || post.avatarUrl ? <Image src={post.photoUrl || post.avatarUrl || ""} alt="" width={44} height={44} unoptimized /> : post.author.slice(0,2).toUpperCase()}
      </Link>
      <div className="cl-post-author"><Link href={authorHref}>{post.author}</Link>
        <span>{[post.genre, post.municipality || post.city].filter(Boolean).join(" · ") || "Criador"}</span>
        <small>{timeAgo(post.createdAt)} · {visibility === "followers" ? <LockKeyhole size={13} aria-label="Só seguidores" /> : <Globe2 size={13} aria-label="Público" />}</small>
      </div>
      {post.isFollowing === false && post.authorId && !post.isMine && post.isAuthenticated && onFollow && <button className="cl-post-follow" type="button" onClick={() => onFollow(post.authorId || "")}>Seguir</button>}
      <PostMenu isSaved={saved} isOwner={Boolean(post.isMine && !post.isAdmin)} isAdmin={Boolean(post.isAdmin)} hasAttachment={Boolean(post.mediaUrl)} featured={featured} visibility={visibility} onAction={menuAction} />
    </header>
    <span className="cl-post-type">{labels[post.type] || "Texto"}</span>
    {post.recommendationReason && <p className="cl-post-recommendation">{post.recommendationReason}</p>}
    {post.mediaUrl && (isImage || isAudio || isVideo) && <div className={"cl-post-media " + (isVideo ? "is-video" : "is-square")}>
      {isImage && <Image src={post.mediaUrl} alt={post.title || "Multimédia de " + post.author} fill sizes="(max-width:760px) 100vw, 680px" unoptimized={!post.mediaUrl.includes("blob.vercel-storage.com")} />}
      {isAudio && <div className="cl-post-audio-cover">{post.imageUrl ? <Image src={post.imageUrl} alt="" fill sizes="(max-width:760px) 100vw,680px" unoptimized /> : <Music2 size={42} />}
        <button type="button" className="cl-media-play" aria-label="Reproduzir música" onClick={() => void play()}><Play size={25} fill="currentColor" /></button>
        <audio ref={audio} src={post.mediaUrl} preload="none" controls onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      </div>}
      {isVideo && <div className="cl-post-video-frame"><video ref={video} src={post.mediaUrl} controls playsInline preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
        {!playing && <button type="button" className="cl-media-play cl-video-play" aria-label="Reproduzir vídeo" onClick={() => void play()}><Play size={26} fill="currentColor" /></button>}
      </div>}
    </div>}
    {post.title && !repeatedTitle && <h3 className="cl-post-title"><Link href={url}>{post.title}</Link></h3>}
    {post.body && <div className="cl-post-caption"><p className={captionOpen ? "" : "is-clamped"}>{post.body}</p>{post.body.length > 140 && <button type="button" onClick={() => setCaptionOpen(value => !value)}>{captionOpen ? "Ver menos" : "Ver mais"}</button>}</div>}
    {(post.externalUrl || post.link) && <a href={post.externalUrl || post.link} className="cl-post-external-link" target="_blank" rel="noreferrer">Abrir ligação ↗</a>}
    <ReactionBar key={saved ? "saved" : "not-saved"} postId={post.id} reaction={post.myReaction || null} count={post.reactionCount || 0} summary={post.reactionSummary || []} commentCount={post.commentCount || 0} saved={saved} disabled={!post.isAuthenticated || busy} onComment={() => void toggleComments()} onShare={() => void share()} onSavedChange={(next)=>{setSaved(next);onPostUpdated?.(post.id,{isSaved:next});}} />
    {commentsOpen && <section className="cl-post-comments" aria-label="Comentários">
      {comments === null ? <p>A carregar comentários…</p> : !comments.length ? <p>Ainda não há comentários.</p> : comments.map(item => <article className="cl-post-comment" key={item.id}><strong>{item.author}</strong><p>{item.body}</p><small>{timeAgo(item.createdAt)}</small></article>)}
      {post.isAuthenticated && <form className="cl-comment-form" onSubmit={comment}><input value={draft} onChange={event => setDraft(event.target.value)} placeholder="Escreve um comentário…" maxLength={2000} required /><button type="submit" disabled={busy}>Enviar</button></form>}
    </section>}
    {editOpen && <div className="cl-post-edit-layer" role="dialog" aria-modal="true" aria-label="Editar publicação"><form className="cl-post-edit-form" onSubmit={edit}>
      <h3>Editar publicação</h3><label>Título<input value={titleDraft} onChange={event => setTitleDraft(event.target.value)} maxLength={160} required /></label>
      <label>Texto<textarea value={bodyDraft} onChange={event => setBodyDraft(event.target.value)} maxLength={5000} rows={5} /></label>
      <div><button type="button" onClick={() => setEditOpen(false)}>Cancelar</button><button type="submit" disabled={busy}>Guardar alterações</button></div>
    </form></div>}
    {short && <small className="cl-library-label">Biblioteca</small>}
    {notice && <p className="cl-post-notice" role="status">{notice}</p>}
  </article>;
}
