"use client";

import { useEffect, useState } from "react";

export function BrowserNotificationPermission() {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    setPermission("Notification" in window ? Notification.permission : "unsupported");
  }, []);

  async function enable() {
    if (!("Notification" in window)) {
      setPermission("unsupported");
      return;
    }
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === "granted" && "serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.getRegistration("/");
      if (registration) {
        await registration.showNotification("Código Lírico", {
          body: "As notificações do navegador estão ativadas neste dispositivo.",
          icon: "/icon.svg",
          badge: "/icon.svg",
          tag: "clls-permission-confirmed",
        });
      }
    }
  }

  if (permission === "granted") return <p className="small muted">Notificações do navegador autorizadas.</p>;
  if (permission === "denied") return <p className="small muted">O navegador bloqueou as notificações. Altere a permissão nas definições do navegador.</p>;
  if (permission === "unsupported") return <p className="small muted">Este navegador não suporta notificações do sistema.</p>;

  return (
    <button type="button" className="btn small" onClick={enable}>
      Ativar notificações do navegador
    </button>
  );
}
