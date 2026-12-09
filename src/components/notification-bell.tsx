"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

export default function NotificationBell() {
  const [unread, setUnread] = useState(0);
  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json() as { unread?: number };
      setUnread(Number(data.unread ?? 0));
    } catch { /* A área de notificações não deve interromper a navegação. */ }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(refresh);
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 30000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [refresh]);

  return (
    <Link className="notification-bell" href="/notificacoes" aria-label={unread ? `Notificações, ${unread} por ler` : "Notificações"}>
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </svg>
      <span>Notificações</span>
      {unread > 0 && <span className="notification-count">{unread > 99 ? "99+" : unread}</span>}
    </Link>
  );
}
