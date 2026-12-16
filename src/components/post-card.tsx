import Link from "next/link";
import { toggleBookmarkAction } from "@/app/actions/posts";
import { CreatorIdentity } from "@/components/creator-identity";
import { Icon } from "@/components/icons";
import { MediaView } from "@/components/media-view";
import { PostMenu } from "@/components/post-menu";
import { ReactionButton } from "@/components/reaction-button";
import { RepostButton } from "@/components/repost-button";
import { SubmitButton } from "@/components/submit-button";
import { ViewTracker } from "@/components/view-tracker";
import { POST_KIND_LABELS, REACTION_EMOJI, type PostKind, type ReactionKind } from "@/lib/constants";
import { formatCount, formatWhen, timeAgo } from "@/lib/format";
import type { PostItem } from "@/lib/queries/posts";

export type Me = { id: string; canModerate: boolean };

type Props = { post: PostItem; me: Me | null; detail?: boolean };

export function PostCard({ post, me, detail = false }: Props) {
  const { author } = post;
  const isOwner = me?.id === author.id;
  const topReactions = (Object.entries(post.reactions) as [ReactionKind, number][])
    .filter(([, total]) => total > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  const commentsLabel = post.commentCount === 1 ? "comentário" : "comentários";

  return (
    <article className="card post">
      {me && <ViewTracker postId={post.id} />}

      <header className="post-head">
        <CreatorIdentity
          displayName={author.displayName}
          username={author.username}
          avatarUrl={author.avatarUrl}
          verified={author.verified}
          accountType={author.accountType}
          dateLabel={timeAgo(post.createdAt)}
          dateTime={post.createdAt.toISOString()}
          size={44}
        />
        <span className="kind-badge post-kind-badge">
          {POST_KIND_LABELS[post.kind as PostKind] ?? post.kind}
        </span>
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
      {post.body && (post.body.length > 260 && !detail ? (
        <details className="post-body-toggle">
          <summary>
            <span className="post-body-preview">{post.body}</span>
            <span className="post-body-more">Ver mais</span>
            <span className="post-body-less">Ver menos</span>
          </summary>
          <p className="post-body-full">{post.body}</p>
        </details>
      ) : (
        <p className="post-body">{post.body}</p>
      ))}

      {post.mediaUrl && post.mediaKind && (
        <div className="post-media">
          <MediaView
            url={post.mediaUrl}
            kind={post.mediaKind}
            title={post.title ?? undefined}
            coverUrl={post.coverUrl ?? author.avatarUrl}
            artistName={author.displayName}
            postId={post.id}
          />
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
          <Link className="action" href="/entrar">Entrar para reagir</Link>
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
