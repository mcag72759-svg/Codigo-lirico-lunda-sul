"use client";

import Link from "next/link";
import HashtagText from "@/components/hashtag-text";
import { getPublicDownloadUrl } from "@/lib/downloads";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

type Item = {
  id:string; type:string; title:string; artist:string; genre:string; description:string;
  audioUrl:string; imageUrl:string; createdAt:string; authorId:string|null;
  reactionCount:number; commentCount:number; myReaction:string|null;
  isFollowing:boolean; isMine:boolean; isAuthenticated:boolean;
};
type PublicComment = { id:string; body:string; createdAt:string; author:string; photoUrl:string };
type ReactionKind = "like" | "love" | "care" | "haha" | "wow" | "sad" | "angry";
const reactionOptions: { value:ReactionKind; label:string; emoji:string }[] = [
  {value:"like",label:"Gostei",emoji:"👍"},{value:"love",label:"Adoro",emoji:"❤️"},
  {value:"care",label:"Apoio",emoji:"🤗"},{value:"haha",label:"Haha",emoji:"😂"},
  {value:"wow",label:"Uau",emoji:"😮"},{value:"sad",label:"Triste",emoji:"😢"},
  {value:"angry",label:"Irritado",emoji:"😡"},
];
const commentDate=(value:string)=>new Intl.DateTimeFormat("pt-AO",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value));
const labels:Record<string,string>={music:"Música",video:"Vídeo",podcast:"Podcast",gallery:"Galeria",article:"Documento",poetry:"Poesia",event:"Evento"};

function mediaKind(url:string,type:string):"audio"|"video"|"other"{
  const path=url.split(/[?#]/,1)[0].toLowerCase();
  if(type==="video"||/\.(mp4|webm|mov|ogv)$/.test(path))return "video";
  if(type==="music"||type==="podcast"||/\.(mp3|m4a|wav|ogg|oga|aac|flac)$/.test(path))return "audio";
  return "other";
}
function displayType(item:Item){const kind=mediaKind(item.audioUrl,item.type);return kind==="audio"?(item.type==="podcast"?"podcast":"music"):kind==="video"?"video":item.type;}

export default function DownloadsPage(){
  const [items,setItems]=useState<Item[]>([]),[loaded,setLoaded]=useState(false),[filter,setFilter]=useState("all"),[query,setQuery]=useState("");
  const [comments,setComments]=useState<Record<string,PublicComment[]>>({});
  const [expandedComments,setExpandedComments]=useState<Record<string,boolean>>({});
  const [commentDrafts,setCommentDrafts]=useState<Record<string,string>>({});
  const [busyId,setBusyId]=useState<string|null>(null);
  const [reactionMenuFor,setReactionMenuFor]=useState<string|null>(null);
  const [notice,setNotice]=useState("");
  useEffect(()=>{const controller=new AbortController();fetch("/api/content",{signal:controller.signal}).then(r=>{if(!r.ok)throw new Error("Não foi possível carregar os ficheiros.");return r.json() as Promise<Item[]>}).then(setItems).catch(()=>setItems([])).finally(()=>setLoaded(true));return()=>controller.abort()},[]);
  useEffect(()=>{if(!loaded||items.length===0)return;const itemId=new URLSearchParams(window.location.search).get("ficheiro");if(!itemId)return;document.getElementById("download-"+itemId)?.scrollIntoView({behavior:"smooth",block:"start"});},[loaded,items]);
  const files=useMemo(()=>items.filter(i=>i.audioUrl||i.imageUrl).filter(i=>filter==="all"||displayType(i)===filter).filter(i=>!query.trim()||[i.title,i.artist,i.genre].join(" ").toLocaleLowerCase("pt-AO").includes(query.trim().toLocaleLowerCase("pt-AO"))),[items,filter,query]);
  function updateItem(id:string,patch:Partial<Item>){
    setItems(current=>current.map(item=>item.id===id?{...item,...patch}:item));
  }
  async function react(item:Item,kind:ReactionKind="like"){
    if(!item.isAuthenticated){setNotice("Entra na tua conta para reagir a ficheiros.");return;}
    if(busyId)return;
    setBusyId(item.id);setNotice("");
    try{
      const response=await fetch("/api/community/react",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({postId:item.id,reaction:kind})});
      const data=await response.json();if(!response.ok)throw new Error(data.error??"Não foi possível registar a reacção.");
      const delta=data.active?(item.myReaction?0:1):(item.myReaction?-1:0);
      updateItem(item.id,{myReaction:data.active?data.reaction:null,reactionCount:Math.max(0,item.reactionCount+delta)});
    }catch(error){setNotice(error instanceof Error?error.message:"A reacção falhou.");}
    finally{setBusyId(null);}
  }
  async function toggleComments(item:Item){
    const next=!expandedComments[item.id];
    setExpandedComments(current=>({...current,[item.id]:next}));
    if(!next||comments[item.id])return;
    try{
      const response=await fetch("/api/community/comments?postId="+encodeURIComponent(item.id),{credentials:"same-origin",cache:"no-store"});
      const data=await response.json();if(!response.ok)throw new Error(data.error??"Não foi possível carregar comentários.");
      setComments(current=>({...current,[item.id]:data.comments??[]}));
    }catch(error){setNotice(error instanceof Error?error.message:"Não foi possível carregar comentários.");}
  }
  async function submitComment(event:FormEvent<HTMLFormElement>,item:Item){
    event.preventDefault();
    const body=commentDrafts[item.id]?.trim()??"";
    if(!body)return;
    if(!item.isAuthenticated){setNotice("Entra na tua conta para comentar.");return;}
    if(busyId)return;
    setBusyId(item.id);setNotice("");
    try{
      const response=await fetch("/api/community/comments",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({postId:item.id,body})});
      const data=await response.json();if(!response.ok)throw new Error(data.error??"Não foi possível publicar o comentário.");
      const latestResponse=await fetch("/api/community/comments?postId="+encodeURIComponent(item.id),{credentials:"same-origin",cache:"no-store"});
      const latest=await latestResponse.json();if(!latestResponse.ok)throw new Error(latest.error??"Não foi possível actualizar os comentários.");
      setComments(current=>({...current,[item.id]:latest.comments??[]}));
      setCommentDrafts(current=>({...current,[item.id]:""}));
      updateItem(item.id,{commentCount:item.commentCount+1});
    }catch(error){setNotice(error instanceof Error?error.message:"O comentário falhou.");}
    finally{setBusyId(null);}
  }
  async function follow(item:Item){
    if(!item.isAuthenticated){setNotice("Entra na tua conta para seguir este perfil.");return;}
    if(!item.authorId||busyId)return;
    setBusyId(item.id);setNotice("");
    try{
      const response=await fetch("/api/community/follow",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({artistId:item.authorId})});
      const data=await response.json();if(!response.ok)throw new Error(data.error??"Não foi possível actualizar o seguimento.");
      updateItem(item.id,{isFollowing:Boolean(data.following)});
    }catch(error){setNotice(error instanceof Error?error.message:"Não foi possível seguir este perfil.");}
    finally{setBusyId(null);}
  }
  async function share(item:Item){
    const url=new URL(window.location.href);url.searchParams.set("ficheiro",item.id);url.hash="download-"+item.id;
    try{
      if(navigator.share){await navigator.share({title:item.title,text:"Por "+item.artist,url:url.toString()});return;}
      await navigator.clipboard.writeText(url.toString());setNotice("Ligação copiada para partilhares.");
    }catch(error){
      if(error instanceof Error&&error.name!=="AbortError")setNotice("Não foi possível partilhar. Tenta copiar a ligação.");
    }
  }
  return <main className="downloads-page">
    <header className="downloads-header"><Link href="/" className="admin-back-link">← Código Lírico</Link><div className="section-kicker">ARQUIVO PÚBLICO · LUNDA SUL</div><h1>Biblioteca de <em>downloads.</em></h1><p>Ficheiros publicados pela plataforma, disponíveis para ouvir, consultar e descarregar.</p></header>
    {notice&&<p className="downloads-notice" role="status">{notice}</p>}<div className="downloads-toolbar"><input aria-label="Pesquisar ficheiros" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Pesquisar por título, artista ou categoria…"/><div className="latest-filters">{[["all","Todos"],["music","Música"],["video","Vídeos"],["podcast","Podcasts"],["gallery","Imagens"],["article","Documentos"]].map(([v,l])=><button key={v} type="button" className={filter===v?"latest-filter active":"latest-filter"} onClick={()=>setFilter(v)}>{l}</button>)}</div></div>
    {!loaded?<p className="downloads-empty">A carregar ficheiros…</p>:files.length===0?<p className="downloads-empty">Ainda não há ficheiros publicados nesta categoria.</p>:<div className="downloads-grid">{files.map(item=><article className="download-card" id={"download-"+item.id} key={item.id}>
      <span className="latest-category">{labels[displayType(item)]??displayType(item).toUpperCase()} · {item.genre}</span><h2>{item.title}</h2><p>Por {item.artist}</p>{item.description&&<p className="download-description"><HashtagText text={item.description}/></p>}
      {mediaKind(item.audioUrl,item.type)==="video"&&item.audioUrl&&<video controls preload="metadata" playsInline src={item.audioUrl}/>}
      {mediaKind(item.audioUrl,item.type)==="audio"&&item.audioUrl&&<audio aria-label={`Reproduzir ${item.title}`} controls preload="metadata" src={item.audioUrl}/>}
      <div className="download-actions">{item.audioUrl&&<a className="button button-light" href={getPublicDownloadUrl(item.audioUrl)} download aria-label={`Descarregar ${item.title}`}>Descarregar ficheiro ↓</a>}{item.imageUrl&&<a className="download-link" href={getPublicDownloadUrl(item.imageUrl)} download>Descarregar capa ↓</a>}</div>
      <div className="downloads-social-actions" aria-label="Acções do ficheiro">
        <div className="latest-reaction-control" role="group" aria-label="Reagir ao ficheiro">
          <button className="latest-like-button" type="button" onClick={()=>void react(item,"like")} onContextMenu={event=>event.preventDefault()} disabled={busyId===item.id} aria-pressed={Boolean(item.myReaction)}>
            <span>{reactionOptions.find(option=>option.value===item.myReaction)?.emoji??"👍"}</span>{reactionOptions.find(option=>option.value===item.myReaction)?.label??"Gostei"} · {item.reactionCount}
          </button>
          <button className="latest-reaction-more" type="button" aria-label="Mais reacções" aria-expanded={reactionMenuFor===item.id} onClick={()=>setReactionMenuFor(current=>current===item.id?null:item.id)} onContextMenu={event=>event.preventDefault()}>⌄</button>
          {reactionMenuFor===item.id&&<div className="latest-reaction-menu" role="group" aria-label="Escolher reacção">{reactionOptions.map(option=><button key={option.value} type="button" title={option.label} aria-label={option.label} onClick={()=>{void react(item,option.value);setReactionMenuFor(null);}} onContextMenu={event=>event.preventDefault()}>{option.emoji}</button>)}</div>}
        </div>
        <button type="button" onClick={()=>void toggleComments(item)}>Comentar · {item.commentCount}</button>
        <button type="button" onClick={()=>void share(item)}>Partilhar ↗</button>
        {item.authorId&&!item.isMine&&<button type="button" onClick={()=>void follow(item)} disabled={busyId===item.id}>{item.isFollowing?"A seguir":"Seguir"}</button>}
        {item.authorId&&!item.isMine&&<Link href={"/mensagens?to="+encodeURIComponent(item.authorId)}>Enviar mensagem ↗</Link>}
        {!item.isAuthenticated&&<Link href="/comunidade">Entrar para interagir ↗</Link>}
      </div>
      {expandedComments[item.id]&&<div className="latest-social-comments">
        {(comments[item.id]??[]).length===0?<p className="community-no-comments">Ainda não há comentários.</p>:(comments[item.id]??[]).map(comment=><div className="community-comment" id={"comment-"+comment.id} key={comment.id}><strong>{comment.author}</strong><p><HashtagText text={comment.body}/></p><small>{commentDate(comment.createdAt)}</small></div>)}
        {item.isAuthenticated?<form className="community-comment-form" onSubmit={event=>void submitComment(event,item)}><input value={commentDrafts[item.id]??""} onChange={event=>setCommentDrafts(current=>({...current,[item.id]:event.target.value}))} maxLength={2000} placeholder="Escreve um comentário…" required/><button type="submit" disabled={busyId===item.id}>Enviar</button></form>:<p className="latest-social-login">Entra na <Link href="/comunidade">Comunidade</Link> para comentar.</p>}
      </div>}
    </article>)}</div>}
    <footer className="downloads-footer"><Link href="/">Voltar à página inicial</Link></footer>
  </main>;
}
