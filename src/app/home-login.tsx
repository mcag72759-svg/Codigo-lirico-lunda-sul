"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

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

  return <section className="hero-login-panel" aria-label="Entrar no Código Lírico">
    <div className="hero-login-brand">
      <span className="hero-login-mark">CL</span>
      <span className="hero-login-brand-copy"><strong>CÓDIGO LÍRICO</strong><small>LUNDA SUL · ANGOLA</small></span>
    </div>
    <h2>Entra na comunidade.</h2>
    <p className="hero-login-intro">Acede à tua conta para partilhar, descobrir artistas e acompanhar novas oportunidades.</p>
    <form className="hero-login-form" onSubmit={login}>
      <label>Número de telefone ou e-mail
        <input type="text" inputMode="text" autoComplete="username" value={identifier} onChange={e=>setIdentifier(e.target.value)} placeholder="Telefone ou nome@email.com" required/>
      </label>
      <label>Palavra-passe
        <input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Introduz a tua palavra-passe" minLength={8} maxLength={128} required/>
      </label>
      {error&&<p className="hero-login-error" role="alert">{error}</p>}
      <button className="hero-login-submit" type="submit" disabled={busy}>{busy?"A verificar…":"ENTRAR"}</button>
      <Link className="hero-login-forgot" href="/artista/cadastro#ativacao-antiga">Esqueci a palavra-passe</Link>
      <div className="hero-login-divider"/>
      <Link className="hero-login-create" href="/artista/cadastro">Criar conta gratuita</Link>
    </form>
    <p className="hero-login-footnote">A navegação pública continua livre. Entra ou cria uma conta para participar e publicar.</p>
  </section>;
}
