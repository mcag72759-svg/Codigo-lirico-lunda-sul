export type ProfileType = "member" | "artist" | "professional" | "organization";

export type SocialLinks = Partial<Record<"instagram" | "facebook" | "tiktok" | "youtube" | "x", string>>;

const ORGANIZATION_ROLES = new Set(["estudio", "produtora", "organizacao", "selo-musical"]);
const PROFESSIONAL_ROLES = new Set(["jornalista", "produtor-cultural", "organizador-eventos"]);

export function resolveProfileType(profileType: unknown, accountType: string | null | undefined): ProfileType {
  const roles = (accountType ?? "").split(",").map(value => value.trim()).filter(Boolean);
  if (roles.includes("membro")) return "member";
  if (roles.some(role => ORGANIZATION_ROLES.has(role))) return "organization";
  if (roles.some(role => PROFESSIONAL_ROLES.has(role))) return "professional";
  if (profileType === "member" || profileType === "artist" || profileType === "professional" || profileType === "organization") return profileType;
  return "artist";
}

export function profileTypeLabel(type: ProfileType): string {
  switch (type) {
    case "member": return "Membro da comunidade";
    case "artist": return "Artista / criador";
    case "professional": return "Profissional cultural";
    case "organization": return "Organização / estúdio";
  }
}

export const PROFILE_ROLE_LABELS: Record<string, string> = {
  musico: "Músico", cantor: "Cantor", rapper: "Rapper / MC", beatmaker: "Beatmaker",
  "produtor-musical": "Produtor musical", dj: "DJ", compositor: "Compositor", banda: "Banda / grupo",
  poeta: "Poeta", escritor: "Escritor", dancarino: "Dançarino", ator: "Actor / actriz",
  fotografo: "Fotógrafo", videomaker: "Videomaker", designer: "Designer", ilustrador: "Ilustrador",
  "criador-digital": "Criador digital", jornalista: "Jornalista", "produtor-cultural": "Produtor cultural",
  "organizador-eventos": "Organizador de eventos", estudio: "Estúdio", produtora: "Produtora",
  organizacao: "Organização", "selo-musical": "Selo musical", outro: "Outra área",
};
