"use client";

import Link from "next/link";
import { upload } from "@vercel/blob/client";
import { getPublicDownloadUrl } from "@/lib/downloads";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";

type AdminUser = { id:string; displayName:string; email:string; role:string; permissions:string[] };
type AdminRecord = { id:string; displayName:string; email:string; role:string; permissions:string[]; active:boolean; createdAt:string };
type Publication = {
  id:string; type:string; title:string; author:string; category:string; description:string;
  externalUrl:string; mediaUrl:string; imageUrl:string; featured:boolean; status:string; createdAt:string;
  scheduledAt:string|null;eventStartsAt:string|null;location:string;organizer:string;ticketPrice:string;ticketUrl:string;
};
type PlatformPostMetric={id:string;title:string;contentType:string;status:string;createdAt:string;author:string;likes:number;comments:number;views:number};
type PlatformAnalytics={artists:number;publications:number;pending:number;likes:number;comments:number;views:number;follows:number;topPosts:PlatformPostMetric[]};
type ArtistMedia = {
  id:string; title:string; description:string; kind:string; genre:string; mediaUrl:string;
  mimeType:string; sizeBytes:number; downloadAllowed:boolean; status:string; createdAt:string; artist:string;
};
type ArtistApplication = {
  id:string; stageName:string; fullName:string; accountType:string; municipality:string; genre:string; email:string;
  phone:string; bio:string; link:string; status:string; createdAt:string; hasAccount:boolean;
};
const types = [["text","Texto simples"],["article","Artigo / notícia"],["news","Notícia"],["music","Música"],["video","Vídeo"],["podcast","Podcast"],["announcement","Anúncio"],["poetry","Poesia / literatura"],["event","Evento"],["opportunity","Oportunidade"],["gallery","Galeria"],["organization","Organização"],["partnership","Parceria"],["ticket","Bilheteira"],["document","Documento / PDF"],["flyer","Panfleto / cartaz"],["link","Ligação externa"],["advertisement","Anúncio publicitário"],["course","Formação"],["livestream","Transmissão em directo"],["press_release","Comunicado"],["call_for_artists","Chamada para artistas"],["resource","Recurso"]];
const statusLabels:Record<string,string>={pending:"A aguardar revisão",approved:"Aprovado e público",rejected:"Não aprovado"};
const applicationStatusLabels:Record<string,string>={pending:"Candidatura pendente",approved:"Conta activa",rejected:"Candidatura rejeitada",suspended:"Conta suspensa"};
const accountTypeLabels:Record<string,string>={
  membro:"Membro da comunidade",musico:"Músico",cantor:"Cantor / vocalista",rapper:"Rapper / MC",
  beatmaker:"Beatmaker","produtor-musical":"Produtor musical",dj:"DJ",compositor:"Compositor",
  banda:"Banda / grupo musical",poeta:"Poeta",escritor:"Escritor",dancarino:"Dançarino",
  ator:"Actor / actriz",fotografo:"Fotógrafo",videomaker:"Videomaker",designer:"Designer",
  ilustrador:"Ilustrador","criador-digital":"Criador de conteúdos digitais",jornalista:"Jornalista / comunicação",
  "produtor-cultural":"Produtor cultural","organizador-eventos":"Organizador de eventos",
  estudio:"Estúdio",produtora:"Produtora / editora",organizacao:"Organização / associação",
  "selo-musical":"Selo musical",outro:"Outro perfil criativo"
};
function displayAccountTypes(value:string):string {
  return value.split(",").map((item)=>accountTypeLabels[item.trim()]??item.trim()).filter(Boolean).join(" · ");
}
const permissionOptions=[["content.view","Consultar publicações"],["content.publish","Criar e publicar conteúdo"],["content.manage","Editar e remover conteúdo"],["artists.view","Consultar contas de artistas"],["artists.review","Aprovar e rejeitar candidaturas; suspender ou reactivar artistas"],["artists.manage","Remover definitivamente contas de artistas"],["community.moderate","Moderar, retirar e remover publicações"],["analytics.view","Consultar estatísticas"],["administrators.manage","Gerir administradores e permissões"],["site.manage","Suspender / reabrir o site"]];
const rolePresets:Record<string,string[]>={publisher:["content.view","content.publish"],editor:["content.view","content.publish","content.manage"],artist_moderator:["artists.view","artists.review","artists.manage"],community_moderator:["community.moderate"],analyst:["analytics.view"],platform_manager:["content.view","content.publish","content.manage","artists.view","artists.review","artists.manage","community.moderate","analytics.view","site.manage"]};
const roleLabels:Record<string,string>={publisher:"Publicador",editor:"Editor de conteúdo",artist_moderator:"Gestor de artistas",community_moderator:"Mini-admin da comunidade",analyst:"Analista",platform_manager:"Gestor da plataforma"};

export default function AdminPublishPage() {
  const [admin,setAdmin]=useState<AdminUser|null>(null);
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [accessCode,setAccessCode]=useState("");
  const [forgotMode,setForgotMode]=useState(false);
  const [recoveryEmail,setRecoveryEmail]=useState("");
  const [recoveryCode,setRecoveryCode]=useState("");
  const [recoveryPassword,setRecoveryPassword]=useState("");
  const [recoveryPasswordConfirm,setRecoveryPasswordConfirm]=useState("");
  const [securityCurrentPassword,setSecurityCurrentPassword]=useState("");
  const [securityNewPassword,setSecurityNewPassword]=useState("");
  const [securityNewPasswordConfirm,setSecurityNewPasswordConfirm]=useState("");
  const [securityAccessCode,setSecurityAccessCode]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [items,setItems]=useState<Publication[]>([]);
  const [artistMediaItems,setArtistMediaItems]=useState<ArtistMedia[]>([]);
  const [artistApplications,setArtistApplications]=useState<ArtistApplication[]>([]);
  const [activationCredential,setActivationCredential]=useState<{applicationId:string;stageName:string;phone:string;code:string}|null>(null);
  const [administrators,setAdministrators]=useState<AdminRecord[]>([]);
  const [newAdminName,setNewAdminName]=useState("");
  const [newAdminEmail,setNewAdminEmail]=useState("");
  const [newAdminRole,setNewAdminRole]=useState("publisher");
  const [newAdminPermissions,setNewAdminPermissions]=useState<string[]>(rolePresets.publisher);
  const [createdAdminSecret,setCreatedAdminSecret]=useState<{email:string;password:string}|null>(null);
  const [analytics,setAnalytics]=useState<PlatformAnalytics|null>(null);
  const [maintenanceEnabled,setMaintenanceEnabled]=useState(false);
  const [maintenanceMessage,setMaintenanceMessage]=useState("Estamos a preparar melhorias. Voltamos em breve.");
  const [editing,setEditing]=useState<Publication|null>(null);
  const [featured,setFeatured]=useState(false);
  const [mediaFile,setMediaFile]=useState<File|null>(null);
  const [coverFile,setCoverFile]=useState<File|null>(null);

  const loadItems=useCallback(async()=>{
    const [contentResponse,mediaResponse,applicationsResponse,analyticsResponse,administratorsResponse]=await Promise.all([
      fetch("/api/admin/content",{credentials:"same-origin",cache:"no-store"}),
      fetch("/api/admin/artist-media",{credentials:"same-origin",cache:"no-store"}),
      fetch("/api/admin/artist-applications",{credentials:"same-origin",cache:"no-store"}),
      fetch("/api/admin/analytics",{credentials:"same-origin",cache:"no-store"}),
      fetch("/api/admin/administrators",{credentials:"same-origin",cache:"no-store"})
    ]);
    const [contentData,mediaData,applicationsData,analyticsData]=await Promise.all([contentResponse.json(),mediaResponse.json(),applicationsResponse.json(),analyticsResponse.json()]);
    setItems(contentResponse.ok?(contentData.items??[]):[]);
    setArtistMediaItems(mediaResponse.ok?(mediaData.items??[]):[]);
    setArtistApplications(applicationsResponse.ok?(applicationsData.items??[]):[]);
    setAnalytics(analyticsResponse.ok?analyticsData:null);
    setAdministrators(administratorsResponse.ok?(await administratorsResponse.json()).items??[]:[]);
    const settingsResponse=await fetch("/api/admin/site-settings",{credentials:"same-origin",cache:"no-store"});
    if(settingsResponse.ok){const settings=await settingsResponse.json();setMaintenanceEnabled(settings.maintenance===true);setMaintenanceMessage(settings.message||"Estamos a preparar melhorias. Voltamos em breve.");}
  },[]);

  useEffect(()=>{
    let active=true;
    fetch("/api/admin/session",{credentials:"same-origin",cache:"no-store"})
      .then(r=>r.json()).then(async j=>{
        if(!active||!j.authenticated)return;
        setAdmin(j.admin);
        try{await loadItems()}catch(e){setMessage(e instanceof Error?e.message:"Erro ao carregar dados administrativos.")}
      }).catch(()=>{if(active)setMessage("Não foi possível verificar a sessão.")});
    return()=>{active=false};
  },[loadItems]);

  async function login(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setMessage("");
    try{
      const r=await fetch("/api/admin/login",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password,accessCode})});
      const j=await r.json();if(!r.ok)throw new Error(j.error??"Não foi possível iniciar sessão.");
      setAdmin(j.admin);setPassword("");setAccessCode("");await loadItems();setMessage("Sessão iniciada.");
    }catch(e){setMessage(e instanceof Error?e.message:"Erro ao iniciar sessão.");}
    finally{setBusy(false);}
  }

  async function recoverAdminPassword(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(recoveryPassword!==recoveryPasswordConfirm){setMessage("As duas novas palavras-passe não coincidem.");return;}
    setBusy(true);setMessage("");
    try{
      const r=await fetch("/api/admin/credentials/recover",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:recoveryEmail,recoveryCode,newPassword:recoveryPassword})});
      const j=await r.json();if(!r.ok)throw new Error(j.error??"Não foi possível recuperar o acesso.");
      setEmail(recoveryEmail);setPassword("");setAccessCode("");setRecoveryCode("");setRecoveryPassword("");setRecoveryPasswordConfirm("");setForgotMode(false);
      setMessage("Palavra-passe recuperada. Entra novamente com a nova palavra-passe e o teu código privado de acesso.");
    }catch(error){setMessage(error instanceof Error?error.message:"Erro na recuperação da palavra-passe.");}
    finally{setBusy(false);}
  }

  async function changeAdminPassword(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(securityNewPassword!==securityNewPasswordConfirm){setMessage("As duas novas palavras-passe não coincidem.");return;}
    setBusy(true);setMessage("");
    try{
      const r=await fetch("/api/admin/credentials",{method:"PUT",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({currentPassword:securityCurrentPassword,newPassword:securityNewPassword,accessCode:securityAccessCode})});
      const j=await r.json();if(!r.ok)throw new Error(j.error??"Não foi possível alterar a palavra-passe.");
      setAdmin(null);setPassword("");setAccessCode("");setSecurityCurrentPassword("");setSecurityNewPassword("");setSecurityNewPasswordConfirm("");setSecurityAccessCode("");
      setMessage("Palavra-passe alterada. A sessão foi terminada por segurança. Entra com a nova palavra-passe.");
    }catch(error){setMessage(error instanceof Error?error.message:"Erro ao alterar a palavra-passe.");}
    finally{setBusy(false);}
  }

  async function updateSiteMaintenance(enabled:boolean){
    if(!window.confirm(enabled?"Suspender o acesso público para reconstrução? O painel administrativo continuará disponível.":"Reabrir o Código Lírico ao público?"))return;
    setBusy(true);setMessage(enabled?"A activar manutenção…":"A reabrir o site…");
    try{
      const response=await fetch("/api/admin/site-settings",{method:"PUT",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({maintenance:enabled,message:maintenanceMessage})});
      const data=await response.json();if(!response.ok)throw new Error(data.error??"Não foi possível alterar o estado do site.");
      setMaintenanceEnabled(data.maintenance===true);setMessage(enabled?"Modo de manutenção activado.":"O site está novamente público.");
    }catch(error){setMessage(error instanceof Error?error.message:"Erro ao alterar o estado do site.");}
    finally{setBusy(false);}
  }
  async function removeAdministrator(item:AdminRecord){
    if(!window.confirm("Remover definitivamente o acesso administrativo de "+item.displayName+"? As sessões serão terminadas."))return;
    setBusy(true);
    try{
      const response=await fetch("/api/admin/administrators",{method:"DELETE",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id})});
      const data=await response.json();if(!response.ok)throw new Error(data.error??"Não foi possível remover o administrador.");
      await loadItems();setMessage("Administrador removido e sessões terminadas.");
    }catch(error){setMessage(error instanceof Error?error.message:"Erro ao remover administrador.");}
    finally{setBusy(false);}
  }
  async function logout(){
    setBusy(true);
    try{await fetch("/api/admin/session",{method:"DELETE",credentials:"same-origin"});}
    finally{setAdmin(null);setItems([]);setArtistMediaItems([]);setArtistApplications([]);setAdministrators([]);setAnalytics(null);setEditing(null);setCreatedAdminSecret(null);setActivationCredential(null);setBusy(false);setMessage("Sessão terminada.");}
  }

  async function sendFile(file:File,kind:"media"|"cover"){
    const max=200*1024*1024;
    if(file.size>max)throw new Error("O ficheiro excede o limite de 200 MB.");
    const allowed=kind==="cover"?["image/jpeg","image/png","image/webp"]:["audio/mpeg","audio/mp4","audio/wav","audio/x-wav","video/mp4","video/webm","application/pdf","application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.ms-powerpoint","application/vnd.openxmlformats-officedocument.presentationml.presentation","application/vnd.ms-excel","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","image/jpeg","image/png","image/webp"];
    if(!allowed.includes(file.type))throw new Error("Formato não permitido para este campo.");
    const blob=await upload(file.name,file,{access:"public",handleUploadUrl:"/api/admin/upload"});
    return blob.url;
  }

  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const form=e.currentTarget;
    setBusy(true);setMessage("A preparar a publicação…");
    const data=new FormData(form);
    try{
      let mediaUrl=String(data.get("mediaUrl")??"");
      let imageUrl=String(data.get("imageUrl")??"");
      if(coverFile){setMessage("A enviar a capa…");imageUrl=await sendFile(coverFile,"cover");}
      if(mediaFile){setMessage("A enviar o ficheiro…");mediaUrl=await sendFile(mediaFile,"media");}
      const payload={
        ...(editing?{id:editing.id}:{}),
        type:String(data.get("type")),title:String(data.get("title")),
        artist:String(data.get("artist")??""),genre:String(data.get("genre")??""),
        description:String(data.get("description")),link:String(data.get("link")??""),
        mediaUrl,imageUrl,featured,status:String(data.get("status")??"published"),
        scheduledAt:data.get("scheduledAt")?new Date(String(data.get("scheduledAt"))).toISOString():"",eventStartsAt:data.get("eventStartsAt")?new Date(String(data.get("eventStartsAt"))).toISOString():"",
        location:String(data.get("location")??""),organizer:String(data.get("organizer")??""),
        ticketPrice:String(data.get("ticketPrice")??""),ticketUrl:String(data.get("ticketUrl")??"")
      };
      const r=await fetch("/api/admin/content",{method:editing?"PUT":"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const j=await r.json();if(!r.ok)throw new Error(j.error??"Não foi possível guardar a publicação.");
      form.reset();setMediaFile(null);setCoverFile(null);setFeatured(false);setEditing(null);
      await loadItems();setMessage(editing?"Publicação actualizada.":"Publicação criada e disponível na plataforma.");
    }catch(e){setMessage(e instanceof Error?e.message:"Ocorreu um erro ao guardar.");}
    finally{setBusy(false);}
  }

  function startEditing(item:Publication){
    setEditing(item);setFeatured(item.featured);setMediaFile(null);setCoverFile(null);
    setMessage("A editar: "+item.title);
    window.scrollTo({top:0,behavior:"smooth"});
  }

  async function removePublication(id:string){
    if(!window.confirm("Queres mesmo apagar esta publicação?"))return;
    setBusy(true);
    try{
      const r=await fetch("/api/admin/content",{method:"DELETE",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});
      const j=await r.json();if(!r.ok)throw new Error(j.error??"Não foi possível apagar.");
      if(editing?.id===id)setEditing(null);
      await loadItems();setMessage("Publicação apagada.");
    }catch(e){setMessage(e instanceof Error?e.message:"Erro ao apagar.");}
    finally{setBusy(false);}
  }

  async function reviewArtistFile(id:string,status:"approved"|"rejected"){
    setBusy(true);setMessage(status==="approved"?"A aprovar ficheiro…":"A rejeitar ficheiro…");
    try{
      const r=await fetch("/api/admin/artist-media",{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status})});
      const j=await r.json();if(!r.ok)throw new Error(j.error??"Não foi possível rever o ficheiro.");
      await loadItems();setMessage(status==="approved"?"Ficheiro aprovado e disponível ao público.":"Ficheiro rejeitado.");
    }catch(e){setMessage(e instanceof Error?e.message:"Erro na revisão.");}
    finally{setBusy(false);}
  }

  async function reviewArtistApplication(id:string,status:"approved"|"rejected"|"suspended"|"pending"){
    const item=artistApplications.find(candidate=>candidate.id===id);
    const name=item?.stageName??"este artista";
    const prompts:Record<typeof status,string>={
      approved:"Aprovar ou reactivar o acesso de "+name+"?",
      rejected:"Rejeitar a candidatura de "+name+"? O candidato não poderá entrar no estúdio.",
      suspended:"Suspender o acesso de "+name+"? As sessões activas serão terminadas.",
      pending:"Reabrir a candidatura de "+name+" para nova revisão?"
    };
    if(status!=="approved"&&!window.confirm(prompts[status]))return;
    setBusy(true);
    setMessage(status==="approved"?"A aprovar/reactivar…":status==="rejected"?"A rejeitar candidatura…":status==="suspended"?"A suspender acesso…":"A reabrir candidatura…");
    try{
      const r=await fetch("/api/admin/artist-applications",{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status})});
      const j=await r.json();if(!r.ok)throw new Error(j.error??"Não foi possível actualizar o estado.");
      setActivationCredential(null);
      await loadItems();
      const labels:Record<typeof status,string>={approved:"Acesso aprovado/reactivado.",rejected:"Candidatura rejeitada.",suspended:"Conta suspensa e sessões terminadas.",pending:"Candidatura reaberta para revisão."};
      setMessage(labels[status]);
    }catch(e){setMessage(e instanceof Error?e.message:"Erro ao actualizar a conta.");}
    finally{setBusy(false);}
  }

  async function removeArtistApplication(item:ArtistApplication){
    const confirmed=window.confirm(
      "APAGAR DEFINITIVAMENTE "+item.stageName+"? Esta acção remove a conta, os ficheiros, as publicações na comunidade, comentários, reacções, seguidores e conversas associados. Não pode ser anulada."
    );
    if(!confirmed)return;
    setBusy(true);setMessage("A remover a conta e os dados associados…");
    try{
      const r=await fetch("/api/admin/artist-applications",{method:"DELETE",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id})});
      const j=await r.json();if(!r.ok)throw new Error(j.error??"Não foi possível remover a conta.");
      setActivationCredential(null);
      await loadItems();
      setMessage("Conta e dados associados removidos.");
    }catch(e){setMessage(e instanceof Error?e.message:"Erro ao remover a conta.");}
    finally{setBusy(false);}
  }

  async function issueArtistActivationCode(item:ArtistApplication){
    setBusy(true);setMessage("A emitir código privado de acesso…");setActivationCredential(null);
    try{
      const r=await fetch("/api/admin/artist-applications/activation-code",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id})});
      const j=await r.json();if(!r.ok)throw new Error(j.error??"Não foi possível emitir o código.");
      setActivationCredential({applicationId:item.id,stageName:j.stageName,phone:j.phone,code:j.activationCode});
      setMessage("Código emitido. Entrega-o directamente ao artista; só pode ser utilizado uma vez.");
    }catch(e){setMessage(e instanceof Error?e.message:"Erro ao emitir código de acesso.");}
    finally{setBusy(false);}
  }

  async function copyActivationCode(){
    if(!activationCredential)return;
    try{
      await navigator.clipboard.writeText(activationCredential.code);
      setMessage("Código de acesso copiado.");
    }catch{
      setMessage("Selecciona o código apresentado e copia-o manualmente.");
    }
  }

  async function removeArtistMedia(id:string){
    if(!window.confirm("Remover permanentemente este ficheiro enviado pelo artista?"))return;
    setBusy(true);
    try{
      const r=await fetch("/api/admin/artist-media",{method:"DELETE",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});
      const j=await r.json();if(!r.ok)throw new Error(j.error??"Não foi possível remover o ficheiro.");
      await loadItems();setMessage("Ficheiro removido.");
    }catch(e){setMessage(e instanceof Error?e.message:"Erro ao remover o ficheiro.");}
    finally{setBusy(false);}
  }

  async function createAdministrator(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setMessage("");setCreatedAdminSecret(null);
    try{
      const r=await fetch("/api/admin/administrators",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({displayName:newAdminName,email:newAdminEmail,role:newAdminRole,permissions:newAdminPermissions})});
      const j=await r.json();if(!r.ok)throw new Error(j.error??"Não foi possível criar o administrador.");
      setCreatedAdminSecret({email:j.administrator.email,password:j.temporaryPassword});
      setNewAdminName("");setNewAdminEmail("");
      await loadItems();setMessage("Administrador criado. Guarda a palavra-passe temporária apresentada abaixo.");
    }catch(e){setMessage(e instanceof Error?e.message:"Erro ao criar administrador.");}
    finally{setBusy(false);}
  }

  function prepareMiniAdmin(item:ArtistApplication){
    if(!item.email){setMessage("Este artista ainda não indicou um e-mail. Pede-lhe para completar o perfil antes de criar o acesso de mini-admin.");return;}
    if(administrators.some(adminItem=>adminItem.email.toLowerCase()===item.email.toLowerCase())){
      setMessage("Este e-mail já tem uma conta administrativa. Altera o acesso existente na secção da equipa.");
      document.getElementById("admin-team")?.scrollIntoView({behavior:"smooth"});
      return;
    }
    setNewAdminName(item.stageName||item.fullName);
    setNewAdminEmail(item.email);
    setNewAdminRole("community_moderator");
    setNewAdminPermissions(rolePresets.community_moderator);
    setMessage("Convite preparado para "+item.stageName+". Confirma a criação na secção da equipa. O mini-admin terá acesso limitado à vigilância da comunidade.");
    document.getElementById("admin-team")?.scrollIntoView({behavior:"smooth"});
  }

  async function updateAdministrator(item:AdminRecord,patch:{role?:string;permissions?:string[];active?:boolean}){
    setBusy(true);
    try{
      const r=await fetch("/api/admin/administrators",{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id,...patch})});
      const j=await r.json();if(!r.ok)throw new Error(j.error??"Não foi possível actualizar o administrador.");
      await loadItems();setMessage("Permissões do administrador actualizadas.");
    }catch(e){setMessage(e instanceof Error?e.message:"Erro ao actualizar administrador.");}
    finally{setBusy(false);}
  }

  return <main className="admin-publish-page">
    <Link className="admin-back-link" href="/">← Voltar ao Código Lírico</Link>
    <div className="admin-publish-heading"><span className="section-kicker">CENTRO DE CONTROLO / ADMINISTRAÇÃO</span><h1>Gestão do <em>Código Lírico.</em></h1><p>Controla a plataforma, publica conteúdos, acompanha artistas, gere a equipa e supervisiona a comunidade. As publicações dos artistas entram imediatamente; a equipa faz moderação contínua, sem aprovação prévia.</p></div>
    {!admin&&<form className="admin-publish-form admin-login-form" onSubmit={login}>
      <h2>Iniciar sessão administrativa</h2>
      <label>E-mail<input name="email" type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required/></label>
      <label>Palavra-passe<input name="password" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} maxLength={128} required/></label>
      <label>Código secreto de acesso (só administrador principal)<input name="accessCode" type="password" autoComplete="off" value={accessCode} onChange={e=>setAccessCode(e.target.value)} maxLength={256}/></label>
      <button className="button button-light admin-submit" type="submit" disabled={busy}>{busy?"A verificar…":"Entrar no painel ↗"}</button>
      <button className="admin-auth-toggle" type="button" onClick={()=>{setRecoveryEmail(email);setForgotMode(true);}}>Esqueci a palavra-passe do administrador</button>
      <p className="admin-security-note">Acesso reservado à administração. A palavra-passe e o código privado nunca são apresentados no site.</p>
    </form>}
    {!admin&&forgotMode&&<form className="admin-publish-form admin-login-form" onSubmit={recoverAdminPassword}>
      <h2>Recuperar acesso administrativo</h2>
      <p className="admin-security-note">A recuperação principal usa um código privado guardado fora do site. Não é enviado por e-mail nem fica visível aos visitantes.</p>
      <label>E-mail do administrador principal<input type="email" autoComplete="username" value={recoveryEmail} onChange={e=>setRecoveryEmail(e.target.value)} maxLength={254} required/></label>
      <label>Código privado de acesso (o mesmo do login)<input type="password" autoComplete="off" value={recoveryCode} onChange={e=>setRecoveryCode(e.target.value)} minLength={32} maxLength={256} required/></label>
      <label>Nova palavra-passe<input type="password" autoComplete="new-password" value={recoveryPassword} onChange={e=>setRecoveryPassword(e.target.value)} minLength={12} maxLength={128} required/></label>
      <label>Confirmar nova palavra-passe<input type="password" autoComplete="new-password" value={recoveryPasswordConfirm} onChange={e=>setRecoveryPasswordConfirm(e.target.value)} minLength={12} maxLength={128} required/></label>
      <button className="button button-light admin-submit" type="submit" disabled={busy}>{busy?"A recuperar…":"Guardar nova palavra-passe"}</button>
      <button className="admin-auth-toggle" type="button" onClick={()=>setForgotMode(false)}>Voltar à entrada administrativa</button>
    </form>}
    {admin&&<>
      <div className="admin-session-bar"><div><strong>{admin.displayName}</strong><span>{admin.email} · {admin.role}{admin.id==="root"?" · PROPRIETÁRIO PRINCIPAL":""}</span></div><Link className="admin-edit" href="/admin/identidade">Verificar identidade ↗</Link>{(admin.permissions.includes("*")||admin.permissions.includes("community.moderate")||admin.permissions.includes("content.manage"))&&<Link className="admin-edit" href="/admin/comunidade">Vigilância da comunidade ↗</Link>}<button className="button button-light" type="button" onClick={logout} disabled={busy}>Terminar sessão</button></div><nav aria-label="Navegação administrativa" style={{display:"flex",flexWrap:"wrap",gap:".65rem",margin:"1rem 0 1.5rem"}}>{(admin.permissions.includes("*")||admin.permissions.includes("content.publish")||admin.permissions.includes("content.manage"))&&<a className="admin-edit" href="#admin-publish">Publicar conteúdo</a>}{(admin.permissions.includes("*")||admin.permissions.includes("content.view")||admin.permissions.includes("content.manage"))&&<a className="admin-edit" href="#admin-content">Publicações</a>}{(admin.permissions.includes("*")||admin.permissions.includes("artists.view")||admin.permissions.includes("artists.review")||admin.permissions.includes("artists.manage"))&&<a className="admin-edit" href="#admin-artists">Artistas</a>}{(admin.permissions.includes("*")||admin.permissions.includes("administrators.manage"))&&<a className="admin-edit" href="#admin-team">Equipa e permissões</a>}{admin.id==="root"&&<a className="admin-edit" href="#admin-security">Segurança da conta</a>}{(admin.permissions.includes("*")||admin.permissions.includes("site.manage")||admin.permissions.includes("administrators.manage"))&&<a className="admin-edit" href="#admin-site">Estado do site</a>}{(admin.permissions.includes("*")||admin.permissions.includes("community.moderate")||admin.permissions.includes("content.manage"))&&<Link className="admin-edit" href="/admin/comunidade">Denúncias e moderação</Link>}</nav>
      {admin.id==="root"&&<section id="admin-security" className="admin-publication-list admin-security-panel">
        <div className="admin-list-heading"><h2>Segurança da administração principal</h2><span>CONTA PRINCIPAL</span></div>
        <p className="admin-security-note">Altera a palavra-passe a partir do painel. A nova credencial fica protegida por hash na base de dados. As sessões anteriores são terminadas automaticamente. Para alterar, confirma a palavra-passe actual e o código privado de acesso.</p>
        <form className="admin-publish-form" onSubmit={changeAdminPassword}>
          <label>Palavra-passe actual<input type="password" autoComplete="current-password" value={securityCurrentPassword} onChange={e=>setSecurityCurrentPassword(e.target.value)} minLength={8} maxLength={128} required/></label>
          <div className="admin-form-row">
            <label>Nova palavra-passe<input type="password" autoComplete="new-password" value={securityNewPassword} onChange={e=>setSecurityNewPassword(e.target.value)} minLength={12} maxLength={128} required/></label>
            <label>Confirmar nova palavra-passe<input type="password" autoComplete="new-password" value={securityNewPasswordConfirm} onChange={e=>setSecurityNewPasswordConfirm(e.target.value)} minLength={12} maxLength={128} required/></label>
          </div>
          <label>Código privado de acesso<input type="password" autoComplete="off" value={securityAccessCode} onChange={e=>setSecurityAccessCode(e.target.value)} maxLength={256} required/></label>
          <button className="button button-light admin-submit" type="submit" disabled={busy}>{busy?"A actualizar…":"Alterar palavra-passe e terminar sessões"}</button>
        </form>
      </section>}
      {(admin.permissions.includes("*")||admin.permissions.includes("site.manage")||admin.permissions.includes("administrators.manage"))&&<section id="admin-site" className="admin-publication-list admin-site-control"><div className="admin-list-heading"><h2>Controlo geral do site</h2><span>{maintenanceEnabled?"MANUTENÇÃO ACTIVA":"SITE PÚBLICO"}</span></div><p className="admin-security-note">Suspende temporariamente a área pública para reconstrução. O painel administrativo permanece acessível. O estado é guardado no PostgreSQL.</p><label>Mensagem apresentada aos visitantes<textarea rows={2} maxLength={500} value={maintenanceMessage} onChange={event=>setMaintenanceMessage(event.target.value)}/></label><div className="admin-form-actions"><button className={maintenanceEnabled?"admin-edit":"admin-delete"} type="button" disabled={busy} onClick={()=>updateSiteMaintenance(!maintenanceEnabled)}>{maintenanceEnabled?"Reabrir o site":"Suspender site para reconstrução"}</button></div></section>}
      {analytics&&(admin.permissions.includes("*")||admin.permissions.includes("analytics.view")||admin.permissions.includes("content.manage"))&&<section className="admin-engagement-overview"><div><span>ARTISTAS</span><strong>{analytics.artists}</strong></div><div><span>PUBLICAÇÕES</span><strong>{analytics.publications}</strong></div><div><span>GOSTOS</span><strong>{analytics.likes}</strong></div><div><span>COMENTÁRIOS</span><strong>{analytics.comments}</strong></div><div><span>VISUALIZAÇÕES ÚNICAS</span><strong>{analytics.views}</strong></div><div><span>SEGUIMENTOS</span><strong>{analytics.follows}</strong></div><div><span>POR APROVAR</span><strong>{analytics.pending}</strong></div></section>}
      {analytics&&(admin.permissions.includes("*")||admin.permissions.includes("analytics.view")||admin.permissions.includes("content.manage"))&&<section className="admin-publication-list admin-engagement-list">
        <div className="admin-list-heading"><h2>Desempenho das publicações dos artistas</h2><span>Últimas {analytics.topPosts.length}</span></div>
        {analytics.topPosts.length===0?<p className="admin-security-note">Ainda não há publicações de artistas para analisar.</p>:analytics.topPosts.map(post=><article className="admin-publication-item" key={post.id}>
          <div><span>{post.contentType.toUpperCase()} · {post.status.toUpperCase()}</span><h3>{post.title||"Publicação sem título"}</h3><p>Por {post.author} · {new Date(post.createdAt).toLocaleDateString("pt-AO")}</p></div>
          <div className="admin-engagement-metrics"><span>♡ {post.likes}</span><span>◌ {post.comments}</span><span>◉ {post.views}</span></div>
        </article>)}
      </section>}
      {(admin.permissions.includes("*")||admin.permissions.includes("content.publish")||admin.permissions.includes("content.manage"))&&<form id="admin-publish" key={editing?.id??"new-publication"} className="admin-publish-form" onSubmit={submit}>
        <h2>{editing?"Editar publicação":"Nova publicação"}</h2>
        <div className="admin-form-row">
          <label>Tipo de publicação<select name="type" defaultValue={editing?.type??"announcement"} required>{types.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
          <label>Título<input name="title" maxLength={160} placeholder="Título da publicação (opcional em texto simples)" defaultValue={editing?.title??""}/></label>
        </div>
        <div className="admin-form-row">
          <label>Autor / artista<input name="artist" maxLength={120} placeholder="Nome do autor ou artista" defaultValue={editing?.author??""}/></label>
          <label>Categoria / género<input name="genre" maxLength={80} placeholder="Ex.: Hip-hop, Cultura, Notícias" defaultValue={editing?.category??""}/></label>
        </div>
        <label>Descrição / conteúdo<textarea name="description" maxLength={12000} rows={7} placeholder="Escreve aqui o conteúdo da publicação…" defaultValue={editing?.description??""} required/></label>
        <div className="admin-form-row">
          <label>Ficheiro principal (áudio, vídeo, imagem ou documento)<div className="admin-file-field"><input type="file" accept="audio/*,video/mp4,video/webm,application/pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/jpeg,image/png,image/webp" onChange={e=>setMediaFile(e.target.files?.[0]??null)}/><span className="admin-file-note">{mediaFile?mediaFile.name:editing?.mediaUrl?"Ficheiro actual mantido se não escolheres outro.":"Escolhe um ficheiro do telemóvel: áudio, vídeo, imagem, PDF ou documento."} · Máximo 200 MB</span></div></label>
          <label>Capa / imagem<div className="admin-file-field"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setCoverFile(e.target.files?.[0]??null)}/><span className="admin-file-note">{coverFile?coverFile.name:editing?.imageUrl?"Capa actual mantida se não escolheres outra.":"Selecciona uma imagem JPG, PNG ou WebP."}</span></div></label>
        </div>
        <div className="admin-form-row">
          <label>Link externo (opcional)<input name="link" type="url" placeholder="https://…" defaultValue={editing?.externalUrl??""}/></label>
          <label>Link de áudio/vídeo já alojado (opcional)<input name="mediaUrl" type="url" placeholder="https://…" defaultValue={editing?.mediaUrl??""}/></label>
        </div>
        <div className="admin-form-row">
          <label>Data e hora do evento<input name="eventStartsAt" type="datetime-local" defaultValue={editing?.eventStartsAt?new Date(editing.eventStartsAt).toISOString().slice(0,16):""}/></label>
          <label>Local / recinto<input name="location" maxLength={180} placeholder="Cidade ou espaço" defaultValue={editing?.location??""}/></label>
        </div>
        <div className="admin-form-row">
          <label>Organização responsável<input name="organizer" maxLength={160} defaultValue={editing?.organizer??""} placeholder="Organizador / parceiro"/></label>
          <label>Preço do bilhete<input name="ticketPrice" maxLength={60} defaultValue={editing?.ticketPrice??""} placeholder="Ex.: 2.500 Kz ou Gratuito"/></label>
        </div>
        <label>Ligação para bilhetes / vendas (HTTPS)<input name="ticketUrl" type="url" placeholder="https://…" defaultValue={editing?.ticketUrl??""}/></label>
        <div className="admin-form-row">
          <label>Agendar publicação<input name="scheduledAt" type="datetime-local" defaultValue={editing?.scheduledAt?new Date(editing.scheduledAt).toISOString().slice(0,16):""}/></label>
          <label>Estado<select name="status" defaultValue={editing?.status??"published"}><option value="published">Publicar agora</option><option value="scheduled">Agendar publicação</option><option value="draft">Rascunho</option><option value="archived">Arquivado</option></select></label>
        </div>
        <label className="admin-featured-option"><input type="checkbox" checked={featured} onChange={e=>setFeatured(e.target.checked)}/> Destacar esta publicação na plataforma</label>
        <div className="admin-form-actions"><button className="button button-light admin-submit" type="submit" disabled={busy}>{busy?"A processar…":editing?"Guardar alterações ↗":"Publicar conteúdo ↗"}</button>{editing&&<button className="admin-cancel" type="button" onClick={()=>{setEditing(null);setFeatured(false);setMediaFile(null);setCoverFile(null);setMessage("Edição cancelada.")}}>Cancelar edição</button>}</div>
        <p className="admin-security-note">Os ficheiros são enviados para armazenamento na nuvem. Os links de download ficam disponíveis aos visitantes conforme o estado publicado.</p>
      </form>}

      {(admin.permissions.includes("*")||admin.permissions.includes("content.view")||admin.permissions.includes("content.manage"))&&<section id="admin-content" className="admin-publication-list">
        <div className="admin-list-heading"><h2>Publicações recentes</h2><span>{items.length} registos</span></div>
        {items.length===0?<p className="admin-security-note">Ainda não existem publicações nesta área.</p>:items.map(item=><article className="admin-publication-item" key={item.id}>
          <div><span>{item.type.toUpperCase()} · {item.status.toUpperCase()}</span><h3>{item.title}</h3><p>{item.author} · {item.category}</p>{item.status==="scheduled"&&item.scheduledAt&&<p>Agendado para {new Date(item.scheduledAt).toLocaleString("pt-AO")}</p>}{item.ticketPrice&&<p>Bilhete: {item.ticketPrice}</p>}
            {(item.mediaUrl||item.imageUrl)&&<div className="admin-file-download-actions">
              {item.mediaUrl&&<a className="button button-light" href={getPublicDownloadUrl(item.mediaUrl)} download>Descarregar ficheiro ↓</a>}
              {item.imageUrl&&<a className="download-link" href={getPublicDownloadUrl(item.imageUrl)} download>Descarregar capa ↓</a>}
            </div>}
          </div>
          <div className="admin-item-actions">{(admin.permissions.includes("*")||admin.permissions.includes("content.manage"))&&<><button className="admin-edit" type="button" onClick={()=>startEditing(item)} disabled={busy}>Editar</button><button className="admin-delete" type="button" onClick={()=>removePublication(item.id)} disabled={busy}>Apagar</button></>}</div>
        </article>)}
      </section>}

      {(admin.permissions.includes("*")||admin.permissions.includes("artists.view")||admin.permissions.includes("artists.review")||admin.permissions.includes("artists.manage")||admin.permissions.includes("content.manage"))&&<section className="admin-publication-list">
        <div className="admin-list-heading"><h2>Ficheiros enviados pelos artistas</h2><span>{artistMediaItems.length} registos</span></div>
        {artistMediaItems.length===0?<p className="admin-security-note">Ainda não há ficheiros submetidos por artistas.</p>:artistMediaItems.map(item=><article className="admin-publication-item" key={item.id}>
          <div><span>{item.kind.toUpperCase()} · {statusLabels[item.status]??item.status}</span><h3>{item.title}</h3><p>{item.artist} · {item.genre} · {(item.sizeBytes/1048576).toFixed(1)} MB</p><div className="admin-file-download-actions">
            <a className="button button-light" href={getPublicDownloadUrl(item.mediaUrl)} download>Descarregar original ↓</a>
            <a className="download-link" href={item.mediaUrl} target="_blank" rel="noreferrer">Pré-visualizar ↗</a>
          </div></div>
          <div className="admin-item-actions">{(admin.permissions.includes("*")||admin.permissions.includes("artists.review")||admin.permissions.includes("artists.manage")||admin.permissions.includes("content.manage"))&&<>{item.status!=="approved"&&<button className="admin-edit" type="button" onClick={()=>reviewArtistFile(item.id,"approved")} disabled={busy}>Aprovar / restaurar</button>}{item.status==="approved"&&<button className="admin-delete" type="button" onClick={()=>reviewArtistFile(item.id,"rejected")} disabled={busy}>Retirar</button>}</>}{(admin.permissions.includes("*")||admin.permissions.includes("artists.manage")||admin.permissions.includes("content.manage"))&&<button className="admin-delete" type="button" onClick={()=>removeArtistMedia(item.id)} disabled={busy}>Apagar</button>}</div>
        </article>)}
      </section>}

      {(admin.permissions.includes("*")||admin.permissions.includes("artists.view")||admin.permissions.includes("artists.review")||admin.permissions.includes("artists.manage")||admin.permissions.includes("content.manage"))&&<section id="admin-artists" className="admin-publication-list">
        <div className="admin-list-heading"><h2>Contas e candidaturas de artistas</h2><span>{artistApplications.length} registos</span></div>
        {artistApplications.length===0?<p className="admin-security-note">Ainda não existem candidaturas. Os novos artistas podem candidatar-se em /artista/cadastro.</p>:artistApplications.map(item=><article className="admin-publication-item" key={item.id}>
          <div>
            <span>{applicationStatusLabels[item.status]??item.status} · {new Date(item.createdAt).toLocaleDateString("pt-AO")}</span>
            <h3>{item.stageName}</h3>
            <p><strong>Tipo de conta:</strong> {displayAccountTypes(item.accountType)} · {item.municipality}</p>
            <p>{item.fullName} · {item.genre}</p>
            <p>{item.email ? item.email+" · " : ""}{item.phone}</p>
            <p>{item.bio}</p>
            {item.link&&<a className="download-link" href={item.link} target="_blank" rel="noreferrer">Ver portefólio ↗</a>}
          </div>
          <div className="admin-item-actions">
            {item.status==="pending"&&(admin.permissions.includes("*")||admin.permissions.includes("artists.review")||admin.permissions.includes("artists.manage")||admin.permissions.includes("content.manage"))&&<>
              <button className="admin-edit" type="button" onClick={()=>reviewArtistApplication(item.id,"approved")} disabled={busy}>Aprovar</button>
              <button className="admin-delete" type="button" onClick={()=>reviewArtistApplication(item.id,"rejected")} disabled={busy}>Rejeitar</button>
            </>}
            {item.status==="approved"&&(admin.permissions.includes("*")||admin.permissions.includes("artists.review")||admin.permissions.includes("artists.manage")||admin.permissions.includes("content.manage"))&&<>
              <button className="admin-edit" type="button" onClick={()=>issueArtistActivationCode(item)} disabled={busy}>{item.hasAccount?"Gerar código de recuperação":"Gerar código de activação"}</button>
              <button className="admin-delete" type="button" onClick={()=>reviewArtistApplication(item.id,"suspended")} disabled={busy}>Suspender acesso</button>
              {(admin.permissions.includes("*")||admin.permissions.includes("administrators.manage"))&&item.email&&<button className="admin-edit" type="button" onClick={()=>prepareMiniAdmin(item)} disabled={busy}>Convidar como mini-admin</button>}
            </>}
            {item.status==="suspended"&&(admin.permissions.includes("*")||admin.permissions.includes("artists.review")||admin.permissions.includes("artists.manage")||admin.permissions.includes("content.manage"))&&
              <button className="admin-edit" type="button" onClick={()=>reviewArtistApplication(item.id,"approved")} disabled={busy}>Reactivar acesso</button>}
            {item.status==="rejected"&&(admin.permissions.includes("*")||admin.permissions.includes("artists.review")||admin.permissions.includes("artists.manage")||admin.permissions.includes("content.manage"))&&
              <button className="admin-edit" type="button" onClick={()=>reviewArtistApplication(item.id,"pending")} disabled={busy}>Reabrir candidatura</button>}
            {(admin.permissions.includes("*")||admin.permissions.includes("artists.manage"))&&
              <button className="admin-delete" type="button" onClick={()=>removeArtistApplication(item)} disabled={busy}>Apagar definitivamente</button>}
          </div>
          {activationCredential?.applicationId===item.id&&<div className="admin-created-secret"><strong>Código privado · {activationCredential.stageName}</strong><p>{activationCredential.phone}</p><code>{activationCredential.code}</code><button className="admin-edit" type="button" onClick={copyActivationCode}>Copiar código</button><p>Entrega este código ao artista. Ele deve abrir o estúdio, ir a “Activar / actualizar acesso” e criar uma nova palavra-passe. O código deixa de funcionar depois da utilização.</p></div>}
        </article>)}
        <p className="admin-security-note">Usa as acções de cada registo: aprovar/rejeitar candidaturas, suspender/reactivar contas e, com permissão de gestão, apagar definitivamente uma conta e os dados associados. A emissão de códigos permite activar contas antigas ou recuperar o acesso.</p>
      </section>}

      {(admin.permissions.includes("*")||admin.permissions.includes("administrators.manage"))&&<section id="admin-team" className="admin-publication-list">
        <div className="admin-list-heading"><h2>Administradores e permissões</h2><span>{administrators.length} contas</span></div>
        <p className="admin-security-note">Cria contas de equipa com permissões específicas. Podes convidar manualmente artistas de confiança para mini-admins da comunidade. Esta função só permite vigiar publicações, tratar denúncias, emitir avisos e retirar conteúdo. A palavra-passe temporária só aparece uma vez. Podes suspender ou remover novos administradores; a conta principal não pode ser alterada.</p>
        <form className="admin-publish-form" onSubmit={createAdministrator}>
          <h3>Novo administrador</h3>
          <div className="admin-form-row"><label>Nome<input value={newAdminName} onChange={e=>setNewAdminName(e.target.value)} maxLength={100} required/></label><label>E-mail<input type="email" value={newAdminEmail} onChange={e=>setNewAdminEmail(e.target.value)} maxLength={254} required/></label></div>
          <label>Função<select value={newAdminRole} onChange={e=>{setNewAdminRole(e.target.value);setNewAdminPermissions(rolePresets[e.target.value]??[])}}>{Object.entries(roleLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
          <div><strong>Permissões específicas</strong><div className="admin-permission-grid">{permissionOptions.map(([value,label])=><label className="admin-permission-option" key={value}><input type="checkbox" checked={newAdminPermissions.includes(value)} onChange={e=>setNewAdminPermissions(current=>e.target.checked?[...current,value]:current.filter(item=>item!==value))}/><span>{label}</span></label>)}</div></div>
          <button className="button button-light admin-submit" type="submit" disabled={busy||newAdminPermissions.length===0}>Criar conta administrativa ↗</button>
        </form>
        {createdAdminSecret&&<div className="admin-created-secret"><strong>Credenciais temporárias — guardar agora</strong><p>{createdAdminSecret.email}</p><code>{createdAdminSecret.password}</code><button className="admin-edit" type="button" onClick={()=>navigator.clipboard?.writeText(createdAdminSecret.password)}>Copiar palavra-passe</button></div>}
        {administrators.map(item=><article className="admin-publication-item" key={item.id}><div><span>{item.active?"ACTIVO":"SUSPENSO"} · {roleLabels[item.role]??item.role}</span><h3>{item.displayName}</h3><p>{item.email}</p><div className="admin-account-permissions">{item.permissions.map(permission=><span key={permission}>{permission==="*"?"ACESSO TOTAL":permission}</span>)}</div></div><div className="admin-item-actions">{item.id!==admin.id&&!item.permissions.includes("*")&&<><select aria-label={"Função de "+item.displayName} value={item.role} onChange={e=>updateAdministrator(item,{role:e.target.value,permissions:rolePresets[e.target.value]??[]})}>{Object.entries(roleLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select><button className={item.active?"admin-delete":"admin-edit"} type="button" disabled={busy} onClick={()=>updateAdministrator(item,{active:!item.active})}>{item.active?"Suspender acesso":"Reactivar acesso"}</button><button className="admin-delete" type="button" disabled={busy} onClick={()=>removeAdministrator(item)}>Remover ADM</button></>}</div></article>)}
      </section>}
    </>}
    {message&&<p className="admin-form-message" role="status">{message}</p>}
  </main>;
}
