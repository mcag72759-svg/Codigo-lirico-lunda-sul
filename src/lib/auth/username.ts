/**
 * Produz um identificador público curto e legível.
 * Apenas letras sem acentos e underscores; nunca acrescenta números aleatórios.
 */
export function normalizeUsername(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 30)
    .replace(/_+$/g, "");
}

/** Cria um identificador simples a partir do nome quando não foi escolhido um. */
export function generateUsername(displayName: string): string {
  return normalizeUsername(displayName) || "criador";
}
