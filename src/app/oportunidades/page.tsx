"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Item = { id:string; title:string; body:string; author:string; createdAt:string; location?:string; organizer?:string; eventStartsAt?:string|null; ticketPrice?:string; externalUrl?:string };
export default function ListingPage(){
  const [items,setItems]=useState<Item[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/community/feed",{cache:"no-store",signal:controller.signal})
      .then(async response=>{const data=await response.json();if(!response.ok)throw new Error(data.error||"Não foi possível carregar.");return data;})
      .then(data=>setItems((data.posts??[]).filter((post:Item & {contentType:string})=>post.contentType==="oportunidades")))
      .catch(()=>{if(!controller.signal.aborted)setError("Não foi possível carregar esta área. Tenta novamente mais tarde.");})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[]);
  return <main className="notifications-page">
    <Link className="admin-back-link" href="/comunidade">← Voltar ao início</Link>
    <div className="section-kicker">CÓDIGO LÍRICO · COMUNIDADE</div>
    <h1>Oportunidades</h1>
    <p>Chamadas, formação, parcerias e oportunidades culturais.</p>
    {loading?<p>A carregar…</p>:error?<p className="latest-social-notice">{error}</p>:items.length===0?<p className="latest-empty">Ainda não existem oportunidades publicados nesta área.</p>:<section className="notification-list">{items.map(item=><article className="notification-item" key={item.id}>
      <strong>{item.title}</strong><p>{item.body}</p><small>Por {item.author} · {new Date(item.createdAt).toLocaleString("pt-AO")}</small>
      {item.location&&<p>{item.location}{item.organizer?" · "+item.organizer:""}</p>}
      <Link href={"/comunidade#"+item.id}>Ver publicação ↗</Link>
    </article>)}</section>}
  </main>;
}
