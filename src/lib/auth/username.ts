import { randomBytes } from "node:crypto";

/**
 * Gera o identificador técnico do perfil sem pedir ao utilizador que escolha um.
 * O sufixo aleatório evita colisões e mantém a unicidade exigida pela base de dados.
 */
export function generateUsername(displayName: string): string {
  const base =
    displayName
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 13) || "membro";

  return `${base}_${randomBytes(8).toString("hex")}`;
}
