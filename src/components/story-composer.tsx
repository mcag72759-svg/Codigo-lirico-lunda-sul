"use client";

import { upload } from "@vercel/blob/client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createStoryAction } from "@/app/actions/social";

export function StoryComposer({ userId }: { userId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function publish() {
    const file = inputRef.current?.files?.[0];
    if (!file) {
      setMessage("Escolhe uma fotografia ou um vídeo.");
      return;
    }

    const kind = file.type.startsWith("video/") ? "video" : "imagem";
    const maxBytes = kind === "video" ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      setMessage(kind === "video" ? "O vídeo deve ter até 50 MB." : "A imagem deve ter até 10 MB.");
      return;
    }
    const allowed = kind === "video"
      ? ["video/mp4", "video/webm", "video/quicktime"]
      : ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      setMessage("Este formato não é suportado.");
      return;
    }

    setBusy(true);
    setMessage("A carregar a história…");
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
      const blob = await upload(
        `${userId}/stories/${crypto.randomUUID()}-${safeName}`,
        file,
        {
          access: "public",
          handleUploadUrl: "/api/upload",
          clientPayload: JSON.stringify({ kind }),
        },
      );
      const result = await createStoryAction({
        mediaUrl: blob.url,
        mediaKind: kind,
        caption: caption.trim(),
      });
      if (!result) {
        setMessage("Não foi possível confirmar a publicação. Actualiza a página e verifica as histórias.");
        return;
      }
      if (result.error) {
        setMessage(result.error);
        return;
      }
      setCaption("");
      if (inputRef.current) inputRef.current.value = "";
      setMessage(result.success ?? "História publicada.");
      router.refresh();
    } catch {
      setMessage("Não foi possível publicar. Confirma a ligação e tenta novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card story-composer" aria-labelledby="story-composer-title">
      <div>
        <h2 id="story-composer-title">A tua história</h2>
        <p className="muted small">Fotografia ou vídeo que desaparece após 24 horas. Visível apenas para seguidores.</p>
      </div>
      <label className="field">
        Média
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" />
      </label>
      <label className="field">
        Legenda (opcional)
        <textarea value={caption} onChange={(event) => setCaption(event.target.value.slice(0, 300))} rows={2} maxLength={300} placeholder="Partilha um momento da tua criação…" />
      </label>
      <div className="row between">
        <span className="muted small">{caption.length}/300</span>
        <button type="button" className="btn primary" onClick={publish} disabled={busy}>
          {busy ? "A publicar…" : "Publicar história"}
        </button>
      </div>
      {message && <p className="small muted" role="status">{message}</p>}
    </section>
  );
}
