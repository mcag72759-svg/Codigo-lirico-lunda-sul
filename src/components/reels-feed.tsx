"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PostMenu } from "@/components/post-menu";
import { CreatorIdentity } from "@/components/creator-identity";
import { ReelFollowButton } from "@/components/reel-follow-button";
import { ReactionButton } from "@/components/reaction-button";
import { RepostButton } from "@/components/repost-button";
import { ViewTracker } from "@/components/view-tracker";
import { formatCount, timeAgo } from "@/lib/format";
import type { PostItem } from "@/lib/queries/posts";

type Viewer = { id: string; username: string } | null;

export function ReelsFeed({ posts, user }: { posts: PostItem[]; user: Viewer }) {
  const router = useRouter();
  const videos = useRef(new Map<string, HTMLVideoElement>());
  const pausedRef = useRef(false);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.65) {
          if (!reduceMotion && !pausedRef.current) void video.play().catch(() => undefined);
          else video.pause();
        } else {
          video.pause();
        }
      }
    }, { threshold: [0, 0.35, 0.65, 1] });

    for (const video of videos.current.values()) observer.observe(video);
    return () => observer.disconnect();
  }, [posts]);

  useEffect(() => {
    for (const video of videos.current.values()) {
      video.muted = muted;
      if (paused) video.pause();
    }
  }, [muted, paused]);

  async function share(post: PostItem) {
    const url = `${window.location.origin}/publicacao/${post.id}`;
    const title = post.title || `Vídeo de ${post.author.displayName}`;
    try {
      if (navigator.share) await navigator.share({ title, text: post.body.slice(0, 160), url });
      else {
        await navigator.clipboard.writeText(url);
        window.alert("Ligação copiada.");
      }
    } catch {
      // O utilizador pode cancelar a partilha sem gerar erro.
    }
  }

  return (
    <section className="reel-feed" aria-label="Vídeos curtos">
      {posts.map((post) => (
        <article className="reel-card" key={post.id}>
          <ViewTracker postId={post.id} />
          <video
            ref={(node) => {
              if (node) videos.current.set(post.id, node);
              else videos.current.delete(post.id);
            }}
            className="reel-video"
            src={post.mediaUrl ?? undefined}
            muted={muted}
            loop
            playsInline
            preload="metadata"
            aria-label={post.title || `Vídeo de ${post.author.displayName}`}
            onClick={(event) => {
              const video = event.currentTarget;
              if (video.paused) {
                pausedRef.current = false;
                void video.play().catch(() => undefined);
                setPaused(false);
              } else {
                pausedRef.current = true;
                video.pause();
                setPaused(true);
              }
            }}
          />
          <div className="reel-shade" aria-hidden="true" />
          <button type="button" className="reel-sound" onClick={() => setMuted((value) => !value)} aria-label={muted ? "Activar som" : "Silenciar vídeo"}>
            {muted ? "Som desligado" : "Som ligado"}
          </button>

          <div className="reel-copy">
            <div className="reel-author-row">
              <CreatorIdentity
                displayName={post.author.displayName}
                username={post.author.username}
                avatarUrl={post.author.avatarUrl}
                verified={post.author.verified}
                accountType={post.author.accountType}
                size={42}
                tone="reel"
              />
              {user && user.id !== post.author.id && (
                <ReelFollowButton userId={post.author.id} following={Boolean(post.author.viewerFollows)} />
              )}
            </div>
            {post.title && <h2>{post.title}</h2>}
            {post.body && <p>{post.body}</p>}
            <span className="reel-meta">
              {timeAgo(post.createdAt)} <span aria-hidden="true">·</span> {formatCount(post.viewCount ?? 0)} visualizações
            </span>
          </div>

          <aside className="reel-actions" aria-label="Interacções com o vídeo">
            {user ? (
              <ReactionButton postId={post.id} viewerReaction={post.viewerReaction} />
            ) : (
              <Link className="reel-action-link" href="/entrar">Gostar</Link>
            )}
            <Link className="reel-action-link" href={`/publicacao/${post.id}`}>
              <span aria-hidden="true">◌</span><span>Comentar</span><small>{formatCount(post.commentCount)}</small>
            </Link>
            {user ? (
              <RepostButton postId={post.id} reposted={post.viewerReposted} count={post.repostCount} compact />
            ) : (
              <Link className="reel-action-link" href="/entrar">Repostar</Link>
            )}
            <button type="button" className="reel-action-link" onClick={() => void share(post)}>
              <span aria-hidden="true">↗</span><span>Partilhar</span>
            </button>
            {user && (
              <>
                <PostMenu
                  postId={post.id}
                  canDelete={user?.id === post.author.id}
                  canEdit={user?.id === post.author.id}
                  title={post.title}
                  body={post.body}
                  linkUrl={post.linkUrl}
                  saved={post.viewerSaved}
                />
              </>
            )}
          </aside>
        </article>
      ))}
      <div className="reels-end">
        <p className="muted small">Estás em dia com os vídeos disponíveis.</p>
        <button type="button" className="btn ghost" onClick={() => router.refresh()}>Actualizar vídeos</button>
      </div>
    </section>
  );
}
