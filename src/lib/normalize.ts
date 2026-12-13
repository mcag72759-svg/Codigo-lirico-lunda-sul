// Normalização de contactos. Telemóveis angolanos: 9 dígitos a começar por 9, guardados como +2449XXXXXXXX.

export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[\s().-]/g, "");
  let national = digits;
  if (digits.startsWith("+244")) national = digits.slice(4);
  else if (digits.startsWith("00244")) national = digits.slice(5);
  else if (digits.startsWith("244") && digits.length === 12) national = digits.slice(3);
  return /^9\d{8}$/.test(national) ? `+244${national}` : null;
}

export function formatPhone(e164: string): string {
  const national = e164.replace("+244", "");
  return `+244 ${national.slice(0, 3)} ${national.slice(3, 6)} ${national.slice(6)}`;
}

export function normalizeEmail(input: string): string | null {
  const value = input.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) ? value : null;
}

// Aceita "contacto" que pode ser e-mail ou telemóvel e devolve o tipo e o valor normalizado.
export function parseContact(input: string): { kind: "email" | "phone"; value: string } | null {
  const trimmed = input.trim();
  if (trimmed.includes("@")) {
    const email = normalizeEmail(trimmed);
    return email ? { kind: "email", value: email } : null;
  }
  const phone = normalizePhone(trimmed);
  return phone ? { kind: "phone", value: phone } : null;
}
