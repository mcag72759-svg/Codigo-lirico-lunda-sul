import "server-only";

import { randomUUID } from "node:crypto";
import { env } from "@/lib/env";

type InterwebPayload = {
  data?: {
    id?: string;
    valid?: boolean;
    expires_at?: string;
    status?: string;
  };
};

function apiKey(): string {
  const key = env.interwebApiKey();
  if (!key) throw new Error("SMS provider is not configured.");
  return key;
}

function headers(idempotencyKey?: string): HeadersInit {
  const key = apiKey();
  return {
    Authorization: "Bearer " + key,
    "Content-Type": "application/json",
    "Accept-Language": "pt",
    "X-API-Mode": env.interwebApiMode(),
    ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
  };
}

async function readPayload(response: Response): Promise<InterwebPayload> {
  const payload = await response.json().catch(() => ({})) as InterwebPayload;
  if (!response.ok) throw new Error("SMS provider request failed: " + response.status);
  return payload;
}

export async function sendInterwebOtp(
  number: string,
  purpose: "verify_contact" | "password_reset",
): Promise<{ id: string; expiresAt: Date }> {
  const text = purpose === "verify_contact"
    ? "Código Lírico: o teu código de verificação é {code}. Válido por {minutes} minutos. Não o partilhes."
    : "Código Lírico: o teu código para recuperar a conta é {code}. Válido por {minutes} minutos. Não o partilhes.";
  const response = await fetch("https://api.interweb.ao/v1/sms/otp", {
    method: "POST",
    headers: headers(randomUUID()),
    body: JSON.stringify({ number, text }),
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  const payload = await readPayload(response);
  const id = payload.data?.id;
  if (!id || !id.startsWith("otp_")) throw new Error("SMS provider returned an invalid challenge.");
  const expiresAt = payload.data?.expires_at ? new Date(payload.data.expires_at) : new Date(Date.now() + 10 * 60_000);
  if (Number.isNaN(expiresAt.getTime())) throw new Error("SMS provider returned an invalid expiry.");
  return { id, expiresAt };
}

export async function verifyInterwebOtp(id: string, code: string): Promise<boolean> {
  if (!/^otp_[a-zA-Z0-9_-]{12,100}$/.test(id) || !/^\d{4,8}$/.test(code.trim())) return false;
  const response = await fetch("https://api.interweb.ao/v1/sms/otp/" + encodeURIComponent(id) + "/verify", {
    method: "POST",
    headers: headers(randomUUID()),
    body: JSON.stringify({ code: code.trim() }),
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  if (!response.ok) return false;
  const payload = await response.json().catch(() => ({})) as InterwebPayload;
  return payload.data?.valid === true;
}

export async function sendInterwebSms(number: string, text: string): Promise<void> {
  if (text.length < 1 || text.length > 500) return;
  const response = await fetch("https://api.interweb.ao/v1/sms/messages", {
    method: "POST",
    headers: headers(randomUUID()),
    body: JSON.stringify({ number, text }),
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  await readPayload(response);
}
