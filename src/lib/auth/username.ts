import { randomBytes } from "node:crypto";

/**
 * Gera um identificador único, curto e legível.
 * A parte aleatória fica curta; o nome artístico continua a ser o centro do identificador.
 */
export function generateUsername(displayName: string): string {
  const base =
    displayName
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 20) || "membro";

  return `${base}_${randomBytes(2).toString("hex")}`;
}
