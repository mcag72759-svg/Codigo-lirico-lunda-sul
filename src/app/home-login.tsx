"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

const accountTypes = [
  { href: "/artista/cadastro?tipo=musico", code: "MU", title: "Músico", detail: "Cantores, rappers e instrumentistas" },
  { href: "/artista/cadastro?tipo=beatmaker", code: "BM", title: "Beatmaker", detail: "Produtores de instrumentais e beats" },
  { href: "/artista/cadastro?tipo=criador-digital", code: "CD", title: "Criador digital", detail: "Vídeo, fotografia, design e media" },
  { href: "/artista/cadastro?tipo=produtora", code: "PM", title: "Produtora musical", detail: "Estúdios, editoras e equipas" },
];

export default function HomeLogin(){
  const router=useRouter();
  const [identifier,setIdentifier]=useState("");
  const [password,setPassword]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");

  async function login(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/artist/login",{
        method:"POST",credentials:"same-origin",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({phone:identifier,password}),
      });
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??"Não foi possível iniciar sessão.");
      router.push("/comunidade");
      router.refresh();
    }catch(err){
      setError(err instanceof Error?err.message:"Falha ao iniciar sessão.");
    }finally{setBusy(false);}
  }

  return <section className="hero-login-panel" aria-label="Primeira visita e acesso ao Código Lírico">
    <div className="hero-login-brand">
      <span className="hero-login-mark">CL</span>
      <span className="hero-login-brand-copy"><strong>CÓDIGO LÍRICO</strong><small>LUNDA SUL · ANGOLA</small></span>
      <span className="hero-login-status">ACESSO ABERTO</span>
    </div>
    <div className="first-visit-topline">A TUA PLATAFORMA DE CULTURA E CRIATIVIDADE</div>
    <h2>Entra. Descobre. Participa.</h2>
    <p className="hero-login-intro">Acede à tua conta ou navega livremente. Para publicar e interagir, cria uma conta gratuita.</p>
    <form className="hero-login-form" onSubmit={login}>
      <label>Número de telefone ou e-mail
        <input type="text" inputMode="text" autoComplete="username" value={identifier} onChange={e=>setIdentifier(e.target.value)} placeholder="Telefone ou nome@email.com" required/>
      </label>
      <label>Palavra-passe
        <input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="A tua palavra-passe" minLength={8} maxLength={128} required/>
      </label>
      {error&&<p className="hero-login-error" role="alert">{error}</p>}
      <button className="hero-login-submit" type="submit" disabled={busy}>{busy?"A verificar…":"ENTRAR NA CONTA"}</button>
      <Link className="hero-login-forgot" href="/recuperar-acesso">Esqueci a palavra-passe</Link>
    </form>
    <div className="hero-login-divider"><span>OU</span></div>
    <Link className="hero-login-visitor" href="/comunidade">Entrar como visitante <span>↗</span></Link>
    <div className="account-create-heading"><strong>Criar conta gratuita</strong><span>ESCOLHE O TEU PERFIL</span></div>
    <div className="account-type-grid">
      {accountTypes.map(type=><Link className="account-type-card" href={type.href} key={type.code}>
        <span className="account-type-code">{type.code}</span>
        <span className="account-type-copy"><strong>{type.title}</strong><small>{type.detail}</small></span>
        <span className="account-type-arrow">↗</span>
      </Link>)}
    </div>
    <p className="first-visit-legal">Ao criar conta, consulta os <Link href="/termos">Termos de utilização</Link> e a <Link href="/privacidade">Política de privacidade</Link>.</p>
    <p className="hero-login-footnote">A navegação pública é gratuita. Cada utilizador pode criar uma conta e publicar de acordo com as regras da comunidade.</p>
  </section>;
}
