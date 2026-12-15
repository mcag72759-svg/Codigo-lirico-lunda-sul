"use client";
import { useActionState, useRef, useState } from "react";
import type { ActionState } from "@/lib/action-state";
import { Avatar } from "@/components/avatar";
import { createPostAction } from "@/app/actions/posts";
import { MediaPicker } from "@/components/media-picker";
import { SubmitButton } from "@/components/submit-button";
import { POST_KINDS, POST_KIND_LABELS, type PostKind } from "@/lib/constants";

const DEFAULT_ACCEPT = "image/*,video/*,audio/*,application/pdf";
const ACCEPT_BY_KIND: Partial<Record<PostKind, string>> = {
  foto: "image/*",
  panfleto: "image/*,application/pdf",
  video: "video/*",
  musica: "audio/*",
};

type Props = { userId: string; defaultKind?: PostKind; displayName: string; avatarUrl: string | null };

export function Composer({ userId, defaultKind = "publicacao", displayName, avatarUrl }: Props) {
  const [kind, setKind] = useState<PostKind>(defaultKind);
  const [pickerKey, setPickerKey] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  async function submit(prev: ActionState, formData: FormData): Promise<ActionState> {
    const result = await createPostAction(prev, formData);
    if (result?.success) {
      formRef.current?.reset();
      setKind(defaultKind);
      setPickerKey((key) => key + 1);
    }
    return result;
  }

  const [state, formAction] = useActionState(submit, undefined);
  const needsEvent = kind === "evento" || kind === "oportunidade";

  return (
    <details id="publicar" className="card composer composer-collapsible">
      <summary
        className="composer-launch"
        aria-label="Abrir criação de publicação"
        onClick={(event) => {
          // Keep the compact composer reliable in browsers/PWA shells that suppress
          // the native <details> summary toggle after a client-side interaction.
          event.preventDefault();
          const details = event.currentTarget.parentElement;
          if (details instanceof HTMLDetailsElement) details.open = !details.open;
        }}
      >
        <Avatar src={avatarUrl} name={displayName} size={42} />
        <span className="composer-launch-placeholder">No que estás a pensar, {displayName.split(" ")[0]}?</span>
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

        <input name="title" placeholder="Título (opcional)" maxLength={140} aria-label="Título" />
        <textarea
          name="body"
          rows={3}
          maxLength={5000}
          placeholder="O que gostarias de partilhar com a comunidade?"
          aria-label="Texto da publicação"
        />

        <MediaPicker
          key={pickerKey}
          userId={userId}
          accept={ACCEPT_BY_KIND[kind] ?? DEFAULT_ACCEPT}
          label="Anexar ficheiro (imagem, vídeo, áudio ou PDF)"
          urlName="mediaUrl"
          kindName="mediaKind"
        />

        <input name="linkUrl" type="url" placeholder="Ligação (opcional) https://…" aria-label="Ligação" />

        {needsEvent && (
          <div className="row">
            <input name="eventAt" type="datetime-local" aria-label="Data e hora" style={{ flex: 1, minWidth: 180 }} />
            <input name="location" placeholder="Local" maxLength={120} aria-label="Local" style={{ flex: 1, minWidth: 160 }} />
          </div>
        )}

        {state?.error && <p className="notice error" role="alert">{state.error}</p>}
        {state?.success && <p className="notice success" role="status">{state.success}</p>}
        <SubmitButton pendingText="A publicar…">Publicar</SubmitButton>
      </form>
    </details>
  );
}
