"use client";
import { useEffect, useState } from "react";
import { MoreHorizontal } from "lucide-react";
export type MenuAction = "save" | "share" | "copy" | "download" | "report" | "hide" | "edit" | "feature" | "visibility" | "delete" | "warn" | "suspend" | "remove";
type Props = { isSaved?: boolean; isOwner?: boolean; isAdmin?: boolean; hasAttachment?: boolean; featured?: boolean; visibility?: string; onAction: (action: MenuAction) => void };
export default function PostMenu({ isSaved = false, isOwner = false, isAdmin = false, hasAttachment = false, featured = false, visibility = "public", onAction }: Props) {
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  useEffect(() => { const resize = () => setMobile(window.matchMedia("(max-width: 760px)").matches); resize(); window.addEventListener("resize", resize); return () => window.removeEventListener("resize", resize); }, []);
  const items: { action: MenuAction; label: string; danger?: boolean; hidden?: boolean }[] = isOwner ? [
    { action: "edit", label: "Editar" }, { action: "feature", label: featured ? "Retirar do topo do perfil" : "Fixar no topo do perfil" },
    { action: "visibility", label: visibility === "followers" ? "Tornar público" : "Alterar para seguidores" },
    { action: "share", label: "Partilhar" }, { action: "copy", label: "Copiar ligação" }, { action: "delete", label: "Apagar publicação", danger: true },
  ] : [
    { action: "save", label: isSaved ? "Remover dos guardados" : "Guardar" }, { action: "share", label: "Partilhar" },
    { action: "copy", label: "Copiar ligação" }, { action: "download", label: "Descarregar anexo", hidden: !hasAttachment },
    { action: "report", label: "Denunciar" }, { action: "hide", label: "Ocultar" },
  ];
  const adminItems: { action: MenuAction; label: string; danger?: boolean }[] = [
    { action: "warn", label: "Avisar autor" }, { action: "suspend", label: "Suspender autor", danger: true }, { action: "remove", label: "Remover publicação", danger: true },
  ];
  return <div className="cl-post-menu">
    <button type="button" className="cl-post-menu-trigger" aria-label="Mais opções da publicação" aria-expanded={open} onClick={() => setOpen(value => !value)}><MoreHorizontal size={21} /></button>
    {open && <>
      <button className="cl-menu-dismiss" type="button" aria-label="Fechar menu" onClick={() => setOpen(false)} />
      <div className={mobile ? "cl-post-menu-panel is-mobile" : "cl-post-menu-panel"} role="menu">
        {items.filter(item => !item.hidden).map(item => <button key={item.action} type="button" role="menuitem" className={item.danger ? "is-danger" : ""} onClick={() => { setOpen(false); onAction(item.action); }}>{item.label}</button>)}
        {isAdmin && <div className="cl-admin-menu-section"><span>Administração</span>{adminItems.map(item => <button key={item.action} type="button" role="menuitem" className={item.danger ? "is-danger" : ""} onClick={() => { setOpen(false); onAction(item.action); }}>{item.label}</button>)}</div>}
        {mobile && <button type="button" className="cl-menu-cancel" onClick={() => setOpen(false)}>Cancelar</button>}
      </div>
    </>}
  </div>;
}
