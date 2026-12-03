"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Item = { id: string; title: string; body: string; href: string; createdAt: string; readAt: string | null };

export default function NotificationsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Inicia sessão para consultar as notificações."); return; }
      setItems(data.items ?? []);
      setError("");
    } catch { setError("Não foi possível carregar as notificações. Verifica a ligação à internet."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  async function markRead(id: string) {
    const response = await fetch("/api/notifications", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }),
    });
    if (response.ok) setItems((current) => current.map((item) => item.id === id ? { ...item, readAt: new Date().toISOString() } : item));
  }

  async function markAllRead() {
    const response = await fetch("/api/notifications", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ all: true }),
    });
    if (response.ok) setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
  }

  return (
    <main className="notifications-page">
      <Link className="admin-back-link" href="/">← Voltar ao Código Lírico</Link>
      <div className="section-kicker">CENTRO DE AVISOS</div>
      <h1>As tuas notificações.</h1>
      <p>Recebe aqui avisos sobre novas músicas, vídeos, podcasts, notícias, eventos e oportunidades publicados na plataforma.</p>
      {error && <p className="latest-social-notice">{error} <Link href="/artista">Entrar no estúdio</Link></p>}
      <div className="notifications-toolbar">
        <span>{items.filter((item) => !item.readAt).length} por ler</span>
        <button type="button" onClick={markAllRead} disabled={!items.some((item) => !item.readAt)}>Marcar tudo como lido</button>
      </div>
      <section className="notification-list" aria-live="polite">
        {loading ? <p>A carregar…</p> : items.length === 0 ? <p className="latest-empty">Ainda não tens notificações.</p> : items.map((item) => (
          <article className={item.readAt ? "notification-item" : "notification-item unread"} key={item.id}>
            <strong>{item.title}</strong>
            <p>{item.body}</p>
            <small>{new Date(item.createdAt).toLocaleString("pt-AO")}</small>
            <div><Link href={item.href} onClick={() => { if (!item.readAt) void markRead(item.id); }}>Ver conteúdo ↗</Link></div>
          </article>
        ))}
      </section>
    </main>
  );
}
