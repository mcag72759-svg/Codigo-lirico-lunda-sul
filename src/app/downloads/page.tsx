"use client";

import Link from "next/link";
import HashtagText from "@/components/hashtag-text";
import PostCard from "@/components/social/post-card";
import type { PostCardData } from "@/components/social/post-card";
import { getPublicDownloadUrl } from "@/lib/downloads";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

type Item = {
  id:string; type:string; title:string; artist:string; genre:string; description:string;
  audioUrl:string; imageUrl:string; createdAt:string; authorId:string|null;
  reactionCount:number; reactionSummary?:{reaction:string;count:number}[]; commentCount:number; myReaction:string|null;
  isFollowing:boolean; isMine:boolean; isAuthenticated:boolean; isSaved?:boolean;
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
    {!loaded?<p className="downloads-empty">A carregar ficheiros…</p>:files.length===0?<p className="downloads-empty">Ainda não há ficheiros publicados nesta categoria.</p>:<div className="downloads-grid">{files.map(item=><PostCard
      key={item.id}
      post={{
        ...item,
        type: displayType(item),
        contentType: displayType(item),
        author: item.artist,
        body: item.description,
        mediaUrl: item.audioUrl || item.imageUrl,
        mediaType: mediaKind(item.audioUrl,item.type)==="audio" ? "audio" : mediaKind(item.audioUrl,item.type)==="video" ? "video" : item.imageUrl ? "image" : "",
        isAuthenticated: item.isAuthenticated,
        isMine: item.isMine,
        isSaved: item.isSaved,
        isAdmin: false,
      } as PostCardData}
      variant="library"
      onPostUpdated={(postId,patch)=>setItems(current=>current.map(entry=>entry.id===postId?({...entry,...patch} as Item):entry))}
      onPostDeleted={(postId)=>setItems(current=>current.filter(entry=>entry.id!==postId))}
    />)}</div>}
    <footer className="downloads-footer"><Link href="/">Voltar à página inicial</Link></footer>
  </main>;
}
