/* eslint-disable @next/next/no-img-element */
"use client";
import { upload } from "@vercel/blob/client";
import { useRef, useState } from "react";
import { UPLOAD_RULES, type MediaKind } from "@/lib/constants";
import { mediaKindFromMime } from "@/lib/media";

type Props = {
  userId: string;
  accept: string;
  label: string;
  urlName: string;
  kindName?: string;
  onlyKind?: MediaKind;
  required?: boolean;
  defaultUrl?: string | null;
  defaultKind?: string;
  onFileName?: (fileName: string) => void;
};

const LARGE_FILE = 20 * 1024 * 1024;

// Escolhe um ficheiro, envia-o diretamente para o Blob e guarda o URL num campo escondido.
export function MediaPicker({ userId, accept, label, urlName, kindName, onlyKind, required = false, defaultUrl, defaultKind, onFileName }: Props) {
  const [url, setUrl] = useState<string>(defaultUrl ?? "");
  const [kind, setKind] = useState<string>(defaultKind ?? (defaultUrl ? "imagem" : ""));
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    onFileName?.(file.name);

    const detected = mediaKindFromMime(file.type);
    if (!detected || (onlyKind && detected !== onlyKind)) {
      setError("Tipo de ficheiro não permitido aqui.");
      return;
    }

    const rule = UPLOAD_RULES[detected];
    if (file.size > rule.maxBytes) {
      setError(`Ficheiro demasiado grande (máximo ${Math.round(rule.maxBytes / 1048576)} MB).`);
      return;
    }

    setBusy(true);
    setName(file.name);
    try {
      const ext = (file.name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6) || "bin";
      const blob = await upload(`${userId}/${crypto.randomUUID()}.${ext}`, file, {
        access: "public",
        handleUploadUrl: "/api/upload",
        contentType: file.type,
        clientPayload: JSON.stringify({ kind: detected }),
        multipart: file.size > LARGE_FILE,
      });
      setUrl(blob.url);
      setKind(detected);
    } catch (caught) {
      setUrl("");
      setKind("");
      setError(caught instanceof Error ? caught.message : "Falha no envio do ficheiro.");
    } finally {
      setBusy(false);
    }
  }

  function clear() {
    setUrl("");
    setKind("");
    setName(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="stack">
      <label className="field">
        <span>{label}</span>
        <input ref={inputRef} type="file" accept={accept} required={required && !url} disabled={busy} onChange={(event) => handleFile(event.currentTarget.files?.[0])} />
      </label>
      {busy && <p className="hint">A enviar {name}…</p>}
      {error && <p className="notice error" role="alert">{error}</p>}
      {url && !busy && (
        <div className="row">
          {kind === "imagem" && <img className="thumb" src={url} alt="" />}
          <span className="small muted grow">{name ?? "Ficheiro atual"}</span>
          <button type="button" className="link-btn danger" onClick={clear}>Remover</button>
        </div>
      )}
      <input type="hidden" name={urlName} value={url} />
      {kindName && <input type="hidden" name={kindName} value={kind} />}
    </div>
  );
}
