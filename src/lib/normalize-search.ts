/**
 * Normalização partilhada da pesquisa de artistas e identificadores públicos.
 * Mantém letras Unicode, ignora acentos, maiúsculas, espaços e underscores.
 */
export function normalizeSearchText(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/\\p{M}/gu, "")
    .toLocaleLowerCase("pt-AO")
    .trim()
    .replace(/^@/u, "")
    .replace(/[\\s_]+/gu, "");
}
