"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Lang = "pt" | "en" | "fr";
const LANGS: { code: Lang; label: string; html: string }[] = [
  { code: "pt", label: "PT", html: "pt-AO" },
  { code: "en", label: "EN", html: "en" },
  { code: "fr", label: "FR", html: "fr" },
];
const T: Record<Lang, Record<string, string>> = {
  pt: { home:"Início", community:"Comunidade", downloads:"Explorar", studio:"Perfil", notifications:"Avisos", about:"Sobre", explore:"Explorar", events:"Eventos", register:"Criar conta", login:"Entrar", share:"Partilhar", offline:"Sem internet — a mostrar o que já carregaste.", back:"Ligação restabelecida.", update:"Nova versão disponível", reload:"Atualizar", close:"Fechar", install:"Instalar a app", installHint:"Instala no telemóvel para abrir mais rápido e poupar dados.", iosHint:"No iPhone: Partilhar → Adicionar ao ecrã principal.", copied:"Ligação copiada" },
  en: { home:"Home", community:"Community", downloads:"Explore", studio:"Profile", notifications:"Alerts", about:"About", explore:"Explore", events:"Events", register:"Join free", login:"Log in", share:"Share", offline:"Offline — showing previously loaded content.", back:"Back online.", update:"New version available", reload:"Update", close:"Close", install:"Install app", installHint:"Install on your phone for faster access and lower data use.", iosHint:"On iPhone: Share → Add to Home Screen.", copied:"Link copied" },
  fr: { home:"Accueil", community:"Communauté", downloads:"Explorer", studio:"Profil", notifications:"Alertes", about:"À propos", explore:"Explorer", events:"Événements", register:"Créer un compte", login:"Connexion", share:"Partager", offline:"Hors ligne — affichage du contenu déjà chargé.", back:"Connexion rétablie.", update:"Nouvelle version disponible", reload:"Mettre à jour", close:"Fermer", install:"Installer l'app", installHint:"Installe l'application pour un accès plus rapide et moins de données.", iosHint:"Sur iPhone : Partager → Sur l'écran d'accueil.", copied:"Lien copié" },
};
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export default function AppShell() {
  const path = usePathname() ?? "/";
  const [lang,setLang]=useState<Lang>("pt");
  const [online,setOnline]=useState(true);
  const [toast,setToast]=useState("");
  const [installEvent,setInstallEvent]=useState<InstallEvent|null>(null);
  const [showInstall,setShowInstall]=useState(false);
  const [isIos,setIsIos]=useState(false);
  const [waiting,setWaiting]=useState<ServiceWorker|null>(null);
  const t=T[lang];

  function flash(key:string){setToast(key);window.setTimeout(()=>setToast(""),2500);}
  useEffect(()=>{
    /* eslint-disable react-hooks/set-state-in-effect */
    try{const saved=localStorage.getItem("cl-lang") as Lang|null;if(saved&&T[saved])setLang(saved);}catch{}
    setOnline(navigator.onLine);
    const standalone=window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as {standalone?:boolean}).standalone;
    const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
    setIsIos(Boolean(ios&&!standalone));
    let dismissed=false;try{dismissed=localStorage.getItem("cl-install-dismissed")==="1";}catch{}
    if(ios&&!standalone&&!dismissed)setShowInstall(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    const on=()=>{setOnline(true);flash("back");};const off=()=>setOnline(false);
    const before=(e:Event)=>{e.preventDefault();setInstallEvent(e as InstallEvent);if(!dismissed&&!standalone)setShowInstall(true);};
    window.addEventListener("online",on);window.addEventListener("offline",off);window.addEventListener("beforeinstallprompt",before);
    if("serviceWorker" in navigator && process.env.NODE_ENV==="production"){
      navigator.serviceWorker.register("/sw.js",{scope:"/"}).then(reg=>{
        if(reg.waiting)setWaiting(reg.waiting);
        reg.addEventListener("updatefound",()=>{const sw=reg.installing;sw?.addEventListener("statechange",()=>{if(sw.state==="installed"&&navigator.serviceWorker.controller)setWaiting(sw);});});
      }).catch(()=>{});
      let reloaded=false;navigator.serviceWorker.addEventListener("controllerchange",()=>{if(!reloaded){reloaded=true;window.location.reload();}});
    }
    return()=>{window.removeEventListener("online",on);window.removeEventListener("offline",off);window.removeEventListener("beforeinstallprompt",before);};
  },[]);
  useEffect(()=>{document.documentElement.lang=LANGS.find(x=>x.code===lang)?.html??"pt-AO";try{localStorage.setItem("cl-lang",lang);}catch{}},[lang]);
  async function install(){if(!installEvent)return;await installEvent.prompt();await installEvent.userChoice.catch(()=>null);setInstallEvent(null);setShowInstall(false);}
  function dismiss(){setShowInstall(false);try{localStorage.setItem("cl-install-dismissed","1");}catch{}}
  async function share(){const data={title:"Código Lírico",text:"Código Lírico — cultura independente angolana",url:window.location.origin+path};try{if(navigator.share)await navigator.share(data);else{await navigator.clipboard.writeText(data.url);flash("copied");}}catch{}}
  if(path.startsWith("/admin"))return null;
  const items=[{href:"/",label:t.home,icon:"⌂"},{href:"/comunidade",label:t.community,icon:"✦"},{href:"/downloads",label:t.downloads,icon:"▣"},{href:"/notificacoes",label:t.notifications,icon:"♧"},{href:"/artista",label:t.studio,icon:"◉"}];
  return <>
    <div className={path==="/"?"app-topbar app-topbar-home":"app-topbar app-topbar-inner"} role="toolbar" aria-label="Navegação, idioma e partilha">
      {path!=="/"&&<Link className="app-brand" href="/" aria-label="Código Lírico — início"><span className="app-brand-mark">CL<span>.</span></span><span className="app-brand-name">CÓDIGO <b>LÍRICO</b><small>CULTURA INDEPENDENTE · ANGOLA</small></span></Link>}
      {path==="/"&&<details className="app-home-menu"><summary aria-label="Abrir menu">☰</summary><nav aria-label="Menu rápido"><Link href="/">Início</Link><Link href="/comunidade">Comunidade</Link><Link href="/downloads">Explorar</Link><Link href="/#proximo-capitulo">Oportunidades</Link><Link href="/artista">Perfil</Link></nav></details>}
      {path==="/"&&<Link className="app-brand app-home-brand" href="/" aria-label="Código Lírico — início"><span className="app-brand-mark">CL<span>.</span></span><span className="app-brand-name">CÓDIGO <b>LÍRICO</b><small>CULTURA INDEPENDENTE · ANGOLA</small></span></Link>}
      {path!=="/"&&<nav className="app-global-nav" aria-label="Navegação principal"><Link href="/">{t.home}</Link><Link href="/comunidade">{t.community}</Link><Link href="/downloads">{t.downloads}</Link><Link href="/artista">{t.studio}</Link></nav>}
      <div className="app-topbar-tools">
        {path==="/"&&<><Link className="app-home-icon" href="/#conteudos" aria-label="Pesquisar publicações">⌕</Link><Link className="app-home-icon app-home-message" href="/comunidade?inbox=1" aria-label="Mensagens">▢</Link></>}
        <div className="app-lang" role="group" aria-label="Idioma">{LANGS.map(l=><button key={l.code} type="button" className={l.code===lang?"active":""} aria-pressed={l.code===lang} onClick={()=>setLang(l.code)}>{l.label}</button>)}</div>
        <button className="app-share" type="button" onClick={share}>↗ {t.share}</button>
        {path!=="/"&&<Link className="app-header-join" href="/artista/cadastro">{t.register}</Link>}
      </div>
    </div>
    {!online&&<div className="app-banner app-banner-offline" role="status">{t.offline}</div>}
    {waiting&&<div className="app-banner app-banner-update" role="status">{t.update}<button type="button" onClick={()=>waiting.postMessage("SKIP_WAITING")}>{t.reload}</button></div>}
    {toast&&<div className="app-toast" role="status">{t[toast]}</div>}
    {showInstall&&<div className="app-install" role="dialog" aria-label={t.install}><div className="app-install-icon" aria-hidden="true">CL</div><div className="app-install-copy"><strong>{t.install}</strong><span>{isIos&&!installEvent?t.iosHint:t.installHint}</span></div>{installEvent&&<button type="button" className="app-install-go" onClick={install}>{t.install}</button>}<button type="button" className="app-install-x" onClick={dismiss} aria-label={t.close}>×</button></div>}
    <nav className="app-bottom-nav" aria-label="Navegação da app">{items.map(i=>{const active=i.href==="/"?path==="/":path.startsWith(i.href);return <Link key={i.href} href={i.href} className={active?"active":""} aria-current={active?"page":undefined}><span aria-hidden="true">{i.icon}</span><small>{i.label}</small></Link>;})}</nav>

  </>;
}
