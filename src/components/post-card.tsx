import Link from "next/link";
import { toggleBookmarkAction } from "@/app/actions/posts";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icons";
import { MediaView } from "@/components/media-view";
import { PostMenu } from "@/components/post-menu";
import { ReactionButton } from "@/components/reaction-button";
import { RepostButton } from "@/components/repost-button";
import { SubmitButton } from "@/components/submit-button";
import { ViewTracker } from "@/components/view-tracker";
import {
  ACCOUNT_TYPE_LABELS,
  POST_KIND_LABELS,
  REACTION_EMOJI,
  type AccountType,
  type PostKind,
  type ReactionKind,
} from "@/lib/constants";
import { formatCount, formatWhen, timeAgo } from "@/lib/format";
import type { PostItem } from "@/lib/queries/posts";

export type Me = { id: string; canModerate: boolean };

type Props = { post: PostItem; me: Me | null; detail?: boolean };

export function PostCard({ post, me, detail = false }: Props) {
  const { author } = post;
  const isOwner = me?.id === author.id;
  const topReactions = (Object.entries(post.reactions) as [ReactionKind, number][])
    .filter(([, total]) => total > 0)
    .slice(0, 3);
  const commentsLabel = post.commentCount === 1 ? "comentário" : "comentários";

  return (
    <article className="card post">
      {me && <ViewTracker postId={post.id} />}

      <header className="post-head">
        <Link href={`/perfil/${author.username}`} aria-label={`Perfil de ${author.displayName}`}>
          <Avatar src={author.avatarUrl} name={author.displayName} />
        </Link>
        <div className="post-meta">
          <Link href={`/perfil/${author.username}`} className="author">
            {author.displayName}
            {author.verified && <span className="verified" title="Conta verificada" aria-label="Verificada">✔</span>}
          </Link>
          <span className="muted small">
            {timeAgo(post.createdAt)} · {ACCOUNT_TYPE_LABELS[author.accountType as AccountType] ?? "Criador"}
          </span>
        </div>
        <span className="kind-badge">{POST_KIND_LABELS[post.kind as PostKind] ?? post.kind}</span>
        {me && (
          <PostMenu
            postId={post.id}
            canDelete={isOwner || me.canModerate}
            saved={post.viewerSaved}
            redirectAfterDelete={detail ? "/" : undefined}
          />
        )}
      </header>

      {post.title && <h2 className="post-title">{post.title}</h2>}
      {post.body && <p className="post-body">{post.body}</p>}

      {post.mediaUrl && post.mediaKind && (
        <div className="post-media">
          <MediaView url={post.mediaUrl} kind={post.mediaKind} title={post.title ?? undefined} />
        </div>
      )}

      {post.linkUrl && (
        <a className="link-card" href={post.linkUrl} target="_blank" rel="noopener noreferrer nofollow">
          {post.linkUrl}
        </a>
      )}

      {post.eventAt && (
        <p className="event-line">
          <Icon name="calendar" size={16} /> {formatWhen(post.eventAt)}
          {post.location ? ` · ${post.location}` : ""}
        </p>
      )}

      <div className="summary">
        <span>
          {topReactions.map(([kind]) => REACTION_EMOJI[kind]).join(" ")}
          {post.reactionCount > 0 && ` ${formatCount(post.reactionCount)}`}
        </span>
        <span>
          {formatCount(post.commentCount)} {commentsLabel}
        </span>
      </div>

      <footer className="post-actions">
        {me ? (
          <ReactionButton postId={post.id} viewerReaction={post.viewerReaction} />
        ) : (
          <Link className="action" href="/entrar">Reagir</Link>
        )}
        <Link className="action" href={`/publicacao/${post.id}`}>
          <Icon name="message" size={18} /> Comentar
        </Link>
        {me ? (
          <RepostButton postId={post.id} reposted={post.viewerReposted} count={post.repostCount} />
        ) : (
          <Link className="action" href="/entrar">Repostar</Link>
        )}
        {me ? (
          <form action={toggleBookmarkAction.bind(null, post.id)} className="action-form">
            <SubmitButton className={`action${post.viewerSaved ? " on" : ""}`}>
              <Icon name="bookmark" size={18} /> {post.viewerSaved ? "Guardado" : "Guardar"}
            </SubmitButton>
          </form>
        ) : (
          <Link className="action" href="/entrar">Guardar</Link>
        )}
      </footer>
    </article>
  );
}
