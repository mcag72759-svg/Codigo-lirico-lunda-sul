"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import type { ActionState } from "@/lib/action-state";
import { Avatar } from "@/components/avatar";
import { createPostAction } from "@/app/actions/posts";
import { MediaPicker } from "@/components/media-picker";
import { SubmitButton } from "@/components/submit-button";
import { POST_KINDS, POST_KIND_LABELS, type PostKind } from "@/lib/constants";

const DEFAULT_ACCEPT = "image/*,video/*,audio/*,application/pdf";
const DRAFT_PREFIX = "clls-composer-draft-v1:";

type LocalDraft = {
  version: 1;
  kind: PostKind;
  title: string;
  body: string;
};

function suggestMusicTitle(fileName: string): string {
  return fileName
    .replace(/\.[a-z0-9]{1,8}$/i, "")
    .replace(/[_.-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
}

const ACCEPT_BY_KIND: Partial<Record<PostKind, string>> = {
  foto: "image/*",
  panfleto: "image/*,application/pdf",
  video: "video/*",
  musica: "audio/mpeg,.mp3",
};

type Props = { userId: string; defaultKind?: PostKind; displayName: string; avatarUrl: string | null };

export function Composer({ userId, defaultKind = "publicacao", displayName, avatarUrl }: Props) {
  const [kind, setKind] = useState<PostKind>(defaultKind);
  const [pickerKey, setPickerKey] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [loadedForUserId, setLoadedForUserId] = useState<string | null>(null);
  const [draftSaved, setDraftSaved] = useState(false);
  const [draftError, setDraftError] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const draftStorageKey = DRAFT_PREFIX + userId;

  // Drafts stay in this browser and are isolated by account on shared devices.
  useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(() => {
      if (!active) return;

      setKind(defaultKind);
      setTitle("");
      setBody("");
      setDraftSaved(false);
      setDraftError(false);

      try {
        const raw = window.localStorage.getItem(draftStorageKey);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            const draft = parsed as Partial<LocalDraft>;
            const validKind = typeof draft.kind === "string" && (POST_KINDS as readonly string[]).includes(draft.kind);
            const validText = typeof draft.title === "string" && draft.title.length <= 140
              && typeof draft.body === "string" && draft.body.length <= 5000;
            if (draft.version === 1 && validKind && validText) {
              setKind(draft.kind as PostKind);
              setTitle(draft.title as string);
              setBody(draft.body as string);
            } else {
              window.localStorage.removeItem(draftStorageKey);
            }
          } else {
            window.localStorage.removeItem(draftStorageKey);
          }
        }
      } catch {
        setDraftError(true);
      }

      setLoadedForUserId(userId);
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [defaultKind, draftStorageKey, userId]);

  // Debounce writes so typing remains responsive on entry-level Android devices.
  useEffect(() => {
    if (loadedForUserId !== userId) return;

    if (!title.trim() && !body.trim()) {
      try {
        window.localStorage.removeItem(draftStorageKey);
      } catch {
        // No draft is better than interrupting an empty composer.
      }
      return;
    }

    const timeout = window.setTimeout(() => {
      try {
        const draft: LocalDraft = { version: 1, kind, title, body };
        window.localStorage.setItem(draftStorageKey, JSON.stringify(draft));
        setDraftSaved(true);
        setDraftError(false);
      } catch {
        setDraftSaved(false);
        setDraftError(true);
      }
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [body, draftStorageKey, kind, loadedForUserId, title, userId]);

  function discardDraft() {
    try {
      window.localStorage.removeItem(draftStorageKey);
      setDraftError(false);
    } catch {
      setDraftError(true);
    }
    setKind(defaultKind);
    setTitle("");
    setBody("");
    setDraftSaved(false);
    setPickerKey((key) => key + 1);
    formRef.current?.reset();
  }

  async function submit(prev: ActionState, formData: FormData): Promise<ActionState> {
    const result = await createPostAction(prev, formData);
    if (result?.success) {
      try {
        window.localStorage.removeItem(draftStorageKey);
        setDraftSaved(false);
        setDraftError(false);
      } catch {
        setDraftError(true);
      }
      formRef.current?.reset();
      setKind(defaultKind);
      setTitle("");
      setBody("");
      setPickerKey((key) => key + 1);
    }
    return result;
  }

  const [state, formAction] = useActionState(submit, undefined);
  const needsEvent = kind === "evento" || kind === "oportunidade";
  // Poesia e Texto são publicações escritas: não devem montar nem validar um selector de ficheiros.
  const isWrittenPost = kind === "poesia" || kind === "texto";
  const hasDraftContent = Boolean(title.trim() || body.trim());

  return (
    <details id="publicar" className="card composer composer-collapsible">
      <summary className="composer-launch" aria-label="Abrir criação de publicação">
        <Avatar src={avatarUrl} name={displayName} size={42} />
        <span className="composer-launch-placeholder">O que estás a pensar?</span>
        <span className="composer-launch-action">Publicar</span>
      </summary>
      <form ref={formRef} action={formAction} className="stack">
        <div className="chips" role="radiogroup" aria-label="Tipo de publicação">
          {POST_KINDS.map((option) => (
            <label key={option} className="chip">
              <input
                type="radio"
                name="kind"
                value={option}
                checked={kind === option}
                onChange={() => setKind(option)}
              />
              {POST_KIND_LABELS[option]}
            </label>
          ))}
        </div>

        <label className="field">
          <span>Título (opcional)</span>
          <input
            name="title"
            value={title}
            onChange={(event) => setTitle(event.currentTarget.value)}
            placeholder={kind === "poesia" ? "Título do poema" : kind === "texto" ? "Título do texto" : "Título da publicação"}
            maxLength={140}
            aria-label="Título"
          />
          {kind === "musica" && <small className="hint">O nome do ficheiro pode sugerir um título. Revê e edita antes de publicar.</small>}
        </label>
        <textarea
          name="body"
          value={body}
          onChange={(event) => setBody(event.currentTarget.value)}
          rows={isWrittenPost ? 7 : 3}
          maxLength={5000}
          placeholder={kind === "poesia" ? "Escreve aqui a tua poesia…" : kind === "texto" ? "Escreve aqui o teu texto…" : "O que gostarias de partilhar com a comunidade?"}
          aria-label={kind === "poesia" ? "Texto da poesia" : kind === "texto" ? "Conteúdo do texto" : "Texto da publicação"}
        />

        {draftSaved && (
          <p className="hint" role="status">
            Rascunho guardado neste dispositivo. Apenas o título e o texto; anexos não são guardados.
          </p>
        )}
        {draftError && (
          <p className="hint" role="status">
            Não foi possível guardar o rascunho neste navegador. Copia o texto antes de sair.
          </p>
        )}
        {hasDraftContent && (
          <button type="button" className="btn" onClick={discardDraft}>
            Limpar rascunho
          </button>
        )}

        {!isWrittenPost && (
          <>
            <MediaPicker
              key={kind + "-" + pickerKey}
              userId={userId}
              accept={ACCEPT_BY_KIND[kind] ?? DEFAULT_ACCEPT}
              label={kind === "musica" ? "Ficheiro de áudio" : "Anexar ficheiro (imagem, vídeo ou PDF)"}
              urlName="mediaUrl"
              kindName="mediaKind"
              onFileName={(fileName) => {
                if (kind === "musica") {
                  setTitle((current) => current.trim() ? current : suggestMusicTitle(fileName));
                }
              }}
            />

            {kind === "musica" && (
              <MediaPicker
                key={"cover-" + pickerKey}
                userId={userId}
                accept="image/jpeg,image/png"
                label="Capa da música (JPG ou PNG)"
                urlName="coverUrl"
                onlyKind="imagem"
                required
              />
            )}

            {kind === "link" && (
              <input name="linkUrl" type="url" placeholder="Ligação https://…" aria-label="Ligação" required />
            )}

            {needsEvent && (
              <div className="row">
                <input name="eventAt" type="datetime-local" aria-label="Data e hora" style={{ flex: 1, minWidth: 0 }} />
                <input name="location" placeholder="Local" maxLength={120} aria-label="Local" style={{ flex: 1, minWidth: 0 }} />
              </div>
            )}
          </>
        )}

        {state?.error && <p className="notice error" role="alert">{state.error}</p>}
        {state?.success && <p className="notice success" role="status">{state.success}</p>}
        <SubmitButton pendingText="A publicar…">Publicar</SubmitButton>
      </form>
    </details>
  );
}
