import { describe, expect, it } from "vitest";
import { normalizeEmail, normalizePhone, parseContact } from "@/lib/normalize";
describe("contactos", () => {
  it("normaliza telemóveis angolanos", () => {
    expect(normalizePhone("923 456 789")).toBe("+244923456789");
    expect(normalizePhone("+244 923 456 789")).toBe("+244923456789");
  });
  it("recusa números que não são de Angola", () => {
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("+351 912 345 678")).toBeNull();
  });
  it("normaliza e-mails em minúsculas", () => {
    expect(normalizeEmail("  Artista@Exemplo.COM ")).toBe("artista@exemplo.com");
    expect(normalizeEmail("nao-e-email")).toBeNull();
  });
  it("distingue telemóvel de e-mail", () => {
    expect(parseContact("923456789")).toEqual({ kind: "phone", value: "+244923456789" });
    expect(parseContact("a@b.co")).toEqual({ kind: "email", value: "a@b.co" });
    expect(parseContact("???")).toBeNull();
  });
});
