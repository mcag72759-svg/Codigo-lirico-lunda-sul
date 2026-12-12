"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";

type DiscoveryData = {
  artists: { id:string; stageName:string; headline:string; municipality:string; genre:string; bio:string; link:string; photoUrl:string; accountType:string; profileType:string }[];
  events: { id:string; title:string; category:string; municipality:string; venue:string; startsAt:string|null; endsAt:string|null; organizer:string; description:string; registrationUrl:string; sourceUrl:string }[];
  opportunities: { id:string; title:string; category:string; location:string; deadline:string|null; eligibility:string; description:string; applicationUrl:string; sourceUrl:string }[];
  trends?: {
    tags: { tag:string; score:number; region:string; genre:string }[];
    posts: { id:string; title:string; body:string; region:string; genre:string; score:number }[];
  };
};
const dateLabel=(value:string|null)=>value?new Intl.DateTimeFormat("pt-AO",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Luanda"}).format(new Date(value)):"Data a confirmar";
const safeLink=(value:string)=>{try{const u=new URL(value);return u.protocol==="https:"?u.toString():""}catch{return ""}};
const typeLabel=(a:DiscoveryData["artists"][number])=>a.profileType==="member"||a.accountType==="membro"?"Membro da comunidade":a.profileType==="professional"?"Profissional cultural":a.profileType==="organization"?"Organização / estúdio":a.genre||"Artista / criador";

export default function DiscoverySections(){
  const [data,setData]=useState<DiscoveryData|null>(null);
  const [trends,setTrends]=useState<NonNullable<DiscoveryData["trends"]>>({tags:[],posts:[]});
  const [error,setError]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/discovery",{signal:controller.signal})
      .then(r=>{if(!r.ok)throw new Error("Falha");return r.json() as Promise<DiscoveryData>})
      .then(setData).catch(()=>{if(!controller.signal.aborted)setError(true)});
    fetch("/api/social/trends",{signal:controller.signal})
      .then(r=>r.ok?r.json():Promise.reject(new Error("Falha nas tendências")))
      .then((value:NonNullable<DiscoveryData["trends"]>)=>{if(!controller.signal.aborted)setTrends(value);})
      .catch(()=>{});
    return()=>controller.abort();
  },[]);
  if(error)return <section className="discovery-section section-wrap"><p className="latest-empty">Não foi possível carregar os conteúdos públicos neste momento.</p></section>;
  if(!data)return <section className="discovery-section section-wrap"><p className="latest-empty">A carregar artistas, eventos e oportunidades…</p></section>;
  return <div className="discovery-wrap">
    <section className="discovery-section section-wrap" id="em-alta">
      <div className="section-heading"><div><div className="section-kicker">04 / MOVIMENTO DA COMUNIDADE</div><h2>Em Alta<br/><em>agora.</em></h2></div><p>Assuntos em subida nas últimas 48 horas.</p></div>
      {trends.tags.length===0&&trends.posts.length===0?<p className="latest-empty">As tendências vão aparecer à medida que a comunidade publicar e interagir.</p>:<>
        {trends.tags.length>0&&<div className="discovery-links">{trends.tags.map(tag=><Link className="download-link" key={tag.tag} href={"/hashtags/"+encodeURIComponent(tag.tag)}>#{tag.tag}</Link>)}</div>}
        {trends.posts.length>0&&<div className="discovery-grid">{trends.posts.map(post=><article className="discovery-card" key={post.id}><span className="latest-category">{post.genre}{post.region?" · "+post.region:""}</span><h3><Link href={"/comunidade#"+post.id}>{post.title||"Publicação da comunidade"}</Link></h3><p>{post.body}</p><Link className="download-link" href={"/comunidade#"+post.id}>Ver publicação ↗</Link></article>)}</div>}
      </>}
    </section>
    <section className="discovery-section section-wrap" id="artistas">
      <div className="section-heading"><div><div className="section-kicker">05 / PERFIS PÚBLICOS</div><h2>Quem cria.<br/><em>Quem inspira.</em></h2></div><p>Perfis públicos da comunidade<br/>do Código Lírico.</p></div>
      {data.artists.length===0?<p className="latest-empty">Ainda não há perfis públicos nesta secção.</p>:<div className="discovery-grid">{data.artists.map(a=><article className="discovery-card artist-discovery-card" key={a.id}>
        <Link href={"/perfil/"+a.id} className="artist-avatar-link"><div className="artist-avatar">{a.photoUrl?<Image src={a.photoUrl} alt={"Fotografia de "+a.stageName} width={100} height={100} unoptimized/>:a.stageName.slice(0,2).toUpperCase()}</div></Link><span className="latest-category">{typeLabel(a)}{a.municipality?" · "+a.municipality:""}</span><h3><Link href={"/perfil/"+a.id}>{a.stageName}</Link></h3><p>{a.headline || a.bio}</p><Link className="download-link" href={"/perfil/"+a.id}>Ver perfil ↗</Link>{safeLink(a.link)&&<a className="download-link" href={safeLink(a.link)} target="_blank" rel="noreferrer">Portefólio ↗</a>}
      </article>)}</div>}
      <p className="discovery-footnote">Queres participar na comunidade? <Link href="/artista/cadastro">Criar conta gratuita ↗</Link></p>
    </section>
    <section className="discovery-section section-wrap" id="eventos">
      <div className="section-heading"><div><div className="section-kicker">06 / AGENDA CULTURAL</div><h2>Eventos em<br/><em>movimento.</em></h2></div><p>Agenda pública da cultura<br/>e da comunidade.</p></div>
      {data.events.length===0?<p className="latest-empty">Não há eventos publicados para as próximas datas.</p>:<div className="discovery-grid">{data.events.map(e=><article className="discovery-card" key={e.id}>
        <span className="latest-category">{e.category} · {e.municipality}</span><h3>{e.title}</h3><p className="discovery-date">{dateLabel(e.startsAt)}{e.endsAt?" — "+dateLabel(e.endsAt):""}</p><p>{e.description}</p><small>{e.organizer}{e.venue?" · "+e.venue:""}</small>
        <div className="discovery-links">{safeLink(e.registrationUrl)&&<a className="download-link" href={safeLink(e.registrationUrl)} target="_blank" rel="noreferrer">Inscrição / bilhetes ↗</a>}{safeLink(e.sourceUrl)&&<a className="download-link" href={safeLink(e.sourceUrl)} target="_blank" rel="noreferrer">Fonte oficial ↗</a>}</div>
      </article>)}</div>}
    </section>
    <section className="discovery-section section-wrap" id="oportunidades">
      <div className="section-heading"><div><div className="section-kicker">07 / OPORTUNIDADES</div><h2>Novas portas.<br/><em>Novos caminhos.</em></h2></div><p>Programas e chamadas<br/>com informação e fonte.</p></div>
      {data.opportunities.length===0?<p className="latest-empty">Não há oportunidades activas publicadas.</p>:<div className="discovery-grid">{data.opportunities.map(o=><article className="discovery-card" key={o.id}>
        <span className="latest-category">{o.category} · {o.location}</span><h3>{o.title}</h3><p>{o.description}</p>{o.deadline&&<p className="discovery-date">Prazo: {dateLabel(o.deadline)}</p>}{o.eligibility&&<small>Requisitos: {o.eligibility}</small>}
        <div className="discovery-links">{safeLink(o.applicationUrl)&&<a className="download-link" href={safeLink(o.applicationUrl)} target="_blank" rel="noreferrer">Candidatura ↗</a>}{safeLink(o.sourceUrl)&&<a className="download-link" href={safeLink(o.sourceUrl)} target="_blank" rel="noreferrer">Consultar fonte ↗</a>}</div>
      </article>)}</div>}
    </section>
  </div>;
}
