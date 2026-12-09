"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";

type Person={id:string;stageName:string;municipality:string;photoUrl:string};
type Conversation={id:string;artist:Person;updatedAt:string;latestMessage:{body:string;createdAt:string;senderId:string;isMine:boolean}|null;unreadCount:number};
type DirectMessage={id:number;body:string;createdAt:string;senderId:string;sender:string;isMine:boolean;readAt:string|null};
const dateLabel=(raw:string)=>new Intl.DateTimeFormat("pt-AO",{dateStyle:"medium",timeStyle:"short"}).format(new Date(raw));

export default function MessagesPage(){
  const [authenticated,setAuthenticated]=useState<boolean|null>(null);
  const [viewer,setViewer]=useState("");
  const [conversations,setConversations]=useState<Conversation[]>([]);
  const [totalMessages,setTotalMessages]=useState(0);
  const [unreadMessages,setUnreadMessages]=useState(0);
  const [activeThread,setActiveThread]=useState<Person|null>(null);
  const [directMessages,setDirectMessages]=useState<DirectMessage[]>([]);
  const [directDraft,setDirectDraft]=useState("");
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");

  const refreshInbox=useCallback(async()=>{
    const response=await fetch("/api/community/messages",{credentials:"same-origin",cache:"no-store"});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error??"Não foi possível carregar as conversas.");
    setConversations(data.conversations??[]);
    setTotalMessages(Number(data.totalMessages??0));
    setUnreadMessages(Number(data.unreadMessages??0));
  },[]);

  const openThread=useCallback(async(artistId:string)=>{
    setBusy(true);
    try{
      const response=await fetch("/api/community/messages?artistId="+encodeURIComponent(artistId),{credentials:"same-origin",cache:"no-store"});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??"Não foi possível abrir esta conversa.");
      if(!data.conversation)throw new Error("Esta conversa já não está disponível.");
      setActiveThread(data.conversation.artist);
      setDirectMessages(data.messages??[]);
    }catch(error){
      setNotice(error instanceof Error?error.message:"Não foi possível abrir a conversa.");
    }finally{
      setBusy(false);
    }
  },[]);

  useEffect(()=>{
    let active=true;
    async function start(){
      try{
        const authResponse=await fetch("/api/community/feed",{credentials:"same-origin",cache:"no-store"});
        const authData=await authResponse.json();
        if(!authResponse.ok)throw new Error(authData.error??"Não foi possível verificar a sessão.");
        const name=authData.artist?.stageName??authData.admin?.displayName??"";
        if(!name){if(active)setAuthenticated(false);return;}
        if(active){setAuthenticated(true);setViewer(name);}
        await refreshInbox();
        const target=new URLSearchParams(window.location.search).get("to")?.trim()??"";
        if(target)await openThread(target);
      }catch(error){
        if(active)setNotice(error instanceof Error?error.message:"Não foi possível carregar as mensagens.");
      }finally{
        if(active)setLoading(false);
      }
    }
    start();
    return()=>{active=false;};
  },[refreshInbox,openThread]);

  async function sendMessage(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const text=directDraft.trim();
    if(!activeThread||!text)return;
    setBusy(true);setNotice("");
    try{
      const response=await fetch("/api/community/messages",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({artistId:activeThread.id,body:text})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error??"Não foi possível enviar a mensagem.");
      setDirectDraft("");
      await openThread(activeThread.id);
      await refreshInbox();
    }catch(error){
      setNotice(error instanceof Error?error.message:"A mensagem não foi enviada.");
    }finally{
      setBusy(false);
    }
  }

  return <main className="messages-page">
    <header className="messages-page-header">
      <div><span className="social-eyebrow">ESPAÇO PRIVADO</span><h1>Mensagens</h1><p>Conversas directas entre os membros da comunidade.</p><small className="messages-total-indicator">{totalMessages} mensagens · {unreadMessages} por ler · {conversations.length} conversas</small></div>
      <Link className="messages-new-button" href="/explorar">＋ Enviar mensagem a alguém</Link>
      <Link className="messages-back-feed" href="/comunidade">← Voltar ao início</Link>
    </header>
    {loading?<div className="messages-loading">A carregar a tua caixa de entrada…</div>:authenticated===false?<section className="messages-login-gate"><span className="messages-gate-icon">✉</span><h2>As tuas conversas ficam aqui.</h2><p>Inicia sessão para consultar mensagens privadas, responder e continuar conversas com artistas.</p><Link href="/">Entrar na plataforma ↗</Link></section>:<section className={"messages-layout"+(activeThread?" has-active-thread":"")}>
      <aside className="messages-inbox-list">
        <div className="messages-inbox-title"><div><strong>Caixa de entrada</strong><small>{conversations.length} {conversations.length===1?"conversa":"conversas"}</small></div><span>●</span></div>
        {conversations.length===0?<div className="messages-list-empty"><span>✉</span><strong>Ainda não há conversas</strong><p>Usa «Enviar mensagem a alguém» para descobrir artistas, escolher o destinatário e iniciar uma conversa privada.</p><Link href="/explorar">Descobrir artistas ↗</Link></div>:conversations.map(conversation=><button type="button" key={conversation.id} className={"messages-conversation"+(activeThread?.id===conversation.artist.id?" active":"")} onClick={()=>openThread(conversation.artist.id)} disabled={busy}>
          <span className="messages-avatar">{conversation.artist.stageName.slice(0,2).toUpperCase()}</span>
          <span className="messages-conversation-copy"><strong>{conversation.artist.stageName}</strong><small>{conversation.latestMessage?.isMine?"Tu: ":""}{conversation.latestMessage?.body??"Nova conversa"}</small><time>{conversation.latestMessage?dateLabel(conversation.latestMessage.createdAt):"Agora"}</time></span>
          {conversation.unreadCount>0&&<span className="messages-unread-count">{conversation.unreadCount}</span>}
        </button>)}
      </aside>
      <section className="messages-thread">
        {!activeThread?<div className="messages-thread-empty"><span>✉</span><h2>Escolhe uma conversa</h2><p>As tuas mensagens privadas aparecem apenas nesta área.</p></div>:<>
          <header className="messages-thread-header">
            <button type="button" className="messages-mobile-back" onClick={()=>{setActiveThread(null);setDirectMessages([]);}}>← Conversas</button>
            <span className="messages-avatar">{activeThread.stageName.slice(0,2).toUpperCase()}</span>
            <div><strong>{activeThread.stageName}</strong><small>{activeThread.municipality||"Membro da comunidade"}</small></div>
          </header>
          <div className="messages-thread-history">
            {directMessages.length===0?<p className="messages-first-note">Esta conversa ainda não tem mensagens. Envia a primeira.</p>:directMessages.map(item=><article key={item.id} className={"messages-bubble"+(item.isMine?" mine":"")}><p>{item.body}</p><small>{item.isMine?"Tu · ":""}{dateLabel(item.createdAt)}</small></article>)}
          </div>
          <form className="messages-send-form" onSubmit={sendMessage}><input value={directDraft} onChange={e=>setDirectDraft(e.target.value)} maxLength={2000} placeholder="Escreve uma mensagem privada…" required/><button type="submit" disabled={busy||!directDraft.trim()}>Enviar ↗</button></form>
        </>}
      </section>
    </section>}
    {notice&&<p className="messages-notice" role="status">{notice}</p>}
    {authenticated&&<p className="messages-session-note">Sessão activa: <strong>{viewer}</strong> · As conversas são privadas.</p>}
  </main>;
}
