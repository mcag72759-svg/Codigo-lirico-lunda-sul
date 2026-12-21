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

async function compressImage(file: File): Promise<File> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size < 350 * 1024) {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const maxSide = 1800;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) {
      bitmap.close();
      return file;
    }
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
    if (!blob || blob.size >= file.size) return file;
    const name = file.name.replace(/\\.[^.]+$/, "") + ".webp";
    return new File([blob], name, { type: "image/webp", lastModified: Date.now() });
  } catch {
    // Alguns navegadores ou ficheiros não suportam descodificação por createImageBitmap.
    return file;
  }
}

// Escolhe um ficheiro, optimiza imagens e envia-o diretamente para o Blob.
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
      const uploadFile = detected === "imagem" ? await compressImage(file) : file;
      const ext = (uploadFile.name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6) || "bin";
      const blob = await upload(`${userId}/${crypto.randomUUID()}.${ext}`, uploadFile, {
        access: "public",
        handleUploadUrl: "/api/upload",
        contentType: uploadFile.type,
        clientPayload: JSON.stringify({ kind: detected }),
        multipart: uploadFile.size > LARGE_FILE,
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
