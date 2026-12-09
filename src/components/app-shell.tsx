"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import NotificationBell from "@/components/notification-bell";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};

export default function AppShell() {
  const path = usePathname() ?? "/";
  const router = useRouter();
  const searchDialogRef = useRef<HTMLDialogElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [online, setOnline] = useState(true);
  const [toast, setToast] = useState("");
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [showInstall, setShowInstall] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [viewer, setViewer] = useState<{ applicationId:string; stageName:string; photoUrl:string } | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/artist/session", { credentials: "same-origin", cache: "no-store" })
      .then(response => response.json())
      .then(data => {
        if (!alive) return;
        setViewer(data.authenticated && data.artist ? {
          applicationId: data.artist.applicationId,
          stageName: data.artist.stageName,
          photoUrl: data.artist.photoUrl ?? "",
        } : null);
      })
      .catch(() => { if (alive) setViewer(null); });
    return () => { alive = false; };
  }, [path]);

  useEffect(() => {
    let alive = true;
    const refreshUnreadMessages = async () => {
      try {
        const response = await fetch("/api/community/messages", { credentials: "same-origin", cache: "no-store" });
        if (!response.ok) { if (alive) setUnreadMessages(0); return; }
        const data = await response.json() as { conversations?: { unreadCount?: number }[] };
        const total = (data.conversations ?? []).reduce((sum, item) => sum + Number(item.unreadCount ?? 0), 0);
        if (alive) setUnreadMessages(total);
      } catch { /* A falha do contador não deve bloquear a navegação. */ }
    };
    void refreshUnreadMessages();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshUnreadMessages();
    }, 30000);
    window.addEventListener("focus", refreshUnreadMessages);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshUnreadMessages);
    };
  }, []);

  const isMinimalRoute =
    path === "/" ||
    path.startsWith("/artista/cadastro") ||
    path.startsWith("/admin");

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }

  function openSearch() {
    const dialog = searchDialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    // Focus occurs in the same tap handler so Android can open its keyboard immediately.
    searchInputRef.current?.focus();
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = searchQuery.trim();
    searchDialogRef.current?.close();
    router.push("/pesquisa" + (term ? "?q=" + encodeURIComponent(term) : ""));
  }

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    setIsIos(Boolean(ios && !standalone));

    let dismissed = false;
    try {
      dismissed = localStorage.getItem("cl-install-dismissed") === "1";
    } catch {
      dismissed = false;
    }

    if (ios && !standalone && !dismissed) setShowInstall(true);
    setOnline(navigator.onLine);

    const on = () => {
      setOnline(true);
      flash("Ligação restabelecida.");
    };
    const off = () => setOnline(false);
    const before = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallEvent);
      if (!dismissed && !standalone) setShowInstall(true);
    };

    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    window.addEventListener("beforeinstallprompt", before);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((registration) => {
          if (registration.waiting) setWaiting(registration.waiting);
          registration.addEventListener("updatefound", () => {
            const worker = registration.installing;
            worker?.addEventListener("statechange", () => {
              if (worker.state === "installed" && navigator.serviceWorker.controller) {
                setWaiting(worker);
              }
            });
          });
        })
        .catch(() => undefined);

      let reloaded = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!reloaded) {
          reloaded = true;
          window.location.reload();
        }
      });
    }

    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      window.removeEventListener("beforeinstallprompt", before);
    };
  }, []);

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice.catch(() => null);
    setInstallEvent(null);
    setShowInstall(false);
  }

  function dismissInstall() {
    setShowInstall(false);
    try {
      localStorage.setItem("cl-install-dismissed", "1");
    } catch {
      // A instalação continua disponível pelo menu do navegador.
    }
  }

  const navigation = [
    { href: "/comunidade", label: "Início" },
    { href: "/explorar", label: "Descobrir" },
    { href: "/mensagens", label: "Mensagens" },
    { href: "/downloads", label: "Biblioteca" },
    { href: "/menu", label: "Menu" },
  ];

  const mobileNavigation = [
    { href: "/comunidade", label: "Início", icon: "⌂" },
    { href: "/explorar", label: "Explorar", icon: "⌕" },
    { href: "/comunidade?composer=1", label: "Publicar", icon: "+" },
    { href: "/mensagens", label: "Mensagens", icon: "✉" },
    { href: viewer ? "/perfil/" + viewer.applicationId : "/artista", label: viewer ? "Perfil" : "Entrar", icon: "●" },
  ];

  return (
    <>
      {!isMinimalRoute && (
        <>
          <header className="cl-app-header">
            <div className="cl-app-header-inner">
              <div className="cl-brand-wrap">
              <Link className="cl-app-brand" href="/" aria-label="Código Lírico — entrada">
                <span className="cl-app-mark">CL<span>.</span></span>
                <span className="cl-app-wordmark">
                  <strong>CÓDIGO LÍRICO</strong>
                  <small>REDE SOCIAL · CULTURA ANGOLANA</small>
                </span>
              </Link>
              </div>

              <nav className="cl-main-nav" aria-label="Navegação principal">
                {navigation.map((item) => {
                  const active = path.startsWith(item.href);
                  return (
                    <Link
                      href={item.href}
                      key={item.href}
                      className={active ? "active" : ""}
                      aria-current={active ? "page" : undefined}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="cl-header-tools">
                <button className="cl-tool-link cl-search-top-link cl-search-trigger" type="button" onClick={openSearch} aria-label="Abrir pesquisa e teclado"><span aria-hidden="true">⌕</span><small>Pesquisar</small></button>
                <div className="cl-header-notifications">
                  <NotificationBell />
                </div>
                {viewer ? <><Link className="cl-profile-link" href={"/perfil/" + viewer.applicationId} aria-label={"Abrir perfil de " + viewer.stageName}><span>{viewer.photoUrl ? <Image src={viewer.photoUrl} alt="" width={32} height={32} unoptimized/> : viewer.stageName.slice(0,2).toUpperCase()}</span><small>Perfil</small></Link><Link className="cl-create-link" href="/comunidade?composer=1">Publicar <span aria-hidden="true">＋</span></Link></> : <><Link className="cl-header-login-link" href="/artista">Entrar</Link><Link className="cl-create-link" href="/artista/cadastro">Criar conta <span aria-hidden="true">＋</span></Link></>}
              </div>
            </div>
          </header>

          <dialog className="cl-search-dialog" ref={searchDialogRef} onClose={() => setSearchQuery("")} aria-label="Pesquisar no Código Lírico">
            <form className="cl-search-dialog-form" onSubmit={submitSearch} role="search">
              <span aria-hidden="true">⌕</span>
              <input ref={searchInputRef} type="search" autoComplete="off" enterKeyHint="search" placeholder="Artista, música, publicação…" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} aria-label="Pesquisar artistas e conteúdos" />
              <button type="submit" disabled={!searchQuery.trim()}>Pesquisar</button>
              <button type="button" className="cl-search-dialog-close" onClick={() => searchDialogRef.current?.close()}>Fechar</button>
            </form>
            <p>Procura pessoas, publicações, música, vídeos, eventos e oportunidades.</p>
          </dialog>

          {!online && (
            <div className="app-banner app-banner-offline" role="status">
              Sem internet — a mostrar o que já carregaste.
            </div>
          )}
          {waiting && (
            <div className="app-banner app-banner-update" role="status">
              Nova versão disponível
              <button type="button" onClick={() => waiting.postMessage("SKIP_WAITING")}>Atualizar</button>
            </div>
          )}
          {toast && <div className="app-toast" role="status">{toast}</div>}

          <nav className="cl-mobile-nav" aria-label="Navegação rápida">
            {mobileNavigation.map((item) => {
              const active = item.label === "Publicar"
                ? false
                : item.href === "/artista"
                  ? path.startsWith("/artista")
                  : path.startsWith(item.href);
              const create = item.label === "Publicar";
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={(active ? "active" : "") + (create ? " cl-mobile-create" : "")}
                  aria-current={active && !create ? "page" : undefined}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  <small>{item.label === "Publicar" && !viewer ? "Registar" : item.label}</small>{item.label === "Mensagens" && unreadMessages > 0 && <i className="cl-nav-count">{unreadMessages > 99 ? "99+" : unreadMessages}</i>}
                </Link>
              );
            })}
          </nav>
        </>
      )}

      {showInstall && !isMinimalRoute && (
        <div className="app-install" role="dialog" aria-label="Instalar a app">
          <div className="app-install-icon" aria-hidden="true">CL</div>
          <div className="app-install-copy">
            <strong>Instalar o Código Lírico</strong>
            <span>{isIos && !installEvent
              ? "No iPhone: Partilhar → Adicionar ao ecrã principal."
              : "Acesso mais rápido no telemóvel e experiência de app."}</span>
          </div>
          {installEvent && (
            <button type="button" className="app-install-go" onClick={install}>Instalar</button>
          )}
          <button type="button" className="app-install-x" onClick={dismissInstall} aria-label="Fechar">×</button>
        </div>
      )}
    </>
  );
}
