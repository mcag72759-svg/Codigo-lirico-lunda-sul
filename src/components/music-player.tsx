"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import { Icon } from "@/components/icons";

function clock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${rest}`;
}

type Props = {
  url: string;
  title?: string;
  artist?: string;
  coverUrl?: string | null;
  downloadUrl: string;
};

export function MusicPlayer({ url, title, artist, coverUrl, downloadUrl }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const element = audio.current;
    if (!element) return;
    const updateTime = () => setCurrent(element.currentTime || 0);
    const updateDuration = () => setDuration(Number.isFinite(element.duration) ? element.duration : 0);
    const pause = () => setPlaying(false);
    const play = () => setPlaying(true);
    element.addEventListener("timeupdate", updateTime);
    element.addEventListener("loadedmetadata", updateDuration);
    element.addEventListener("durationchange", updateDuration);
    element.addEventListener("play", play);
    element.addEventListener("pause", pause);
    element.addEventListener("ended", pause);
    return () => {
      element.removeEventListener("timeupdate", updateTime);
      element.removeEventListener("loadedmetadata", updateDuration);
      element.removeEventListener("durationchange", updateDuration);
      element.removeEventListener("play", play);
      element.removeEventListener("pause", pause);
      element.removeEventListener("ended", pause);
    };
  }, [url]);

  async function togglePlayback() {
    const element = audio.current;
    if (!element) return;
    if (element.paused) {
      try { await element.play(); } catch { setPlaying(false); }
    } else {
      element.pause();
    }
  }

  function seek(value: string) {
    const next = Number(value);
    if (!Number.isFinite(next) || !audio.current) return;
    audio.current.currentTime = next;
    setCurrent(next);
  }

  return (
    <section className="music-player" aria-label={`Leitor de música: ${title ?? "Música"}`}>
      <div className="music-player-cover">
        {coverUrl ? <img src={coverUrl} alt={`Capa de ${title ?? "música"}`} loading="lazy" /> : <Logo size={54} />}
      </div>
      <div className="music-player-main">
        <div className="music-player-track">
          <div className="music-player-titles">
            <strong>{title ?? "Música"}</strong>
            <span>{artist ?? "Artista"}</span>
          </div>
          <Link href={downloadUrl} className="music-download" aria-label="Descarregar MP3" title="Descarregar">
            <Icon name="download" size={19} />
          </Link>
        </div>
        <div className="music-player-controls">
          <button type="button" className="music-play-button" onClick={togglePlayback} aria-label={playing ? "Pausar música" : "Reproduzir música"}>
            {playing ? "Ⅱ" : "▶"}
          </button>
          <div className="music-timeline">
            <input
              type="range"
              min={0}
              max={Math.max(duration, 0.1)}
              step={0.1}
              value={Math.min(current, duration || 0)}
              onChange={(event) => seek(event.currentTarget.value)}
              aria-label="Progresso da música"
            />
            <div className="music-time-labels">
              <time>{clock(current)}</time>
              <time>{clock(duration)}</time>
            </div>
          </div>
        </div>
      </div>
      <audio ref={audio} src={url} preload="metadata" />
    </section>
  );
}
