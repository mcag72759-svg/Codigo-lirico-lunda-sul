/* eslint-disable @next/next/no-img-element */
"use client";

import { upload } from "@vercel/blob/client";
import { useEffect, useRef, useState } from "react";

const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
const MAX_COVER_BYTES = 10 * 1024 * 1024;

async function imageToJpeg(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  try {
    if (image.width !== 1400 || image.height !== 1400) {
      throw new Error("A capa deve ter exactamente 1400 × 1400 px.");
    }
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 600;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Este navegador não conseguiu preparar a capa.");
    context.drawImage(image, 0, 0, 600, 600);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Não foi possível converter a capa.")), "image/jpeg", 0.9);
    });
  } finally {
    image.close();
  }
}

async function defaultSilverCover(): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 600;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Não foi possível criar a capa padrão.");
  context.fillStyle = "#0F0F0F";
  context.fillRect(0, 0, 600, 600);
  const glow = context.createRadialGradient(300, 250, 30, 300, 300, 420);
  glow.addColorStop(0, "#383838");
  glow.addColorStop(1, "#111111");
  context.fillStyle = glow;
  context.fillRect(0, 0, 600, 600);
  context.beginPath();
  context.moveTo(300, 470);
  context.bezierCurveTo(270, 445, 105, 345, 105, 235);
  context.bezierCurveTo(105, 115, 235, 95, 300, 205);
  context.bezierCurveTo(365, 95, 495, 115, 495, 235);
  context.bezierCurveTo(495, 345, 330, 445, 300, 470);
  const silver = context.createLinearGradient(150, 130, 450, 470);
  silver.addColorStop(0, "#F5F5F5");
  silver.addColorStop(0.55, "#C0C0C0");
  silver.addColorStop(1, "#7A7A7A");
  context.fillStyle = silver;
  context.fill();
  context.fillStyle = "#0F0F0F";
  context.font = "800 118px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("AG", 300, 290);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Não foi possível criar a capa padrão.")), "image/jpeg", 0.9);
  });
}

async function uploadMusicBlob(
  userId: string,
  folder: "sources" | "covers",
  extension: "mp3" | "jpg",
  file: File | Blob,
  purpose: "music-source" | "music-cover",
  contentType: string,
): Promise<string> {
  const path = `${userId}/music/${folder}/${crypto.randomUUID()}.${extension}`;
  const blob = await upload(path, file, {
    access: "public",
    handleUploadUrl: "/api/upload",
    contentType,
    clientPayload: JSON.stringify({ kind: purpose === "music-source" ? "audio" : "imagem", purpose }),
    multipart: folder === "sources" && file.size > 20 * 1024 * 1024,
  });
  return blob.url;
}

export function MusicUploader({ userId, displayName }: { userId: string; displayName: string }) {
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState(displayName);
  const [album, setAlbum] = useState("");
  const [year, setYear] = useState("");
  const [genre, setGenre] = useState("");
  const [track, setTrack] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [coverPreview, setCoverPreview] = useState("");
  const [audioName, setAudioName] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [finalUrl, setFinalUrl] = useState("");
  const [finalCoverUrl, setFinalCoverUrl] = useState("");
  const previewUrl = useRef<string | null>(null);

  function setPreview(blob: Blob | null) {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = blob ? URL.createObjectURL(blob) : null;
    setCoverPreview(previewUrl.current ?? "");
  }

  useEffect(() => () => {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
  }, []);

  function invalidateFinal() {
    setFinalUrl("");
    setFinalCoverUrl("");
  }

  async function selectAudio(file?: File) {
    if (!file) return;
    setError("");
    invalidateFinal();
    setSourceUrl("");
    if (!file.name.toLowerCase().endsWith(".mp3") || (file.type && file.type !== "audio/mpeg" && file.type !== "audio/mp3")) {
      setError("Por agora, só são aceites ficheiros MP3.");
      return;
    }
    if (file.size > MAX_AUDIO_BYTES) {
      setError("O MP3 não pode ultrapassar 50 MB.");
      return;
    }
    setBusy(true);
    setStatus("A enviar o MP3 directamente para o armazenamento…");
    setAudioName(file.name);
    try {
      const url = await uploadMusicBlob(userId, "sources", "mp3", file, "music-source", "audio/mpeg");
      setSourceUrl(url);
      setStatus("MP3 enviado.");
    } catch (caught) {
      setSourceUrl("");
      setError(caught instanceof Error ? caught.message : "Falha ao enviar o MP3.");
      setStatus("");
    } finally {
      setBusy(false);
    }
  }

  async function selectCover(file?: File) {
    if (!file) return;
    setError("");
    invalidateFinal();
    setCoverUrl("");
    setPreview(null);
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError("A capa deve ser JPG ou PNG.");
      return;
    }
    if (file.size > MAX_COVER_BYTES) {
      setError("A capa não pode ultrapassar 10 MB.");
      return;
    }
    setBusy(true);
    setStatus("A preparar e enviar a capa…");
    try {
      const jpeg = await imageToJpeg(file);
      const url = await uploadMusicBlob(userId, "covers", "jpg", jpeg, "music-cover", "image/jpeg");
      setCoverUrl(url);
      setPreview(jpeg);
      setStatus("Capa enviada.");
    } catch (caught) {
      setCoverUrl("");
      setError(caught instanceof Error ? caught.message : "Falha ao preparar a capa.");
      setStatus("");
    } finally {
      setBusy(false);
    }
  }

  async function finalizeMusic() {
    setError("");
    if (!sourceUrl) {
      setError("Escolhe primeiro o ficheiro MP3.");
      return;
    }
    if (!title.trim()) {
      setError("Indica o título da música.");
      return;
    }
    if (year && !/^(19|20)\d{2}$/.test(year)) {
      setError("O ano deve ter quatro algarismos.");
      return;
    }
    if (track && (!/^\d{1,3}$/.test(track) || Number(track) < 1)) {
      setError("A faixa deve estar entre 1 e 999.");
      return;
    }

    setBusy(true);
    setStatus("A gravar etiquetas ID3 e a incorporar a capa…");
    try {
      let readyCoverUrl = coverUrl;
      if (!readyCoverUrl) {
        const fallback = await defaultSilverCover();
        readyCoverUrl = await uploadMusicBlob(userId, "covers", "jpg", fallback, "music-cover", "image/jpeg");
        setCoverUrl(readyCoverUrl);
        setPreview(fallback);
      }

      const response = await fetch("/api/music/finalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceUrl,
          coverUrl: readyCoverUrl,
          title: title.trim(),
          artist: artist.trim() || displayName,
          album: album.trim(),
          year: year.trim(),
          genre: genre.trim(),
          track: track.trim(),
        }),
      });
      const result = await response.json() as { audioUrl?: string; coverUrl?: string; error?: string };
      if (!response.ok || !result.audioUrl || !result.coverUrl) {
        throw new Error(result.error ?? "Não foi possível finalizar esta música.");
      }
      setFinalUrl(result.audioUrl);
      setFinalCoverUrl(result.coverUrl);
      setStatus("MP3 finalizado e pronto para publicar.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Falha ao finalizar a música.");
      setStatus("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="music-upload stack" aria-label="Dados e ficheiros da música">
      <label className="field">
        <span>Título da música</span>
        <input name="title" value={title} onChange={(event) => { setTitle(event.target.value); invalidateFinal(); }} maxLength={140} required />
      </label>
      <div className="music-meta-grid">
        <label className="field">
          <span>Artista</span>
          <input value={artist} onChange={(event) => { setArtist(event.target.value); invalidateFinal(); }} maxLength={80} required />
        </label>
        <label className="field">
          <span>Álbum</span>
          <input value={album} onChange={(event) => { setAlbum(event.target.value); invalidateFinal(); }} maxLength={80} />
        </label>
        <label className="field">
          <span>Ano</span>
          <input inputMode="numeric" value={year} onChange={(event) => { setYear(event.target.value.replace(/\D/g, "").slice(0, 4)); invalidateFinal(); }} placeholder="2026" />
        </label>
        <label className="field">
          <span>Género</span>
          <input value={genre} onChange={(event) => { setGenre(event.target.value); invalidateFinal(); }} maxLength={40} placeholder="Rap, Trap…" />
        </label>
        <label className="field">
          <span>N.º da faixa</span>
          <input inputMode="numeric" value={track} onChange={(event) => { setTrack(event.target.value.replace(/\D/g, "").slice(0, 3)); invalidateFinal(); }} placeholder="1" />
        </label>
      </div>

      <label className="field">
        <span>Ficheiro MP3 (máx. 50 MB)</span>
        <input type="file" accept=".mp3,audio/mpeg" disabled={busy} onChange={(event) => selectAudio(event.currentTarget.files?.[0])} />
      </label>
      {audioName && <p className="small muted">{audioName}{sourceUrl ? " · enviado" : ""}</p>}

      <label className="field">
        <span>Capa (JPG/PNG, 1400 × 1400 px, máx. 10 MB)</span>
        <input type="file" accept="image/jpeg,image/png" disabled={busy} onChange={(event) => selectCover(event.currentTarget.files?.[0])} />
      </label>

      <div className="row music-cover-preview">
        {coverPreview ? <img src={coverPreview} alt="Pré-visualização da capa" /> : <span className="muted small">Sem capa própria: será usada a capa AG prateada.</span>}
      </div>

      {status && <p className="hint" role="status">{status}</p>}
      {error && <p className="notice error" role="alert">{error}</p>}
      <button type="button" className="btn" disabled={busy || !sourceUrl || !title.trim()} onClick={finalizeMusic}>
        {busy ? "A preparar…" : finalUrl ? "Voltar a preparar MP3" : "Preparar MP3"}
      </button>
      {finalUrl && <p className="notice success" role="status">MP3 finalizado e pronto para publicar.</p>}
      <input type="hidden" name="mediaUrl" value={finalUrl} />
      <input type="hidden" name="mediaKind" value={finalUrl ? "audio" : ""} />
      <input type="hidden" name="mediaCoverUrl" value={finalCoverUrl} />
    </section>
  );
}
