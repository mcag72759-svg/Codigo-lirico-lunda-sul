"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type EventItem={id:string;title:string;category:string;municipality:string;venue:string;startsAt:string|null;endsAt:string|null;organizer:string;description:string;registrationUrl:string;sourceUrl:string};
const dateLabel=(value:string|null)=>value?new Intl.DateTimeFormat("pt-AO",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Luanda"}).format(new Date(value)):"Data a confirmar";
const safeLink=(value:string)=>{try{const u=new URL(value);return u.protocol==="https:"?u.toString():""}catch{return ""}};
export default function EventsPage(){
 const [items,setItems]=useState<EventItem[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 useEffect(()=>{const controller=new AbortController();fetch("/api/discovery",{cache:"no-store",signal:controller.signal}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error("Falha");return d;}).then(d=>setItems(d.events??[])).catch(()=>{if(!controller.signal.aborted)setError("Não foi possível carregar os eventos.");}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[]);
 return <main className="notifications-page"><Link className="admin-back-link" href="/comunidade">← Voltar ao início</Link><div className="section-kicker">CÓDIGO LÍRICO · AGENDA CULTURAL</div><h1>Eventos</h1><p>Agenda cultural e iniciativas publicadas pela comunidade e pela administração.</p>
 {loading?<p>A carregar…</p>:error?<p className="latest-social-notice">{error}</p>:items.length===0?<p className="latest-empty">Ainda não existem eventos publicados.</p>:<section className="notification-list">{items.map(e=><article className="notification-item" key={e.id}><strong>{e.title}</strong><p>{e.description}</p><small>{e.category} · {e.municipality} · {dateLabel(e.startsAt)}{e.endsAt?" — "+dateLabel(e.endsAt):""}</small><p>{e.organizer}{e.venue?" · "+e.venue:""}</p>{safeLink(e.registrationUrl)&&<p><a href={safeLink(e.registrationUrl)} target="_blank" rel="noreferrer">Inscrição / bilhetes ↗</a></p>}{safeLink(e.sourceUrl)&&<a href={safeLink(e.sourceUrl)} target="_blank" rel="noreferrer">Fonte oficial ↗</a>}</article>)}</section>}
 </main>;
}
