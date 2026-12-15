/**
 * Esconde apenas o sufixo hexadecimal antigo de 16 caracteres gerado pela versão anterior.
 * O username real continua a ser usado nos URLs e nas verificações de unicidade.
 */
export function displayUsername(username: string): string {
  return username.replace(/_([a-f0-9]{16})$/i, "");
}
