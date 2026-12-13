"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export function PwaInstallButton() {
  const promptRef = useRef<InstallPromptEvent | null>(null);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const legacyNavigator = navigator as Navigator & { standalone?: boolean };
    if (window.matchMedia("(display-mode: standalone)").matches || legacyNavigator.standalone === true) {
      setInstalled(true);
    }

    const onPrompt = (event: Event) => {
      event.preventDefault();
      const promptEvent = event as InstallPromptEvent;
      promptRef.current = promptEvent;
      setInstallEvent(promptEvent);
    };
    const onInstalled = () => {
      promptRef.current = null;
      setInstalled(true);
      setInstallEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    const pending = promptRef.current;
    if (!pending) return;

    // The browser's install prompt event is one-use: consume it before awaiting.
    promptRef.current = null;
    setInstallEvent(null);

    try {
      await pending.prompt();
      const result = await pending.userChoice;
      if (result.outcome === "accepted") setInstalled(true);
    } catch {
      // The manual "Adicionar ao ecrã inicial" route remains available.
    }
  }

  if (installed) return <p className="small muted" role="status">Aplicação instalada.</p>;
  if (!installEvent) return <p className="small muted">No menu do navegador, escolhe “Adicionar ao ecrã inicial” para instalar.</p>;

  return (
    <button type="button" className="drawer-link" onClick={install}>
      <Icon name="plus" /> Instalar aplicação
    </button>
  );
}
