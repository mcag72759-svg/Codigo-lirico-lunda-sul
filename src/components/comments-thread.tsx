"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { commentAction, deleteCommentAction, toggleCommentLikeAction } from "@/app/actions/social";
import { ActionForm } from "@/components/action-form";
import { Avatar } from "@/components/avatar";
import { ReportForm } from "@/components/report-form";
import { timeAgo } from "@/lib/format";
import type { CommentItem } from "@/lib/queries/posts";

type Me = { id: string; canModerate: boolean };
type Props = { postId: string; comments: CommentItem[]; me: Me | null };

export function CommentsThread({ postId, comments, me }: Props) {
  const roots = useMemo(() => comments.filter((comment) => !comment.parentId), [comments]);
  const byParent = useMemo(() => {
    const map = new Map<string, CommentItem[]>();
    for (const comment of comments) {
      if (!comment.parentId) continue;
      map.set(comment.parentId, [...(map.get(comment.parentId) ?? []), comment]);
    }
    return map;
  }, [comments]);

  return (
    <section className="stack" aria-label="Comentários">
      {me ? (
        <ActionForm action={commentAction} submitLabel="Comentar" resetOnSuccess buttonClassName="btn small">
          <input type="hidden" name="postId" value={postId} />
          <textarea name="body" rows={2} maxLength={1000} placeholder="Escreva um comentário…" aria-label="Comentário" required />
        </ActionForm>
      ) : (
        <p className="muted small">
          <a href="/entrar">Entre</a> para comentar.
        </p>
      )}

      {roots.length === 0 && <p className="empty">Ainda sem comentários.</p>}

      <ul className="list">
        {roots.map((comment) => (
          <CommentNode key={comment.id} comment={comment} postId={postId} me={me} byParent={byParent} depth={0} />
        ))}
      </ul>
    </section>
  );
}

type NodeProps = {
  comment: CommentItem;
  postId: string;
  me: Me | null;
  byParent: Map<string, CommentItem[]>;
  depth: number;
};

function CommentNode({ comment, postId, me, byParent, depth }: NodeProps) {
  const router = useRouter();
  const [replying, setReplying] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [, startTransition] = useTransition();
  const replies = byParent.get(comment.id) ?? [];
  const canDelete = me ? me.id === comment.author.id || me.canModerate : false;

  function toggleLike() {
    startTransition(async () => {
      await toggleCommentLikeAction(comment.id);
      router.refresh();
    });
  }

  function remove() {
    if (!window.confirm("Apagar este comentário?")) return;
    startTransition(async () => {
      await deleteCommentAction(comment.id);
      router.refresh();
    });
  }

  return (
    <li className="comment" style={{ marginLeft: depth > 0 ? 8 : 0 }}>
      <Avatar src={comment.author.avatarUrl} name={comment.author.displayName} size={32} />
      <div className="comment-main">
        <div className="small">
          <strong>{comment.author.displayName}</strong>{" "}
          <span className="muted">· {timeAgo(comment.createdAt)}</span>
        </div>
        <p className="comment-body">{comment.body}</p>

        {me && (
          <div className="comment-actions">
            <button type="button" className="link-btn" onClick={toggleLike} aria-pressed={comment.viewerLiked}>
              {comment.viewerLiked ? "Gostado" : "Gostar"}
              {comment.likes > 0 && ` · ${comment.likes}`}
            </button>
            <button type="button" className="link-btn" onClick={() => setReplying(!replying)}>
              Responder
            </button>
            <button type="button" className="link-btn" onClick={() => setReporting(!reporting)}>
              Denunciar
            </button>
            {canDelete && (
              <button type="button" className="link-btn danger" onClick={remove}>
                Apagar
              </button>
            )}
          </div>
        )}

        {replying && me && (
          <div className="comment-form">
            <ActionForm action={commentAction} submitLabel="Responder" resetOnSuccess buttonClassName="btn small">
              <input type="hidden" name="postId" value={postId} />
              <input type="hidden" name="parentId" value={comment.id} />
              <textarea name="body" rows={2} maxLength={1000} placeholder={`Responder a ${comment.author.displayName}…`} aria-label="Resposta" required />
            </ActionForm>
          </div>
        )}

        {reporting && me && (
          <div className="comment-form">
            <ReportForm targetType="comentario" targetId={comment.id} />
          </div>
        )}

        {replies.length > 0 && (
          <ul className="list comment-replies">
            {replies.map((reply) => (
              <CommentNode key={reply.id} comment={reply} postId={postId} me={me} byParent={byParent} depth={depth + 1} />
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
