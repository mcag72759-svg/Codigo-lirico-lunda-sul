import { createHmac } from "node:crypto";

function getSecret(): string {
  const secret = process.env.IP_HASH_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("IP_HASH_SECRET tem de estar configurada com pelo menos 32 bytes.");
  }
  return secret;
}

function hmac(value: string): string {
  return createHmac("sha256", getSecret()).update(value, "utf8").digest("hex");
}

/** Identificador HMAC para controlo de tentativas; não guarda o IP original. */
export function requestIpHash(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = request.headers.get("x-real-ip")?.trim() || forwarded || "unknown";
  return hmac("ip:" + ip);
}

/** Identificador HMAC de conta separado do domínio dos endereços IP. */
export function requestIdentityHash(identity: string): string {
  const normalized = identity.trim().toLocaleLowerCase("pt-AO");
  if (!normalized) throw new Error("Identificador de conta vazio.");
  return hmac("identity:" + normalized);
}
