"use client";
import { useActionState, useRef, useState } from "react";
import type { ActionState } from "@/lib/action-state";
import { Avatar } from "@/components/avatar";
import { createPostAction } from "@/app/actions/posts";
import { MediaPicker } from "@/components/media-picker";
import { SubmitButton } from "@/components/submit-button";
import { POST_KINDS, POST_KIND_LABELS, type PostKind } from "@/lib/constants";

const DEFAULT_ACCEPT = "image/*,video/*,audio/*,application/pdf";

function suggestMusicTitle(fileName: string): string {
  return fileName
    .replace(/\\.[a-z0-9]{1,8}$/i, "")
    .replace(/[_.-]+/g, " ")
    .replace(/\\s+/g, " ")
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
  const formRef = useRef<HTMLFormElement>(null);

  async function submit(prev: ActionState, formData: FormData): Promise<ActionState> {
    const result = await createPostAction(prev, formData);
    if (result?.success) {
      formRef.current?.reset();
      setKind(defaultKind);
      setTitle("");
      setPickerKey((key) => key + 1);
    }
    return result;
  }

  const [state, formAction] = useActionState(submit, undefined);
  const needsEvent = kind === "evento" || kind === "oportunidade";
  // Poesia e Texto são publicações escritas: não devem montar nem validar um seletor de ficheiros.
  const isWrittenPost = kind === "poesia" || kind === "texto";
  const allowsMedia = !isWrittenPost;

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
          rows={isWrittenPost ? 7 : 3}
          maxLength={5000}
          placeholder={kind === "poesia" ? "Escreve aqui a tua poesia…" : kind === "texto" ? "Escreve aqui o teu texto…" : "O que gostarias de partilhar com a comunidade?"}
          aria-label={kind === "poesia" ? "Texto da poesia" : kind === "texto" ? "Conteúdo do texto" : "Texto da publicação"}
        />

        {!isWrittenPost && (
          <>
            {allowsMedia && (
              <MediaPicker
                key={`${kind}-${pickerKey}`}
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
            )}

            {kind === "musica" && (
              <MediaPicker
                key={`cover-${pickerKey}`}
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
