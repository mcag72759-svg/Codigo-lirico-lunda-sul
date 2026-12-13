"use client";

import { useEffect, useRef } from "react";

type Props = { soundEnabled: boolean };

export function NotificationSound({ soundEnabled }: Props) {
  const contextRef = useRef<AudioContext | null>(null);
  const lastSeenRef = useRef(new Date().toISOString());
  const seenRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const unlock = () => {
      const AudioContextClass = window.AudioContext;
      if (!AudioContextClass) return;
      contextRef.current ??= new AudioContextClass();
      void contextRef.current.resume();
    };

    const playTone = () => {
      const context = contextRef.current;
      if (!context || context.state !== "running") return;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(740, context.currentTime);
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.18);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.19);
    };

    const onUnlock = () => unlock();
    const onTest = () => {
      unlock();
      const context = contextRef.current;
      if (context) void context.resume().then(playTone);
    };
    window.addEventListener("clls-notification-sound-unlock", onUnlock);
    window.addEventListener("clls-notification-sound-test", onTest);

    if (!soundEnabled) {
      return () => {
        window.removeEventListener("clls-notification-sound-unlock", onUnlock);
        window.removeEventListener("clls-notification-sound-test", onTest);
      };
    }

    let stopped = false;
    let timer: number | undefined;

    const poll = async () => {
      try {
        const response = await fetch("/api/notifications/poll?after=" + encodeURIComponent(lastSeenRef.current), {
          cache: "no-store",
          credentials: "same-origin",
        });
        if (!response.ok) return;
        const payload = await response.json() as {
          items?: Array<{ id: string; body: string; href: string | null; createdAt: string }>;
          checkedAt?: string;
        };
        const fresh = (payload.items ?? []).filter((item) => !seenRef.current.has(item.id));
        for (const item of fresh) seenRef.current.add(item.id);
        if (payload.checkedAt) lastSeenRef.current = payload.checkedAt;
        else if (fresh.length) lastSeenRef.current = fresh[fresh.length - 1].createdAt;

        if (fresh.length > 0) {
          playTone();
          if (document.hidden && "Notification" in window && Notification.permission === "granted") {
            const registration = await navigator.serviceWorker?.getRegistration("/");
            if (registration) {
              const item = fresh[fresh.length - 1];
              await registration.showNotification("Código Lírico", {
                body: item.body,
                icon: "/icon.svg",
                badge: "/icon.svg",
                tag: "clls-notifications",
                data: { url: item.href ?? "/notificacoes" },
              });
            }
          }
        }
      } catch {
        // Falhas temporárias de rede não interrompem a navegação.
      }
    };

    void poll();
    timer = window.setInterval(() => { if (!stopped) void poll(); }, 20_000);

    return () => {
      stopped = true;
      if (timer !== undefined) window.clearInterval(timer);
      window.removeEventListener("clls-notification-sound-unlock", onUnlock);
      window.removeEventListener("clls-notification-sound-test", onTest);
    };
  }, [soundEnabled]);

  return null;
}
