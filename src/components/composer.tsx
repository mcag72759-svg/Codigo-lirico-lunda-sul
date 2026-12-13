"use client";
import { useActionState, useRef, useState } from "react";
import type { ActionState } from "@/lib/action-state";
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

type Props = { userId: string; defaultKind?: PostKind };

// Caixa de nova publicação: tipo em chips, texto, ficheiro, ligação e, se for evento, data e local.
export function Composer({ userId, defaultKind = "publicacao" }: Props) {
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
    <section className="card composer" aria-label="Nova publicação">
      <form ref={formRef} action={formAction} className="stack">
        <div className="chips" role="radiogroup" aria-label="Tipo de publicação">
          {POST_KINDS.map((option) => (
            <label key={option} className="chip">
              <input
                type="radio"
                name="kind"
                value={option}
                defaultChecked={option === defaultKind}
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
          placeholder="Partilhe a sua obra, ideia ou oportunidade…"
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
    </section>
  );
}
