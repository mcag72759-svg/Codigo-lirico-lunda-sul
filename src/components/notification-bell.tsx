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
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 90000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [refresh]);

  return (
    <Link className="notification-bell" href="/notificacoes" aria-label={unread ? `Notificações, ${unread} por ler` : "Notificações"}>
      <span aria-hidden="true">♧</span>
      <span>Notificações</span>
      {unread > 0 && <span className="notification-count">{unread > 99 ? "99+" : unread}</span>}
    </Link>
  );
}
