"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { deletePostAction, toggleBookmarkAction } from "@/app/actions/posts";
import { setFeedFeedbackAction } from "@/app/actions/social";
import { Icon } from "@/components/icons";
import { ReportForm } from "@/components/report-form";

type Props = {
  postId: string;
  canDelete: boolean;
  saved: boolean;
  downloadable?: boolean;
  redirectAfterDelete?: string;
};

export function PostMenu({ postId, canDelete, saved, downloadable = false, redirectAfterDelete }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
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
          {downloadable && (
            <a
              href={`/api/music/download/${postId}`}
              className="dropdown-item"
              role="menuitem"
              download
              onClick={() => setOpen(false)}
            >
              <Icon name="download" size={18} /> Descarregar
            </a>
          )}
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
          <button type="button" role="menuitem" onClick={() => setReporting(!reporting)}>
            <Icon name="flag" size={18} /> Denunciar
          </button>
          {canDelete && (
            <button type="button" role="menuitem" className="danger" onClick={remove}>
              <Icon name="trash" size={18} /> Apagar
            </button>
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
