"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type PendingPost={id:string;title:string;contentType:string;body:string;mediaUrl:string;mediaType:string;visibility:string;location:string;organizer:string;eventStartsAt:string|null;ticketPrice:string;ticketUrl:string;scheduledAt:string|null;createdAt:string;authorId:string;artist:string;municipality:string;status?:string};
type Report={id:number;reporterId:string;targetType:string;targetId:string;reason:string;status:string;createdAt:string;reporter:string};
type Warning={id:string;artistId:string;reason:string;createdAt:string;artist:string;adminId:string|null};

export default function CommunityModerationPage(){
  const [posts,setPosts]=useState<PendingPost[]>([]);
  const [reports,setReports]=useState<Report[]>([]);
  const [warnings,setWarnings]=useState<Warning[]>([]);
  const [recentPosts,setRecentPosts]=useState<PendingPost[]>([]);
  const [authorized,setAuthorized]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");

  const load=useCallback(async()=>{
    const response=await fetch("/api/admin/community-moderation",{credentials:"same-origin",cache:"no-store"});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error??"Inicia sessão no painel administrativo.");
    setPosts(data.posts??[]);setRecentPosts(data.recentPosts??[]);setReports(data.reports??[]);setWarnings(data.warnings??[]);setAuthorized(true);
  },[]);
  useEffect(()=>{
    let active=true;
    fetch("/api/admin/community-moderation",{credentials:"same-origin",cache:"no-store"})
      .then(response=>response.json().then(data=>({response,data})))
      .then(({response,data})=>{
        if(!active)return;
        if(!response.ok)throw new Error(data.error??"Inicia sessão no painel administrativo.");
        setPosts(data.posts??[]);setRecentPosts(data.recentPosts??[]);setReports(data.reports??[]);setAuthorized(true);
      })
      .catch(error=>{if(active)setMessage(error instanceof Error?error.message:"Acesso não autorizado.")})
      .finally(()=>{if(active)setLoaded(true)});
    return()=>{active=false};
  },[]);

  async function decide(type:"post"|"report",id:string,status:string){
    setBusy(true);
    try{
      const response=await fetch("/api/admin/community-moderation",{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({type,id,status})});
      const data=await response.json();if(!response.ok)throw new Error(data.error??"Não foi possível guardar a decisão.");
      await load();setMessage("Decisão guardada.");
    }catch(error){setMessage(error instanceof Error?error.message:"Erro de moderação.");}
    finally{setBusy(false);}
  }

  async function warnArtist(post:PendingPost){
    const reason=window.prompt("Motivo do aviso para "+post.artist+". Indica a regra violada, como conteúdo sexual explícito, pornografia ou publicação fora da finalidade criativa:");
    if(!reason?.trim())return;
    setBusy(true);
    try{
      const response=await fetch("/api/admin/community-moderation",{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"warning",id:post.authorId,reason})});
      const data=await response.json();if(!response.ok)throw new Error(data.error??"Não foi possível emitir o aviso.");
      await load();setMessage("Aviso enviado ao artista e registado na auditoria.");
    }catch(error){setMessage(error instanceof Error?error.message:"Erro ao emitir aviso.");}
    finally{setBusy(false);}
  }
  async function removePost(id:string){
    if(!window.confirm("Apagar permanentemente esta publicação e os comentários, gostos e visualizações associados?"))return;
    setBusy(true);
    try{
      const response=await fetch("/api/admin/community-moderation",{method:"DELETE",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});
      const data=await response.json();if(!response.ok)throw new Error(data.error??"Não foi possível apagar a publicação.");
      await load();setMessage("Publicação removida.");
    }catch(error){setMessage(error instanceof Error?error.message:"Erro ao remover publicação.");}
    finally{setBusy(false);}
  }

  return <main className="admin-publish-page">
    <Link className="admin-back-link" href="/admin/publicar">← Voltar à administração</Link>
    <div className="admin-publish-heading"><span className="section-kicker">ADMINISTRAÇÃO / COMUNIDADE</span><h1>Moderação <em>da comunidade.</em></h1><p>As publicações entram imediatamente no feed. A equipa acompanha o conteúdo, analisa denúncias, emite avisos e retira violações.</p></div>
    {!loaded?<p className="admin-security-note">A verificar sessão…</p>:!authorized?<div className="admin-publish-form"><h2>Sessão administrativa necessária</h2><p className="admin-security-note">{message||"Entra no painel principal e depois regressa a esta página."}</p><Link className="button button-light" href="/admin/publicar">Abrir painel administrativo ↗</Link></div>:<>
      <section className="admin-publication-list">
        <div className="admin-list-heading"><h2>Fila antiga de revisão</h2><span>{posts.length} pendentes</span></div>
        {posts.length===0?<p className="admin-security-note">Não há publicações pendentes.</p>:posts.map(post=><article className="admin-publication-item community-moderation-item" key={post.id}>
          <div><span>{post.contentType.toUpperCase()} · {post.visibility==="followers"?"SÓ SEGUIDORES":"PÚBLICO"} · {post.municipality}</span><h3>{post.title||post.artist}</h3><p>Por {post.artist}</p>{post.body&&<p>{post.body}</p>}{post.eventStartsAt&&<p>{new Date(post.eventStartsAt).toLocaleString("pt-AO")} · {post.location} · {post.organizer}</p>}{post.ticketPrice&&<p>Bilhete: {post.ticketPrice}</p>}{post.scheduledAt&&<p>Agendamento: {new Date(post.scheduledAt).toLocaleString("pt-AO")}</p>}{post.ticketUrl&&<a className="download-link" href={post.ticketUrl} target="_blank" rel="noreferrer">Ver ligação de bilhetes ↗</a>}{post.mediaUrl&&<a className="download-link" href={post.mediaUrl} target="_blank" rel="noreferrer">Pré-visualizar anexo ↗</a>}</div>
          <div className="admin-item-actions"><button className="admin-edit" type="button" disabled={busy} onClick={()=>decide("post",post.id,"approved")}>Aprovar</button><button className="admin-delete" type="button" disabled={busy} onClick={()=>decide("post",post.id,"rejected")}>Rejeitar</button></div>
        </article>)}
      </section>
      <section className="admin-publication-list">
        <div className="admin-list-heading"><h2>Publicações já visíveis</h2><span>{recentPosts.filter(post=>post.status==="approved").length} publicadas</span></div>
        {recentPosts.filter(post=>post.status==="approved").length===0?<p className="admin-security-note">Ainda não existem publicações aprovadas para gerir.</p>:recentPosts.filter(post=>post.status==="approved").map(post=><article className="admin-publication-item community-moderation-item" key={post.id}>
          <div><span>{post.contentType.toUpperCase()} · PÚBLICO · {post.municipality}</span><h3>{post.title||post.artist}</h3><p>Por {post.artist} · {new Date(post.createdAt).toLocaleDateString("pt-AO")}</p>{post.body&&<p>{post.body}</p>}{post.mediaUrl&&<a className="download-link" href={post.mediaUrl} target="_blank" rel="noreferrer">Pré-visualizar anexo ↗</a>}</div>
          <div className="admin-item-actions"><button className="admin-edit" type="button" disabled={busy} onClick={()=>warnArtist(post)}>Emitir aviso</button><button className="admin-delete" type="button" disabled={busy} onClick={()=>decide("post",post.id,"rejected")}>Retirar do público</button><button className="admin-delete" type="button" disabled={busy} onClick={()=>removePost(post.id)}>Apagar</button></div>
        </article>)}
      </section>
      <section className="admin-publication-list">
        <div className="admin-list-heading"><h2>Avisos emitidos aos artistas</h2><span>{warnings.length} registos</span></div>
        {warnings.length===0?<p className="admin-security-note">Ainda não foram emitidos avisos.</p>:warnings.map(warning=><article className="admin-publication-item" key={warning.id}><div><span>{new Date(warning.createdAt).toLocaleString("pt-AO")}</span><h3>{warning.artist}</h3><p>{warning.reason}</p></div></article>)}
      </section>
      <section className="admin-publication-list">
        <div className="admin-list-heading"><h2>Denúncias recebidas</h2><span>{reports.length} pendentes</span></div>
        {reports.length===0?<p className="admin-security-note">Não há denúncias por rever.</p>:reports.map(report=><article className="admin-publication-item community-moderation-item" key={report.id}>
          <div><span>{report.targetType.toUpperCase()} · {report.reporter}</span><h3>Alvo: {report.targetId}</h3><p>{report.reason}</p></div>
          <div className="admin-item-actions"><button className="admin-edit" type="button" disabled={busy} onClick={()=>decide("report",String(report.id),"reviewing")}>Em análise</button><button className="admin-edit" type="button" disabled={busy} onClick={()=>decide("report",String(report.id),"resolved")}>Resolver</button><button className="admin-delete" type="button" disabled={busy} onClick={()=>decide("report",String(report.id),"dismissed")}>Arquivar</button></div>
        </article>)}
      </section>
    </>}
    {message&&<p className="admin-form-message" role="status">{message}</p>}
  </main>;
}
