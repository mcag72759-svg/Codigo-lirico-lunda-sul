import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

const KEY_LENGTH = 32;
const SCRYPT_PARAMS = { N: 131072, r: 8, p: 1 } as const;

function deriveKey(password: string, salt: Buffer, params: { N: number; r: number; p: number }): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, { ...params, maxmem: 192 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

// Formato: scrypt$N$r$p$sal$hash — os parâmetros ficam guardados, por isso podem subir no futuro sem partir contas antigas.
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt, SCRYPT_PARAMS);
  return ["scrypt", SCRYPT_PARAMS.N, SCRYPT_PARAMS.r, SCRYPT_PARAMS.p, salt.toString("base64url"), key.toString("base64url")].join("$");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [N, r, p] = [Number(parts[1]), Number(parts[2]), Number(parts[3])];
  if (![N, r, p].every((value) => Number.isInteger(value))) return false;
  const expected = Buffer.from(parts[5], "base64url");
  if (expected.length !== KEY_LENGTH) return false;
  const actual = await deriveKey(password, Buffer.from(parts[4], "base64url"), { N, r, p });
  return timingSafeEqual(actual, expected);
}


export function needsPasswordRehash(stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return true;
  const values = [Number(parts[1]), Number(parts[2]), Number(parts[3])];
  return !values.every(Number.isInteger)
    || values[0] < SCRYPT_PARAMS.N
    || values[1] !== SCRYPT_PARAMS.r
    || values[2] !== SCRYPT_PARAMS.p;
}

// Gasta o mesmo tempo quando a conta não existe, para não revelar quem está registado.
let dummyHash: Promise<string> | undefined;
export async function equalizeLoginTiming(password: string): Promise<false> {
  dummyHash ??= hashPassword("tempo-constante-sem-conta");
  await verifyPassword(password, await dummyHash);
  return false;
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

// Os tokens de sessão nunca são guardados em claro: a base guarda só o SHA-256.
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// HMAC com segredo: um IP não se consegue reverter por força bruta como aconteceria com SHA-256 simples.
export function hashIp(ip: string | null | undefined): string {
  return createHmac("sha256", env.ipHashSecret()).update(`ip:${ip?.trim() || "desconhecido"}`).digest("hex");
}

export function hashIdentifier(identifier: string): string {
  return createHmac("sha256", env.ipHashSecret()).update(`id:${identifier}`).digest("hex");
}
