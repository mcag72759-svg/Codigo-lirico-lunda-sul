"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Opportunity={id:string;title:string;category:string;location:string;deadline:string|null;eligibility:string;description:string;applicationUrl:string;sourceUrl:string};
const dateLabel=(value:string|null)=>value?new Intl.DateTimeFormat("pt-AO",{dateStyle:"medium",timeZone:"Africa/Luanda"}).format(new Date(value)):"Prazo a confirmar";
const safeLink=(value:string)=>{try{const u=new URL(value);return u.protocol==="https:"?u.toString():""}catch{return ""}};
export default function OpportunitiesPage(){
 const [items,setItems]=useState<Opportunity[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 useEffect(()=>{const controller=new AbortController();fetch("/api/discovery",{cache:"no-store",signal:controller.signal}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error("Falha");return d;}).then(d=>setItems(d.opportunities??[])).catch(()=>{if(!controller.signal.aborted)setError("Não foi possível carregar as oportunidades.");}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[]);
 return <main className="notifications-page"><Link className="admin-back-link" href="/comunidade">← Voltar ao início</Link><div className="section-kicker">CÓDIGO LÍRICO · NOVOS CAMINHOS</div><h1>Oportunidades</h1><p>Chamadas, formação, parcerias e oportunidades culturais com informação e fontes.</p>
 {loading?<p>A carregar…</p>:error?<p className="latest-social-notice">{error}</p>:items.length===0?<p className="latest-empty">Ainda não existem oportunidades activas publicadas.</p>:<section className="notification-list">{items.map(o=><article className="notification-item" key={o.id}><strong>{o.title}</strong><p>{o.description}</p><small>{o.category} · {o.location} · {dateLabel(o.deadline)}</small>{o.eligibility&&<p>Requisitos: {o.eligibility}</p>}{safeLink(o.applicationUrl)&&<p><a href={safeLink(o.applicationUrl)} target="_blank" rel="noreferrer">Candidatar-me ↗</a></p>}{safeLink(o.sourceUrl)&&<a href={safeLink(o.sourceUrl)} target="_blank" rel="noreferrer">Consultar fonte ↗</a>}</article>)}</section>}
 </main>;
}
