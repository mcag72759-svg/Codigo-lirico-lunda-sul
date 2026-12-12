"use client";

import Image from "next/image";
import Link from "next/link";
import { upload } from "@vercel/blob/client";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type ArtistProfile = {
  applicationId: string;
  profileType: string;
  stageName: string;
  headline: string;
  municipality: string;
  genre: string;
  bio: string;
  link: string;
  photoUrl: string;
  coverPhotoUrl: string;
  socialLinks: Record<string, string>;
};

type Props = {
  artist: ArtistProfile;
  onSaved: (artist: Partial<ArtistProfile>) => void;
};

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export default function ArtistProfileEditor({ artist, onSaved }: Props) {
  const [stageName, setStageName] = useState(artist.stageName);
  const [headline, setHeadline] = useState(artist.headline ?? "");
  const [municipality, setMunicipality] = useState(artist.municipality);
  const [genre, setGenre] = useState(artist.genre);
  const [bio, setBio] = useState(artist.bio);
  const [link, setLink] = useState(artist.link);
  const [socialLinks, setSocialLinks] = useState<Record<string, string>>(artist.socialLinks ?? {});
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [coverPreview, setCoverPreview] = useState("");
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [removeCover, setRemoveCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    // Este formulário mantém um rascunho local e ressincroniza quando o perfil carregado muda.
    /* eslint-disable react-hooks/set-state-in-effect */
    setStageName(artist.stageName);
    setHeadline(artist.headline ?? "");
    setMunicipality(artist.municipality);
    setGenre(artist.genre);
    setBio(artist.bio);
    setLink(artist.link);
    setSocialLinks(artist.socialLinks ?? {});
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [artist]);

  // Os URLs de pré-visualização acompanham os ficheiros escolhidos e são revogados ao trocar/remover ficheiros.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!avatarFile) { setAvatarPreview(""); return; }
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  useEffect(() => {
    if (!coverFile) { setCoverPreview(""); return; }
    const url = URL.createObjectURL(coverFile);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);
  /* eslint-enable react-hooks/set-state-in-effect */

  function validateImage(file: File | null) {
    if (!file) return "";
    if (!IMAGE_TYPES.includes(file.type)) return "Usa uma imagem JPG, PNG ou WebP.";
    if (file.size > MAX_IMAGE_BYTES) return "Cada imagem deve ter no máximo 8 MB.";
    return "";
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");

    const avatarError = validateImage(avatarFile);
    const coverError = validateImage(coverFile);
    if (avatarError || coverError) {
      setNotice(avatarError || coverError);
      return;
    }
    if (!stageName.trim()) {
      setNotice("Indica o nome que deve aparecer no perfil.");
      return;
    }
    if (link.trim() && !/^https:\/\//i.test(link.trim())) {
      setNotice("A ligação do perfil deve começar por HTTPS.");
      return;
    }

    setSaving(true);
    setNotice("A guardar o teu perfil…");
    try {
      let photoUrl = removeAvatar ? "" : artist.photoUrl;
      let coverPhotoUrl = removeCover ? "" : artist.coverPhotoUrl;

      if (avatarFile) {
        const blob = await upload(avatarFile.name, avatarFile, {
          access: "public",
          handleUploadUrl: "/api/artist/upload",
          clientPayload: JSON.stringify({ purpose: "avatar" }),
        });
        photoUrl = blob.url;
      }
      if (coverFile) {
        const blob = await upload(coverFile.name, coverFile, {
          access: "public",
          handleUploadUrl: "/api/artist/upload",
          clientPayload: JSON.stringify({ purpose: "cover" }),
        });
        coverPhotoUrl = blob.url;
      }

      const response = await fetch("/api/artist/profile", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stageName: stageName.trim(),
          headline: headline.trim(),
          municipality: municipality.trim(),
          genre: genre.trim(),
          bio: bio.trim(),
          link: link.trim(),
          photoUrl,
          coverPhotoUrl,
          socialLinks,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível guardar o perfil.");

      onSaved(data.artist);
      setAvatarFile(null);
      setCoverFile(null);
      setRemoveAvatar(false);
      setRemoveCover(false);
      setNotice("Perfil actualizado. As alterações já estão guardadas.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Falha ao guardar o perfil.");
    } finally {
      setSaving(false);
    }
  }

  const currentAvatar = avatarPreview || (!removeAvatar ? artist.photoUrl : "");
  const currentCover = coverPreview || (!removeCover ? artist.coverPhotoUrl : "");

  return <section className="artist-profile-editor">
    <div className="artist-console-card">
      <div className="artist-console-section-heading">
        <div>
          <span className="artist-console-kicker">IDENTIDADE PÚBLICA</span>
          <h2>Personaliza o teu perfil</h2>
          <p>Esta informação é apresentada a quem visita a tua página de artista.</p>
        </div>
        <Link href={"/perfil/" + artist.applicationId}>Ver perfil ↗</Link>
      </div>

      <form onSubmit={save}>
        <div className="artist-profile-editor-cover">
          {currentCover ? <Image src={currentCover} alt="Pré-visualização da capa" fill unoptimized sizes="(max-width: 760px) 100vw, 900px"/> : <div className="artist-profile-editor-cover-empty"><strong>A tua capa</strong><span>Uma imagem horizontal para apresentar a tua identidade</span></div>}
          <label htmlFor="artist-cover-file">Alterar foto de capa</label>
          <input id="artist-cover-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{setCoverFile(e.target.files?.[0]??null);setRemoveCover(false);}}/>
        </div>

        <div className="artist-profile-editor-avatar">
          <div className="artist-profile-editor-avatar-preview">
            {currentAvatar ? <Image src={currentAvatar} alt="Fotografia de perfil" width={104} height={104} unoptimized/> : <span>{stageName.slice(0,2).toUpperCase()}</span>}
          </div>
          <div className="artist-profile-editor-avatar-copy">
            <strong>Fotografia de perfil</strong>
            <small>JPG, PNG ou WebP · máximo 8 MB</small>
            <label htmlFor="artist-avatar-file">Escolher nova fotografia</label>
            <input id="artist-avatar-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{setAvatarFile(e.target.files?.[0]??null);setRemoveAvatar(false);}}/>
            {artist.photoUrl && <button type="button" className="artist-profile-remove-image" onClick={()=>{setAvatarFile(null);setRemoveAvatar(true);}}>Remover fotografia actual</button>}
          </div>
        </div>
        {artist.coverPhotoUrl && <button type="button" className="artist-profile-remove-image artist-profile-remove-cover" onClick={()=>{setCoverFile(null);setRemoveCover(true);}}>Remover capa actual</button>}

        <div className="artist-profile-editor-grid">
          <label>Nome do perfil<input value={stageName} onChange={e=>setStageName(e.target.value)} maxLength={80} required/></label>
          <label>Município<input value={municipality} onChange={e=>setMunicipality(e.target.value)} maxLength={100} placeholder="Ex.: Saurimo"/></label>
          <label>{artist.profileType === "artist" ? "Estilo / género" : "Área de actividade"}<input value={genre} onChange={e=>setGenre(e.target.value)} maxLength={80} placeholder="Opcional"/></label>
          <label>Website ou portefólio<input type="url" value={link} onChange={e=>setLink(e.target.value)} maxLength={2048} placeholder="https://…"/></label>
        </div>
        <section className="artist-profile-social-editor">
          <span className="artist-profile-section-kicker">REDES SOCIAIS</span>
          <div className="artist-profile-editor-grid">
            <label>Instagram<input type="url" value={socialLinks.instagram ?? ""} onChange={e=>setSocialLinks(current=>({...current,instagram:e.target.value}))} placeholder="https://instagram.com/…"/></label>
            <label>Facebook<input type="url" value={socialLinks.facebook ?? ""} onChange={e=>setSocialLinks(current=>({...current,facebook:e.target.value}))} placeholder="https://facebook.com/…"/></label>
            <label>TikTok<input type="url" value={socialLinks.tiktok ?? ""} onChange={e=>setSocialLinks(current=>({...current,tiktok:e.target.value}))} placeholder="https://tiktok.com/@…"/></label>
            <label>YouTube<input type="url" value={socialLinks.youtube ?? ""} onChange={e=>setSocialLinks(current=>({...current,youtube:e.target.value}))} placeholder="https://youtube.com/@…"/></label>
            <label>X<input type="url" value={socialLinks.x ?? ""} onChange={e=>setSocialLinks(current=>({...current,x:e.target.value}))} placeholder="https://x.com/…"/></label>
          </div>
          <small>Adiciona apenas os perfis que queres mostrar publicamente.</small>
        </section>
        <label>Apresentação curta<input value={headline} onChange={e=>setHeadline(e.target.value)} maxLength={160} placeholder="Uma frase para o topo do teu perfil"/></label>
        <label className="artist-profile-bio-label">Biografia<textarea value={bio} onChange={e=>setBio(e.target.value)} maxLength={1200} rows={6} placeholder="Conta às pessoas quem és, o que crias e o que gostarias de partilhar…"/></label>
        <div className="artist-profile-editor-footer">
          <small>{bio.length}/1200 caracteres. As alterações ficam ligadas à tua conta e aparecem no perfil público.</small>
          <button className="artist-console-primary" type="submit" disabled={saving}>{saving ? "A guardar…" : "Guardar alterações ↗"}</button>
        </div>
      </form>
      {notice && <p className="artist-profile-editor-notice" role="status">{notice}</p>}
    </div>
  </section>;
}
