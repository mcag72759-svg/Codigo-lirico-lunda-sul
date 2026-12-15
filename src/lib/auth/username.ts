import { randomBytes } from "node:crypto";

/**
 * Gera um identificador técnico único.
 * O sufixo forte mantém unicidade; a interface apresenta apenas o nome legível.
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
