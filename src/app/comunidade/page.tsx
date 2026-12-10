"use client";

import Link from "next/link";
import Image from "next/image";
import FounderSocialLinks from "@/components/founder-social-links";
import HashtagText from "@/components/hashtag-text";
import { extractHashtags } from "@/lib/hashtags";
import { getPublicDownloadUrl } from "@/lib/downloads";
import { upload } from "@vercel/blob/client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

type Artist={stageName:string;applicationId:string;photoUrl:string;profileType:string};
type AdminViewer={id:string;displayName:string;role:string};
type Post={
  id:string;authorId:string;title:string;contentType:string;body:string;externalUrl:string;mediaUrl:string;mediaType:string;
  location:string;organizer:string;eventStartsAt:string|null;ticketPrice:string;ticketUrl:string;
  scheduledAt:string|null;visibility:string;status:string;createdAt:string;
  author:string;municipality:string;genre:string;photoUrl:string;profileType:string;
  reactionCount:number;reactionSummary:{reaction:string;count:number}[];commentCount:number;viewCount:number;myReaction:string|null;isMine:boolean;isFollowing:boolean;isSaved:boolean;
  recommendationReason?:string|null;
};
type Comment={id:string;body:string;createdAt:string;authorId:string;author:string;photoUrl:string};
type ReactionPerson={actorId:string;reaction:string;stageName:string;photoUrl:string};
type HighlightArtist={id:string;stageName:string;municipality:string;genre:string;photoUrl:string};
const dateLabel=(raw:string)=>new Intl.DateTimeFormat("pt-AO",{dateStyle:"medium",timeStyle:"short"}).format(new Date(raw));
const categoryLabels:Record<string,string>={text:"Texto",music:"Música",video:"Vídeo",poetry:"Poesia",event:"Evento",organization:"Organização",partnership:"Parceria",announcement:"Anúncio",article:"Artigo",gallery:"Foto",flyer:"Panfleto",opportunity:"Oportunidade",link:"Link",advertisement:"Anúncio",general:"Texto"};
const reactionOptions=[
  {value:"like",label:"Gostei",emoji:"👍"},
  {value:"love",label:"Adoro",emoji:"❤️"},
  {value:"care",label:"Apoio",emoji:"🤗"},
  {value:"haha",label:"Haha",emoji:"😆"},
  {value:"wow",label:"Uau",emoji:"😮"},
  {value:"sad",label:"Triste",emoji:"😢"},
] as const;
type ReactionKind=(typeof reactionOptions)[number]["value"];

function AudioPostPlayer({src,title,author}:{src:string;title:string;author:string}){
  const audioRef=useRef<HTMLAudioElement|null>(null);
  const [playing,setPlaying]=useState(false);
  useEffect(()=>{
    const audio=audioRef.current;
    if(!audio)return;
    const onPlay=()=>setPlaying(true);
    const onPause=()=>setPlaying(false);
    const onEnded=()=>setPlaying(false);
    audio.addEventListener("play",onPlay);
    audio.addEventListener("pause",onPause);
    audio.addEventListener("ended",onEnded);
    return ()=>{
      audio.removeEventListener("play",onPlay);
      audio.removeEventListener("pause",onPause);
      audio.removeEventListener("ended",onEnded);
    };
  },[]);
  async function togglePlayback(){
    const audio=audioRef.current;
    if(!audio)return;
    if(!audio.paused){audio.pause();return;}
    document.querySelectorAll<HTMLAudioElement>("audio[data-community-audio]").forEach(item=>{if(item!==audio)item.pause();});
    try{await audio.play();}catch{setPlaying(false);}
  }
  return <div className="social-audio-cover">
    <div className="social-audio-art" aria-hidden="true"><span>CL</span><i>♫</i></div>
    <div className="social-audio-copy">
      <strong>{title||"Faixa musical"}</strong>
      <span>{author}</span>
      <small>{playing?"A reproduzir":"Áudio · Código Lírico"}</small>
    </div>
    <button type="button" className="social-audio-play" onClick={()=>void togglePlayback()} aria-label={playing?"Pausar música":"Reproduzir música"} aria-pressed={playing}>{playing?"Ⅱ":"▶"}</button>
    <audio ref={audioRef} data-community-audio src={src} preload="none" aria-hidden="true" tabIndex={-1}/>
  </div>;
}

function PostViewTracker({postId,onViewed}:{postId:string;onViewed:(id:string,total:number)=>void}){
  const marker=useRef<HTMLSpanElement|null>(null);
  useEffect(()=>{
    const element=marker.current;
    if(!element||typeof IntersectionObserver==="undefined")return;
    let sent=false;
    const observer=new IntersectionObserver(entries=>{
      if(sent||!entries.some(entry=>entry.isIntersecting))return;
      sent=true;observer.disconnect();
      fetch("/api/community/views",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({postId})})
        .then(response=>response.json()).then(data=>{if(typeof data.viewCount==="number")onViewed(postId,data.viewCount);})
        .catch(()=>{});
    },{threshold:0.5});
    observer.observe(element);
    return()=>observer.disconnect();
  },[postId,onViewed]);
  return <span ref={marker} className="community-view-sentinel" aria-hidden="true"/>;
}

export default function CommunityPage(){
  const [artist,setArtist]=useState<Artist|null>(null);
  const [adminViewer,setAdminViewer]=useState<AdminViewer|null>(null);
  const [posts,setPosts]=useState<Post[]>([]);
  const [totalPosts,setTotalPosts]=useState(0);
  const [feedPage,setFeedPage]=useState(0);
  const [feedHasMore,setFeedHasMore]=useState(false);
  const [loadingMore,setLoadingMore]=useState(false);
  const [featuredArtists,setFeaturedArtists]=useState<HighlightArtist[]>([]);
  const [composerExpanded,setComposerExpanded]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [postTitle,setPostTitle]=useState("");
  const [externalUrl,setExternalUrl]=useState("");
  const [postType,setPostType]=useState("general");
  const [body,setBody]=useState("");
  const [visibility,setVisibility]=useState("public");
  const [eventStartsAt,setEventStartsAt]=useState("");
  const [eventLocation,setEventLocation]=useState("");
  const [eventOrganizer,setEventOrganizer]=useState("");
  const [ticketPrice,setTicketPrice]=useState("");
  const [ticketUrl,setTicketUrl]=useState("");
  const [file,setFile]=useState<File|null>(null);
  const [comments,setComments]=useState<Record<string,Comment[]>>({});
  const [commentDrafts,setCommentDrafts]=useState<Record<string,string>>({});
  const [expanded,setExpanded]=useState<Record<string,boolean>>({});
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [bookmarkBusyId,setBookmarkBusyId]=useState<string|null>(null);
  const [reactionPickerFor,setReactionPickerFor]=useState<string|null>(null);
  const [reactionPickerPosition,setReactionPickerPosition]=useState({top:0,left:12});
  const [reactionListFor,setReactionListFor]=useState<string|null>(null);
  const [reactionPeople,setReactionPeople]=useState<ReactionPerson[]>([]);
  const [reactionListLoading,setReactionListLoading]=useState(false);
  const [captionExpanded,setCaptionExpanded]=useState<Record<string,boolean>>({});
  const [postMenuFor,setPostMenuFor]=useState<string|null>(null);
  const [editingPost,setEditingPost]=useState<Post|null>(null);
  const [editTitle,setEditTitle]=useState("");
  const [editBody,setEditBody]=useState("");
  const reactionPressTimer=useRef<number|null>(null);
  const longPressHandled=useRef(false);
  const composerHashtags=extractHashtags(postTitle+" "+body);
  const [feedOrder,setFeedOrder]=useState<"for-you"|"recent"|"popular"|"following">("for-you");

  const refresh=useCallback(async()=>{
    const response=await fetch("/api/community/feed?mode="+encodeURIComponent(feedOrder),{credentials:"same-origin",cache:"no-store"});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error??"Não foi possível carregar a comunidade.");
    setArtist(data.artist??null);setAdminViewer(data.admin??null);setPosts(data.posts??[]);setTotalPosts(Number(data.totalPosts??0));setFeedPage(0);setFeedHasMore(Boolean(data.hasMore));
  },[feedOrder]);

  async function loadMorePosts(){
    if(!feedHasMore||loadingMore)return;
    setLoadingMore(true);
    try{
      const nextPage=feedPage+1;
      const response=await fetch("/api/community/feed?page="+nextPage+"&mode="+encodeURIComponent(feedOrder),{credentials:"same-origin",cache:"no-store"});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??"Não foi possível carregar mais publicações.");
      setPosts(current=>{
        const existing=new Set(current.map(post=>post.id));
        return [...current,...(data.posts??[]).filter((post:Post)=>!existing.has(post.id))];
      });
      setFeedPage(Number(data.page??nextPage));
      setFeedHasMore(Boolean(data.hasMore));
    }catch(error){setMessage(error instanceof Error?error.message:"Não foi possível carregar mais publicações.");}
    finally{setLoadingMore(false);}
  }

  async function changeFeedOrder(nextMode:"for-you"|"recent"|"popular"|"following"){
    if(nextMode===feedOrder)return;
    setFeedOrder(nextMode);
    setLoadingMore(false);
    try{
      const response=await fetch("/api/community/feed?mode="+encodeURIComponent(nextMode),{credentials:"same-origin",cache:"no-store"});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??"Não foi possível mudar a ordem do feed.");
      setPosts(data.posts??[]);
      setFeedPage(0);
      setFeedHasMore(Boolean(data.hasMore));
      setTotalPosts(Number(data.totalPosts??0));
    }catch(error){
      setMessage(error instanceof Error?error.message:"Não foi possível actualizar o feed.");
    }
  }

const visiblePosts=[...posts]
    .filter(post=>feedOrder!=="following"||post.isFollowing||post.isMine)
    .sort((a,b)=>feedOrder==="popular"
      ? (b.reactionCount*2+b.commentCount*3+b.viewCount)-(a.reactionCount*2+a.commentCount*3+a.viewCount)
      : feedOrder==="recent"
        ? b.createdAt.localeCompare(a.createdAt)
        : 0);

  const updatePostViews=useCallback((id:string,total:number)=>{
    setPosts(current=>current.map(post=>post.id===id?{...post,viewCount:total}:post));
  },[]);

  useEffect(()=>{
    let active=true;
    fetch("/api/community/feed",{credentials:"same-origin",cache:"no-store"})
      .then(response=>response.json().then(data=>({response,data})))
      .then(({response,data})=>{
        if(!active)return;
        if(!response.ok)throw new Error(data.error??"Não foi possível carregar a comunidade.");
        setArtist(data.artist??null);setAdminViewer(data.admin??null);setPosts(data.posts??[]);setTotalPosts(Number(data.totalPosts??0));setFeedPage(0);setFeedHasMore(Boolean(data.hasMore));
      })
      .catch(error=>{if(active)setMessage(error instanceof Error?error.message:"Erro ao carregar a comunidade.");})
      .finally(()=>{if(active)setLoaded(true);});
    return()=>{active=false;};
  },[]);

  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    if(params.get("inbox")==="1") window.location.replace("/mensagens");
    if(params.get("composer")==="1"){
      setComposerExpanded(true);
      window.setTimeout(()=>document.querySelector(".social-composer-shell")?.scrollIntoView({behavior:"smooth",block:"center"}),80);
      params.delete("composer");
      const query=params.toString();
      window.history.replaceState(null,"",window.location.pathname+(query?"?"+query:"")+window.location.hash);
    }
  },[]);

  useEffect(()=>{
    let active=true;
    fetch("/api/discovery",{credentials:"same-origin",cache:"no-store"})
      .then(async response=>{
        if(!response.ok)throw new Error("Não foi possível carregar os destaques.");
        return await response.json() as {artists?:HighlightArtist[]};
      })
      .then(data=>{if(active)setFeaturedArtists((data.artists??[]).slice(0,10));})
      .catch(()=>{if(active)setFeaturedArtists([]);});
    return()=>{active=false;};
  },[]);


  async function logout(){
    setBusy(true);
    try{
      await fetch(artist?"/api/artist/session":"/api/admin/session",{method:"DELETE",credentials:"same-origin"});
      setArtist(null);setAdminViewer(null);setComments({});setExpanded({});
      setMessage("Sessão terminada.");
    }finally{setBusy(false);}
    await refresh().catch(()=>{});
  }

  async function submitPost(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!body.trim()&&!file&&!externalUrl.trim()){setMessage("Escreve uma mensagem, escolhe um ficheiro ou indica uma ligação.");return;}
    if(postType==="link"&&!externalUrl.trim()){setMessage("Indica a ligação HTTPS que queres partilhar.");return;}
    if(postType==="event"&&(!eventStartsAt||!eventLocation.trim()||!eventOrganizer.trim())){setMessage("Para publicar um evento, indica data, local e organização responsável.");return;}
    if(ticketUrl.trim()&&!/^https:\/\//i.test(ticketUrl.trim())){setMessage("A ligação para bilhetes deve começar por HTTPS.");return;}
    if(externalUrl.trim()&&!/^https:\/\//i.test(externalUrl.trim())){setMessage("A ligação tem de começar por HTTPS.");return;}
    setBusy(true);setMessage("A preparar a publicação…");
    try{
      let mediaUrl="";let mediaType="none";let sizeBytes=0;
      if(file){
        const allowed=["image/jpeg","image/png","image/webp","audio/mpeg","audio/mp4","audio/wav","audio/x-wav","audio/ogg","video/mp4","video/webm"];
        if(!allowed.includes(file.type))throw new Error("Formato não permitido. Usa imagem, áudio ou vídeo.");
        if(file.size>200*1024*1024)throw new Error("O ficheiro ultrapassa 200 MB.");
        const blob=await upload(file.name,file,{access:"public",handleUploadUrl:"/api/artist/upload"});
        mediaUrl=blob.url;mediaType=file.type;sizeBytes=file.size;
      }
      const title=postTitle.trim()||body.trim().slice(0,90)||"Partilha da comunidade";
      const response=await fetch("/api/community/posts",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({title,contentType:postType,body:body.trim(),externalUrl:externalUrl.trim(),mediaUrl,mediaType,sizeBytes,visibility,eventStartsAt:eventStartsAt?new Date(eventStartsAt).toISOString():null,location:eventLocation.trim(),organizer:eventOrganizer.trim(),ticketPrice:ticketPrice.trim(),ticketUrl:ticketUrl.trim()})});
      const data=await response.json();if(!response.ok)throw new Error(data.error??"Não foi possível enviar a publicação.");
      setPostTitle("");setPostType("general");setBody("");setExternalUrl("");setFile(null);setVisibility("public");setEventStartsAt("");setEventLocation("");setEventOrganizer("");setTicketPrice("");setTicketUrl("");setComposerExpanded(false);
      (event.currentTarget as HTMLFormElement).reset();
      await refresh();setMessage("Publicação publicada imediatamente. A equipa acompanha o conteúdo depois de ficar visível.");
    }catch(error){setMessage(error instanceof Error?error.message:"O envio falhou.");}
    finally{setBusy(false);}
  }

  function clearReactionPress(){
    if(reactionPressTimer.current!==null){
      window.clearTimeout(reactionPressTimer.current);
      reactionPressTimer.current=null;
    }
  }

  function startReactionPress(postId:string,rect:DOMRect){
    clearReactionPress();
    longPressHandled.current=false;
    const pickerWidth=Math.min(300,window.innerWidth-24);
    const left=Math.max(12,Math.min(window.innerWidth-pickerWidth-12,rect.left+rect.width/2-pickerWidth/2));
    const top=rect.top>=74?rect.top-58:rect.bottom+8;
    setReactionPickerPosition({top,left});
    reactionPressTimer.current=window.setTimeout(()=>{
      longPressHandled.current=true;
      setReactionPickerFor(postId);
    },420);
  }

  useEffect(()=>()=>clearReactionPress(),[]);

  async function openReactionList(postId:string){
    setReactionListFor(postId);
    setReactionListLoading(true);
    try{
      const response=await fetch("/api/community/react?postId="+encodeURIComponent(postId),{credentials:"same-origin",cache:"no-store"});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??"Não foi possível carregar as reacções.");
      setReactionPeople((data.people??[]) as ReactionPerson[]);
    }catch(error){
      setReactionPeople([]);
      setMessage(error instanceof Error?error.message:"Não foi possível carregar as reacções.");
    }finally{setReactionListLoading(false);}
  }

  async function copyPostLink(post:Post){
    const url=window.location.origin+"/comunidade#"+post.id;
    try{
      if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(url);
      else{
        const field=document.createElement("textarea");
        field.value=url;field.style.position="fixed";field.style.opacity="0";
        document.body.appendChild(field);field.select();document.execCommand("copy");field.remove();
      }
      setMessage("Ligação copiada.");
    }catch{setMessage("Não foi possível copiar a ligação.");}
    setPostMenuFor(null);
  }

  async function hidePost(postId:string){
    setPostMenuFor(null);
    try{
      if(artist||adminViewer){
        const response=await fetch("/api/community/feedback",{
          method:"POST",
          credentials:"same-origin",
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify({postId,feedback:"hide"}),
        });
        const data=await response.json();
        if(!response.ok)throw new Error(data.error??"Não foi possível guardar esta preferência.");
      }
      setPosts(items=>items.filter(post=>post.id!==postId));
      setMessage(artist||adminViewer
        ?"Publicação ocultada. As próximas sugestões vão evitar este conteúdo."
        :"Publicação ocultada neste feed.");
    }catch(error){
      setMessage(error instanceof Error?error.message:"Não foi possível ocultar a publicação.");
    }
  }

  function beginEditPost(post:Post){
    setEditingPost(post);setEditTitle(post.title);setEditBody(post.body);setPostMenuFor(null);
  }

  async function saveEditedPost(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!editingPost||!editTitle.trim())return;
    setBusy(true);
    try{
      const response=await fetch("/api/community/posts",{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:editingPost.id,title:editTitle.trim(),body:editBody.trim()})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??"Não foi possível editar a publicação.");
      setPosts(items=>items.map(post=>post.id===editingPost.id?{...post,title:editTitle.trim(),body:editBody.trim()}:post));
      setEditingPost(null);setMessage("Publicação actualizada.");
    }catch(error){setMessage(error instanceof Error?error.message:"A edição falhou.");}
    finally{setBusy(false);}
  }

  async function deleteOwnPost(post:Post){
    if(!window.confirm("Apagar esta publicação?"))return;
    setPostMenuFor(null);setBusy(true);
    try{
      const response=await fetch("/api/community/posts",{method:"DELETE",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:post.id})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??"Não foi possível apagar a publicação.");
      setPosts(items=>items.filter(item=>item.id!==post.id));setMessage("Publicação apagada.");
    }catch(error){setMessage(error instanceof Error?error.message:"Não foi possível apagar a publicação.");}
    finally{setBusy(false);}
  }

  async function changePostVisibility(post:Post){
    const visibility=post.visibility==="public"?"followers":"public";
    setPostMenuFor(null);setBusy(true);
    try{
      const response=await fetch("/api/community/posts",{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:post.id,action:"visibility",visibility})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??"Não foi possível alterar a visibilidade.");
      setPosts(items=>items.map(item=>item.id===post.id?{...item,visibility}:item));
      setMessage(visibility==="public"?"Publicação agora visível para todos.":"Publicação visível apenas para seguidores.");
    }catch(error){setMessage(error instanceof Error?error.message:"Não foi possível alterar a visibilidade.");}
    finally{setBusy(false);}
  }

  async function adminWarnAuthor(post:Post){
    setPostMenuFor(null);setBusy(true);
    try{
      const response=await fetch("/api/admin/community-moderation",{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"warning",id:post.authorId,reason:"A tua publicação foi sinalizada pela equipa de moderação do Código Lírico. Revê as regras da comunidade."})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??"Não foi possível avisar o autor.");
      setMessage("Aviso enviado ao autor.");
    }catch(error){setMessage(error instanceof Error?error.message:"Não foi possível avisar o autor.");}
    finally{setBusy(false);}
  }

  async function adminSuspendAuthor(post:Post){
    if(!window.confirm("Suspender a conta de "+post.author+"? A conta deixará de publicar enquanto estiver suspensa."))return;
    setPostMenuFor(null);setBusy(true);
    try{
      const response=await fetch("/api/admin/artist-applications",{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:post.authorId,status:"suspended"})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??"Não foi possível suspender o autor.");
      setPosts(items=>items.filter(item=>item.authorId!==post.authorId));
      setMessage("Conta do autor suspensa.");
    }catch(error){setMessage(error instanceof Error?error.message:"Não foi possível suspender o autor.");}
    finally{setBusy(false);}
  }

  async function adminRemovePost(post:Post){
    if(!window.confirm("Remover definitivamente esta publicação?"))return;
    setPostMenuFor(null);setBusy(true);
    try{
      const response=await fetch("/api/admin/community-moderation",{method:"DELETE",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:post.id,type:"post"})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??"Não foi possível remover a publicação.");
      setPosts(items=>items.filter(item=>item.id!==post.id));setMessage("Publicação removida pela administração.");
    }catch(error){setMessage(error instanceof Error?error.message:"Não foi possível remover a publicação.");}
    finally{setBusy(false);}
  }

  async function react(postId:string,kind:ReactionKind){
    if(!artist&&!adminViewer){setMessage("Inicia sessão para reagir a publicações.");return;}
    const current=posts.find(post=>post.id===postId);
    if(!current)return;
    const nextReaction=current.myReaction===kind?null:kind;
    const delta=current.myReaction===null&&nextReaction!==null?1:current.myReaction!==null&&nextReaction===null?-1:0;
    setPosts(items=>items.map(post=>post.id===postId?{...post,myReaction:nextReaction,reactionCount:Math.max(0,post.reactionCount+delta)}:post));
    if(typeof navigator!=="undefined"&&"vibrate" in navigator)navigator.vibrate(10);
    try{
      const response=await fetch("/api/community/react",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({postId,reaction:kind})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??"Não foi possível reagir.");
      setPosts(items=>items.map(post=>post.id===postId?{...post,myReaction:data.reaction??null}:post));
      await refresh();
    }catch(error){
      setPosts(items=>items.map(post=>post.id===postId?{...post,myReaction:current.myReaction,reactionCount:current.reactionCount}:post));
      await refresh().catch(()=>{});
      setMessage(error instanceof Error?error.message:"A reacção falhou.");
    }
  }


  async function follow(artistId:string){
    if(!artist&&!adminViewer){setMessage("Inicia sessão para seguir perfis.");return;}
    setBusy(true);
    try{
      const response=await fetch("/api/community/follow",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({artistId})});
      const data=await response.json();if(!response.ok)throw new Error(data.error??"Não foi possível actualizar o seguimento.");
      await refresh();setMessage(data.following?"Agora estás a seguir este artista.":"Deixaste de seguir este artista.");
    }catch(error){setMessage(error instanceof Error?error.message:"Não foi possível seguir o perfil.");}
    finally{setBusy(false);}
  }

  async function toggleComments(postId:string){
    const next=!expanded[postId];setExpanded(current=>({...current,[postId]:next}));
    if(next&&!comments[postId]){
      try{
        const response=await fetch("/api/community/comments?postId="+encodeURIComponent(postId),{credentials:"same-origin",cache:"no-store"});
        const data=await response.json();if(!response.ok)throw new Error(data.error??"Comentários indisponíveis.");
        setComments(current=>({...current,[postId]:data.comments??[]}));
      }catch(error){setMessage(error instanceof Error?error.message:"Não foi possível carregar comentários.");}
    }
  }

  async function submitComment(event:FormEvent<HTMLFormElement>,postId:string){
    event.preventDefault();
    const text=commentDrafts[postId]?.trim()??"";
    if(!text)return;
    setBusy(true);
    try{
      const response=await fetch("/api/community/comments",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({postId,body:text})});
      const data=await response.json();if(!response.ok)throw new Error(data.error??"Não foi possível comentar.");
      setCommentDrafts(current=>({...current,[postId]:""}));
      const latest=await fetch("/api/community/comments?postId="+encodeURIComponent(postId),{credentials:"same-origin",cache:"no-store"}).then(r=>r.json());
      setComments(current=>({...current,[postId]:latest.comments??[]}));await refresh();
    }catch(error){setMessage(error instanceof Error?error.message:"O comentário falhou.");}
    finally{setBusy(false);}
  }

  async function toggleBookmark(post:Post){
    if(!artist&&!adminViewer){setMessage("Inicia sessão para guardar publicações na tua conta.");return;}
    if(bookmarkBusyId)return;
    setBookmarkBusyId(post.id);setMessage("");
    const nextSaved=!post.isSaved;
    setPosts(items=>items.map(item=>item.id===post.id?{...item,isSaved:nextSaved}:item));
    try{
      const response=await fetch("/api/community/bookmarks",{
        method:nextSaved?"POST":"DELETE",
        credentials:"same-origin",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({postId:post.id}),
      });
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??"Não foi possível actualizar os guardados.");
      setPosts(items=>items.map(item=>item.id===post.id?{...item,isSaved:Boolean(data.saved)}:item));
      setMessage(data.saved?"Publicação guardada na tua conta.":"Publicação removida dos guardados.");
    }catch(error){
      setPosts(items=>items.map(item=>item.id===post.id?{...item,isSaved:!nextSaved}:item));
      setMessage(error instanceof Error?error.message:"Não foi possível guardar a publicação.");
    }finally{setBookmarkBusyId(null);}
  }

  async function reportComment(commentId:string){
    if(!artist){setMessage("Inicia sessão para denunciar um comentário.");return;}
    setBusy(true);
    try{
      const response=await fetch("/api/community/report",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({targetType:"comment",targetId:commentId,reason:"Comentário que merece revisão pela equipa."})});
      const data=await response.json();if(!response.ok)throw new Error(data.error??"Não foi possível enviar a denúncia.");
      setMessage("Denúncia do comentário enviada à equipa de moderação.");
    }catch(error){setMessage(error instanceof Error?error.message:"Não foi possível denunciar o comentário.");}
    finally{setBusy(false);}
  }

  async function sharePost(post:Post){
    const url=window.location.origin+"/comunidade#"+post.id;
    try{
      if(navigator.share) await navigator.share({title:post.title||"Código Lírico",text:post.body||("Publicação de "+post.author),url});
      else if(navigator.clipboard){await navigator.clipboard.writeText(url);setMessage("Ligação da publicação copiada.");}
      else setMessage("Este navegador não permite partilhar automaticamente.");
    }catch(error){
      if(error instanceof Error&&error.name!=="AbortError")setMessage("Não foi possível partilhar esta publicação.");
    }
  }

  async function report(postId:string){
    if(!artist){setMessage("Inicia sessão para denunciar uma publicação.");return;}
    setBusy(true);
    try{
      const response=await fetch("/api/community/report",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({targetType:"post",targetId:postId,reason:"Conteúdo que merece revisão pela equipa."})});
      const data=await response.json();if(!response.ok)throw new Error(data.error??"Não foi possível enviar a denúncia.");
      setMessage("Denúncia enviada à equipa de moderação.");
    }catch(error){setMessage(error instanceof Error?error.message:"Não foi possível denunciar.");}
    finally{setBusy(false);}
  }

  return <main className="community-page social-network-page">
    <div className="social-network-layout">
      <section className="social-main-column">
        <header className="social-feed-header">
          <h1>Início</h1>
        </header>

        {(artist||adminViewer)?<div className="community-account-bar social-account-bar">
          <span>Ligado como <strong>{artist?.stageName??adminViewer?.displayName}</strong>{adminViewer?" · Administração":""}</span>
          <div><button type="button" onClick={logout} disabled={busy}>Terminar sessão</button></div>
        </div>:null}

        {artist ? <section className="social-composer-shell">
          {!composerExpanded ? <div className="social-composer-collapsed">
            <div className="social-composer-top">
              <div className="community-avatar social-user-avatar">{artist.photoUrl ? <Image src={artist.photoUrl} alt="" width={42} height={42} sizes="42px" unoptimized={!artist.photoUrl.includes("blob.vercel-storage.com")}/> : artist.stageName.slice(0,2).toUpperCase()}</div>
              <button type="button" className="social-quick-input" onClick={()=>setComposerExpanded(true)}>Em que estás a pensar, {artist.stageName}?</button>
            </div>
            <div className="social-composer-quick-actions">
              <button type="button" onClick={()=>{setPostType("gallery");setComposerExpanded(true);}}>▧ Foto / vídeo</button>
              <button type="button" onClick={()=>{setPostType("music");setComposerExpanded(true);}}>♫ Música</button>
              <button type="button" onClick={()=>{setPostType("poetry");setComposerExpanded(true);}}>✎ Poesia</button>
              <button type="button" onClick={()=>{setPostType("event");setComposerExpanded(true);}}>▦ Evento</button>
            </div>
          </div> : <form className="community-composer social-composer" onSubmit={submitPost}>
            <div className="social-composer-top">
              <div className="community-avatar social-user-avatar">{artist.photoUrl ? <Image src={artist.photoUrl} alt="" width={42} height={42} sizes="42px" unoptimized={!artist.photoUrl.includes("blob.vercel-storage.com")}/> : artist.stageName.slice(0,2).toUpperCase()}</div>
              <div><strong>Criar publicação</strong><small>Partilha algo com a comunidade.</small></div>
              <button className="social-composer-close" type="button" onClick={()=>setComposerExpanded(false)} aria-label="Fechar criação">×</button>
            </div>
            <label>Tipo de publicação<select value={postType} onChange={e=>setPostType(e.target.value)}><option value="general">Publicação geral</option><option value="text">Texto</option><option value="music">Música</option><option value="video">Vídeo</option><option value="poetry">Poesia</option><option value="flyer">Panfleto / cartaz</option><option value="opportunity">Oportunidade</option><option value="event">Evento</option><option value="partnership">Parceria</option><option value="link">Ligação externa</option><option value="advertisement">Anúncio</option><option value="gallery">Fotografia / galeria</option></select></label>
            <label>Título<input value={postTitle} onChange={e=>setPostTitle(e.target.value)} maxLength={160} placeholder="Dá um título à tua publicação"/></label>
            <textarea value={body} onChange={e=>setBody(e.target.value)} maxLength={5000} rows={4} placeholder="Em que estás a pensar?"></textarea>
            <div className="community-hashtag-hint"><span>Escreve <strong>#Assunto</strong> no texto. As hashtags ficam clicáveis e ajudam outros membros a descobrir a publicação.</span><Link href="/hashtags">Explorar temas ↗</Link>
              {composerHashtags.length>0&&<div className="community-hashtag-preview"><small>Temas detectados</small>{composerHashtags.map(tag=><Link key={tag} href={"/hashtags/"+encodeURIComponent(tag)}>#{tag}</Link>)}</div>}
            </div>
            <div className="community-composer-tools">
              <label className="community-file-label">Anexar imagem, áudio ou vídeo<input type="file" accept="image/jpeg,image/png,image/webp,audio/mpeg,audio/mp4,audio/wav,audio/x-wav,audio/ogg,video/mp4,video/webm" onChange={e=>setFile(e.target.files?.[0]??null)}/><span>{file?file.name:"Escolher ficheiro · até 200 MB"}</span></label>
              <label className="community-visibility">Visibilidade<select value={visibility} onChange={e=>setVisibility(e.target.value)}><option value="public">Público</option><option value="followers">Só seguidores</option></select></label>
            </div>
            {postType==="event"&&<div className="social-event-fields">
              <label>Data e hora<input type="datetime-local" value={eventStartsAt} onChange={e=>setEventStartsAt(e.target.value)} required/></label>
              <label>Local<input value={eventLocation} onChange={e=>setEventLocation(e.target.value)} maxLength={180} placeholder="Município e local" required/></label>
              <label>Organização responsável<input value={eventOrganizer} onChange={e=>setEventOrganizer(e.target.value)} maxLength={160} required/></label>
              <label>Preço do bilhete (opcional)<input value={ticketPrice} onChange={e=>setTicketPrice(e.target.value)} maxLength={60}/></label>
              <label>Ligação para bilhetes (HTTPS, opcional)<input type="url" value={ticketUrl} onChange={e=>setTicketUrl(e.target.value)} maxLength={2048} placeholder="https://…"/></label>
            </div>}
            <label>Ligação externa (HTTPS)<input type="url" value={externalUrl} onChange={e=>setExternalUrl(e.target.value)} maxLength={2048} placeholder="https://…" required={postType==="link"}/></label>
            <div className="community-composer-bottom"><small>Publica apenas conteúdo teu ou que tens autorização para partilhar. A equipa pode moderar conteúdos denunciados.</small><button className="button button-light" type="submit" disabled={busy}>{busy?"A publicar…":"Publicar"}</button></div>
          </form>}
        </section> : adminViewer ? <div className="social-admin-shortcut"><span>Conta de administração</span><Link href="/admin/publicar">Abrir centro de publicações ↗</Link></div> : <div className="social-public-composer">
          <div className="social-compose-avatar">＋</div>
          <div className="social-public-prompt"><strong>Em que estás a pensar?</strong><small>Entra para publicar, reagir e conversar com artistas.</small></div>
          <Link className="social-compose-cta" href="/">Entrar</Link>
          <Link className="social-register-cta" href="/artista/cadastro">Criar conta</Link>
        </div>}

        {featuredArtists.length>0 && <section className="community-highlights" aria-label="Artistas em destaque">
          <div className="community-highlights-heading"><div><span className="social-eyebrow">VOZES DA COMUNIDADE</span><h2>Artistas em destaque</h2></div><Link href="/explorar#artistas">Ver todos ↗</Link></div>
          <div className="community-highlights-list">
            <Link className="community-highlight-card community-highlight-discover" href="/explorar#artistas"><span className="community-highlight-photo"><span>＋</span></span><strong>Descobrir</strong><small>Mais artistas</small></Link>
            {featuredArtists.map(person=><Link className="community-highlight-card" href={"/perfil/"+person.id} key={person.id}>
              <span className="community-highlight-photo">{person.photoUrl ? <Image src={person.photoUrl} alt="" width={76} height={88} sizes="76px" unoptimized={!person.photoUrl.includes("blob.vercel-storage.com")}/> : person.stageName.slice(0,2).toUpperCase()}</span>
              <strong>{person.stageName}</strong>
              <small>{person.municipality}</small>
            </Link>)}
          </div>
        </section>}

        <section className="community-feed social-feed">
          <div className="community-feed-heading social-feed-heading"><h2>Publicações</h2><div className="community-feed-sort" aria-label="Ordenar publicações">
            <button type="button" className={feedOrder==="for-you"?"active":""} aria-pressed={feedOrder==="for-you"} onClick={()=>{void changeFeedOrder("for-you");}}>Para ti</button>
            <button type="button" className={feedOrder==="recent"?"active":""} aria-pressed={feedOrder==="recent"} onClick={()=>{void changeFeedOrder("recent");}}>Recentes</button>
            <button type="button" className={feedOrder==="popular"?"active":""} aria-pressed={feedOrder==="popular"} onClick={()=>{void changeFeedOrder("popular");}}>Populares</button>
            <button type="button" className={feedOrder==="following"?"active":""} aria-pressed={feedOrder==="following"} onClick={()=>{void changeFeedOrder("following");}}>A seguir</button>
          </div></div>
          {!loaded?<p className="latest-empty social-empty">A carregar publicações…</p>:visiblePosts.length===0?<div className="social-empty-state"><span>✦</span><strong>O início ainda está tranquilo.</strong><p>As primeiras partilhas dos criadores vão aparecer aqui.</p></div>:visiblePosts.map(post=><article className="community-post social-post" id={post.id} key={post.id}>
            <PostViewTracker postId={post.id} onViewed={updatePostViews}/>
            <div className="community-post-head social-post-head">
              <div className="community-avatar">{post.photoUrl ? <Image src={post.photoUrl} alt="" width={42} height={42} sizes="42px" unoptimized={!post.photoUrl.includes("blob.vercel-storage.com")}/> : post.author.slice(0,2).toUpperCase()}</div>
              <div className="community-author">
                <strong><Link className="social-author-profile-link" href={"/perfil/"+post.authorId}>{post.author}</Link></strong>
                <span>{post.profileType === "member" ? "Membro da comunidade" : post.profileType === "professional" ? "Profissional cultural" : post.profileType === "organization" ? "Organização / estúdio" : [post.genre, post.municipality].filter(Boolean).join(" · ")}</span>
                <small>{dateLabel(post.createdAt)} · <span aria-label={post.visibility==="followers"?"Visível para seguidores":"Visível para todos"}>{post.visibility==="followers"?"♧ Seguidores":"◎ Público"}</span></small>
              </div>
              {post.status!=="approved"?<span className="community-status">{post.status==="pending"?"A aguardar revisão":post.scheduledAt?"Agendado":"Não aprovado"}</span>:<div className="social-post-menu-wrap">
                <button className="social-post-menu-trigger" type="button" aria-label={"Mais opções para a publicação de "+post.author} aria-haspopup="menu" aria-expanded={postMenuFor===post.id} onClick={()=>setPostMenuFor(current=>current===post.id?null:post.id)}>⋯</button>
                {postMenuFor===post.id&&<>
                  <button className="social-post-menu-backdrop" type="button" aria-label="Fechar menu da publicação" onClick={()=>setPostMenuFor(null)}/>
                  <div className="social-post-menu" role="menu" aria-label="Acções da publicação">
                    <button type="button" role="menuitem" onClick={()=>{void toggleBookmark(post);setPostMenuFor(null);}}><span aria-hidden="true">▣</span>{post.isSaved?"Remover dos guardados":"Guardar"}</button>
                    <button type="button" role="menuitem" onClick={()=>{void sharePost(post);setPostMenuFor(null);}}><span aria-hidden="true">↗</span>Partilhar</button>
                    <button type="button" role="menuitem" onClick={()=>void copyPostLink(post)}><span aria-hidden="true">⧉</span>Copiar ligação</button>
                    {post.mediaUrl&&<a role="menuitem" href={getPublicDownloadUrl(post.mediaUrl)} download onClick={()=>setPostMenuFor(null)}><span aria-hidden="true">↓</span>Descarregar anexo</a>}
                    {!post.isMine&&<button type="button" role="menuitem" onClick={()=>{void report(post.id);setPostMenuFor(null);}}><span aria-hidden="true">⚑</span>Denunciar</button>}
                    <button type="button" role="menuitem" onClick={()=>{void hidePost(post.id);}}><span aria-hidden="true">◉</span>Ocultar</button>
                    {post.isMine&&<>
                      <div className="social-post-menu-separator" role="separator"/>
                      <button type="button" role="menuitem" onClick={()=>beginEditPost(post)}><span aria-hidden="true">✎</span>Editar publicação</button>
                      <button type="button" role="menuitem" onClick={()=>void changePostVisibility(post)}><span aria-hidden="true">◉</span>Visibilidade: {post.visibility==="public"?"Público":"Seguidores"}</button>
                      <button type="button" role="menuitem" className="is-danger" onClick={()=>void deleteOwnPost(post)}><span aria-hidden="true">⌫</span>Apagar publicação</button>
                    </>}
                    {adminViewer&&<>
                      <div className="social-post-menu-separator" role="separator"/>
                      <button type="button" role="menuitem" onClick={()=>void adminWarnAuthor(post)}><span aria-hidden="true">!</span>Avisar autor</button>
                      <button type="button" role="menuitem" className="is-danger" onClick={()=>void adminSuspendAuthor(post)}><span aria-hidden="true">⊘</span>Suspender autor</button>
                      <button type="button" role="menuitem" className="is-danger" onClick={()=>void adminRemovePost(post)}><span aria-hidden="true">⌫</span>Remover publicação</button>
                    </>}
                  </div>
                </>}
              </div>}
            </div>
            <div className="community-content-label">{categoryLabels[post.contentType]??post.contentType}</div>
            {feedOrder==="for-you"&&post.recommendationReason&&<div className="community-recommendation-note" title="Sugestão ordenada por interesses, seguimentos, actualidade e variedade">✦ {post.recommendationReason}</div>}
            {post.mediaUrl&&post.mediaType.startsWith("image/")&&<Image className="community-post-image" src={post.mediaUrl} alt={"Imagem partilhada por "+post.author} width={1200} height={900} sizes="(max-width: 760px) 100vw, 760px" unoptimized={!post.mediaUrl.includes("blob.vercel-storage.com")}/>}
            {post.mediaUrl&&post.mediaType.startsWith("video/")&&<video className="community-post-video" src={post.mediaUrl} controls playsInline preload="metadata"/>}
            {post.mediaUrl&&post.mediaType.startsWith("audio/")&&<AudioPostPlayer src={post.mediaUrl} title={post.title} author={post.author}/>}
            {post.title&&!(post.mediaUrl&&post.mediaType.startsWith("audio/"))&&<h3 className="community-post-title"><HashtagText text={post.title}/></h3>}
            {post.body&&<div className="community-post-caption"><p className={captionExpanded[post.id]?"":"is-clamped"}><HashtagText text={post.body}/></p>{post.body.length>150&&<button type="button" className="community-caption-toggle" onClick={()=>setCaptionExpanded(current=>({...current,[post.id]:!current[post.id]}))}>{captionExpanded[post.id]?"Ver menos":"Ver mais"}</button>}</div>}
            {post.externalUrl&&<a className="community-ticket-link" href={post.externalUrl} target="_blank" rel="noreferrer">Abrir ligação externa ↗</a>}
            {post.location&&<p className="community-event-meta">{post.eventStartsAt?dateLabel(post.eventStartsAt)+" · ":""}{post.location}{post.organizer?" · "+post.organizer:""}</p>}
            {(post.ticketPrice||post.ticketUrl)&&<div className="community-event-meta">{post.ticketPrice&&<span>Bilhete: {post.ticketPrice}</span>}{post.ticketUrl&&<a className="community-ticket-link" href={post.ticketUrl} target="_blank" rel="noreferrer">Bilhetes / inscrição ↗</a>}</div>}
            {post.status==="approved"&&(post.reactionCount>0||post.commentCount>0)&&<div className="social-engagement-summary">
              <button type="button" className="social-reaction-count" aria-label="Ver quem reagiu" onClick={()=>void openReactionList(post.id)}>
                <span className="social-engagement-emojis">{(post.reactionSummary??[]).slice(0,3).map(item=><span key={item.reaction} title={reactionOptions.find(option=>option.value===item.reaction)?.label??item.reaction}>{reactionOptions.find(option=>option.value===item.reaction)?.emoji??"👍"}</span>)}</span>
                <span>{post.reactionCount}</span>
              </button>
              <button type="button" className="social-comment-count" onClick={()=>toggleComments(post.id)} aria-label={"Ver "+post.commentCount+" comentários"}>{post.commentCount} {post.commentCount===1?"comentário":"comentários"}</button>
            </div>}
            {reactionListFor===post.id&&<div className="social-reaction-list-layer">
              <button className="social-modal-backdrop" type="button" aria-label="Fechar lista de reacções" onClick={()=>setReactionListFor(null)}/>
              <section className="social-reaction-list" role="dialog" aria-modal="true" aria-labelledby={"reaction-list-title-"+post.id}>
                <header><h3 id={"reaction-list-title-"+post.id}>Quem reagiu</h3><button type="button" aria-label="Fechar" onClick={()=>setReactionListFor(null)}>×</button></header>
                {reactionListLoading?<p role="status">A carregar…</p>:reactionPeople.length===0?<p>Ainda não há reacções.</p>:<div className="social-reaction-people">{reactionPeople.map(person=><div key={person.actorId} className="social-reaction-person">
                  <span className="social-reaction-person-avatar">{person.photoUrl?<Image src={person.photoUrl} alt="" width={36} height={36} sizes="36px" unoptimized={!person.photoUrl.includes("blob.vercel-storage.com")}/>:person.stageName.slice(0,2).toUpperCase()}</span>
                  <strong>{person.stageName}</strong>
                  <span>{reactionOptions.find(option=>option.value===person.reaction)?.emoji??"👍"}</span>
                </div>)}</div>}
              </section>
            </div>}
            {post.status==="approved"&&<div className="community-post-actions social-post-actions">
              <div className="social-reaction-picker" role="group" aria-label="Reagir à publicação">
                <button className={"reaction-button reaction-primary"+(post.myReaction?" is-active":"")} type="button" aria-label={post.myReaction?reactionOptions.find(option=>option.value===post.myReaction)?.label??"Reagiste":"Gostei"} aria-pressed={Boolean(post.myReaction)}
                  onPointerDown={event=>startReactionPress(post.id,event.currentTarget.getBoundingClientRect())}
                  onPointerUp={clearReactionPress} onPointerLeave={clearReactionPress} onPointerCancel={clearReactionPress}
                  onClick={()=>{if(longPressHandled.current){longPressHandled.current=false;return;}void react(post.id,"like");}}
                  onContextMenu={event=>event.preventDefault()} disabled={busy}>
                  <span className="reaction-emoji" aria-hidden="true">{reactionOptions.find(option=>option.value===post.myReaction)?.emoji??"👍"}</span>
                </button>
                {reactionPickerFor===post.id&&<div className="reaction-menu" style={{top:reactionPickerPosition.top,left:reactionPickerPosition.left}} role="group" aria-label="Escolher reacção">{reactionOptions.map(option=><button key={option.value} type="button" title={option.label} aria-label={option.label} onClick={()=>{void react(post.id,option.value);setReactionPickerFor(null);}}>{option.emoji}</button>)}</div>}
              </div>
              <button className="social-comment-action" type="button" onClick={()=>toggleComments(post.id)} aria-label="Comentar" aria-expanded={Boolean(expanded[post.id])}><span aria-hidden="true">▢</span></button>
              <button className="social-share-action" type="button" onClick={()=>void sharePost(post)} aria-label="Partilhar"><span aria-hidden="true">↗</span></button>
              <button className={"social-save-action"+(post.isSaved?" is-saved":"")} type="button" onClick={()=>void toggleBookmark(post)} disabled={bookmarkBusyId===post.id} aria-pressed={Boolean(post.isSaved)} aria-label={post.isSaved?"Remover dos guardados":"Guardar publicação"}><span aria-hidden="true">{post.isSaved?"▣":"▢"}</span></button>
            </div>}
            {expanded[post.id]&&<div className="community-comments">
              {(comments[post.id]??[]).length===0?<p className="community-no-comments">Ainda não há comentários.</p>:(comments[post.id]??[]).map(comment=><div className="community-comment" id={"comment-"+comment.id} key={comment.id}><strong>{comment.author}</strong><p><HashtagText text={comment.body}/></p><small>{dateLabel(comment.createdAt)}</small>{artist&&comment.authorId!==artist.applicationId&&<button className="community-comment-report" type="button" onClick={()=>void reportComment(comment.id)} disabled={busy}>Denunciar comentário</button>}</div>)}
              {(artist||adminViewer)&&<form className="community-comment-form" onSubmit={e=>submitComment(e,post.id)}><input value={commentDrafts[post.id]??""} onChange={e=>setCommentDrafts(current=>({...current,[post.id]:e.target.value}))} maxLength={2000} placeholder="Escreve um comentário…" required/><button type="submit" disabled={busy}>Enviar</button></form>}
            </div>}
          </article>)}
          {feedHasMore&&<div className="social-load-more"><button type="button" onClick={()=>void loadMorePosts()} disabled={loadingMore}>{loadingMore?"A carregar…":"Carregar mais publicações"}</button></div>}
        </section>
        {editingPost&&<div className="social-edit-layer">
          <button className="social-modal-backdrop" type="button" aria-label="Fechar edição" onClick={()=>setEditingPost(null)}/>
          <form className="social-edit-dialog" role="dialog" aria-modal="true" aria-labelledby="social-edit-title" onSubmit={saveEditedPost}>
            <header><h2 id="social-edit-title">Editar publicação</h2><button type="button" aria-label="Fechar" onClick={()=>setEditingPost(null)}>×</button></header>
            <label>Título<input value={editTitle} onChange={event=>setEditTitle(event.target.value)} maxLength={160} required/></label>
            <label>Legenda<textarea value={editBody} onChange={event=>setEditBody(event.target.value)} maxLength={5000} rows={5}/></label>
            <div><button type="button" className="social-edit-cancel" onClick={()=>setEditingPost(null)}>Cancelar</button><button type="submit" disabled={busy||!editTitle.trim()}>Guardar alterações</button></div>
          </form>
        </div>}
        {message&&<p className="community-message" role="status">{message}</p>}
      </section>

      <aside className="social-rightbar" aria-label="Informações e atalhos da comunidade">
        <section className="social-side-card social-side-summary"><span className="social-side-kicker">CÓDIGO LÍRICO</span><strong className="social-side-number">{totalPosts.toLocaleString("pt-AO")}</strong><span className="social-side-label">publicações públicas</span><p>Uma rede para descobrir música, poesia, cultura e talento angolano.</p></section>
        <section className="social-side-card social-shortcuts"><h3>Explora mais</h3><Link href="/guardados"><span>▣</span><span><strong>Publicações guardadas</strong><small>A tua colecção privada</small></span><b>↗</b></Link><Link href="/hashtags"><span>#</span><span><strong>Temas e hashtags</strong><small>Descobre assuntos populares</small></span><b>↗</b></Link><Link href="/eventos"><span>▦</span><span><strong>Agenda cultural</strong><small>Eventos e encontros</small></span><b>↗</b></Link><Link href="/oportunidades"><span>✦</span><span><strong>Oportunidades</strong><small>Projectos e parcerias</small></span><b>↗</b></Link></section>
        <section className="social-side-card social-guidelines"><h3>Uma comunidade melhor</h3><p>Partilha conteúdo teu, respeita outros criadores e denuncia publicações que violem as regras.</p><Link href="/termos">Consultar regras da plataforma ↗</Link></section>
      </aside>
    </div>
    <FounderSocialLinks />
    <footer className="social-footer"><Link href="/termos">Termos</Link><Link href="/privacidade">Privacidade</Link><span>© {new Date().getFullYear()} Código Lírico</span></footer>
  </main>;
}
