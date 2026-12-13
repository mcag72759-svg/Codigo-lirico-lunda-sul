"use client";

import { useEffect, useRef } from "react";

type Props = { soundEnabled: boolean };
type NotificationItem = { id: string; body: string; href: string | null; createdAt: string };

export function NotificationSound({ soundEnabled }: Props) {
  const contextRef = useRef<AudioContext | null>(null);
  const lastSeenRef = useRef(new Date().toISOString());
  const lastSeenIdRef = useRef<string | null>(null);
  const pollingRef = useRef(false);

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
    const poll = async () => {
      if (stopped || pollingRef.current) return;
      pollingRef.current = true;
      const received: NotificationItem[] = [];

      try {
        // Drain several pages per poll. The API cursor includes timestamp + ID,
        // so equal timestamps and batches larger than one page are not skipped.
        for (let page = 0; page < 5 && !stopped; page += 1) {
          const params = new URLSearchParams({ after: lastSeenRef.current });
          if (lastSeenIdRef.current) params.set("afterId", lastSeenIdRef.current);

          const response = await fetch("/api/notifications/poll?" + params.toString(), {
            cache: "no-store",
            credentials: "same-origin",
          });
          if (!response.ok) break;

          const payload = await response.json() as {
            items?: NotificationItem[];
            hasMore?: boolean;
          };
          const items = payload.items ?? [];
          if (items.length === 0) break;

          received.push(...items);
          const last = items[items.length - 1];
          lastSeenRef.current = last.createdAt;
          lastSeenIdRef.current = last.id;

          if (!payload.hasMore) break;
        }

        if (received.length > 0 && !stopped) {
          // One sound per poll, even when several notification pages were drained.
          playTone();

          if (document.hidden && "Notification" in window && Notification.permission === "granted") {
            const registration = await navigator.serviceWorker?.getRegistration("/");
            if (registration) {
              const item = received[received.length - 1];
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
      } finally {
        pollingRef.current = false;
      }
    };

    void poll();
    const timer = window.setInterval(() => { void poll(); }, 20_000);

    return () => {
      stopped = true;
      window.clearInterval(timer);
      window.removeEventListener("clls-notification-sound-unlock", onUnlock);
      window.removeEventListener("clls-notification-sound-test", onTest);
    };
  }, [soundEnabled]);

  return null;
}
