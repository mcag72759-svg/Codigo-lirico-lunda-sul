import "server-only";
import { cache } from "react";
import { can, getStaffMember } from "@/lib/auth/guards";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/session";

export type Viewer = {
  user: CurrentUser | null;
  isStaff: boolean;
  canModerate: boolean;
  canSite: boolean;
};

// Uma só consulta por pedido: utilizador, equipa e permissões mais usadas.
export const getViewer = cache(async (): Promise<Viewer> => {
  const user = await getCurrentUser();
  const member = user ? await getStaffMember(user.id) : null;
  return {
    user,
    isStaff: Boolean(member),
    canModerate: can(member, "moderar_conteudo"),
    canSite: can(member, "gerir_site"),
  };
});
