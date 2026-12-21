"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { deletePostAction, toggleBookmarkAction, updatePostAction } from "@/app/actions/posts";
import { ActionForm } from "@/components/action-form";
import { setFeedFeedbackAction } from "@/app/actions/social";
import { Icon } from "@/components/icons";
import { ReportForm } from "@/components/report-form";

type Props = {
  postId: string;
  canDelete: boolean;
  canEdit: boolean;
  title: string | null;
  body: string;
  linkUrl: string | null;
  saved: boolean;
  redirectAfterDelete?: string;
};

export function PostMenu({ postId, canDelete, canEdit, title, body, linkUrl, saved, redirectAfterDelete }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [isSaved, setIsSaved] = useState(saved);
  const [copied, setCopied] = useState(false);
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  function save() {
    setIsSaved(!isSaved);
    setOpen(false);
    startTransition(async () => {
      await toggleBookmarkAction(postId);
      router.refresh();
    });
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/publicacao/${postId}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function remove() {
    if (!window.confirm("Apagar esta publicação? Deixará de aparecer para todos.")) return;
    setOpen(false);
    startTransition(async () => {
      await deletePostAction(postId);
      if (redirectAfterDelete) router.push(redirectAfterDelete);
      else router.refresh();
    });
  }

  return (
    <div className="menu-anchor" ref={rootRef}>
      <button type="button" className="icon-btn" aria-label="Mais opções" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="more" />
      </button>
      {open && (
        <div className="dropdown" role="menu">
          <button type="button" role="menuitem" onClick={save}>
            <Icon name="bookmark" size={18} /> {isSaved ? "Remover dos guardados" : "Guardar"}
          </button>
          <button type="button" role="menuitem" onClick={copyLink}>
            <Icon name="copy" size={18} /> {copied ? "Ligação copiada" : "Copiar ligação"}
          </button>
          <button type="button" role="menuitem" onClick={() => {
            setOpen(false);
            startTransition(async () => {
              try {
                await setFeedFeedbackAction(postId);
                setFeedbackSaved(true);
                router.refresh();
              } catch {
                setFeedbackSaved(false);
              }
            });
          }}>
            {feedbackSaved ? "Preferência guardada" : "Não me interessa"}
          </button>
          {canEdit && (
            <button type="button" role="menuitem" onClick={() => { setReporting(false); setEditing(!editing); }}>
              Editar
            </button>
          )}
          <button type="button" role="menuitem" onClick={() => { setEditing(false); setReporting(!reporting); }}>
            <Icon name="flag" size={18} /> Denunciar
          </button>
          {canDelete && (
            <button type="button" role="menuitem" className="danger" onClick={remove}>
              <Icon name="trash" size={18} /> Apagar
            </button>
          )}
          {editing && canEdit && (
            <div className="dropdown-form">
              <ActionForm
                action={updatePostAction.bind(null, postId)}
                submitLabel="Guardar alterações"
                pendingLabel="A guardar…"
                onSuccess={() => {
                  setEditing(false);
                  setReporting(false);
                  setOpen(false);
                }}
              >
                <label className="field">
                  <span>Título da publicação</span>
                  <input name="title" defaultValue={title ?? ""} maxLength={140} />
                </label>
                <label className="field">
                  <span>Texto da publicação</span>
                  <textarea name="body" rows={4} defaultValue={body} maxLength={5000} />
                </label>
                <label className="field">
                  <span>Ligação</span>
                  <input name="linkUrl" type="url" defaultValue={linkUrl ?? ""} maxLength={500} />
                </label>
              </ActionForm>
            </div>
          )}
          {reporting && (
            <div className="dropdown-form">
              <ReportForm targetType="publicacao" targetId={postId} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
