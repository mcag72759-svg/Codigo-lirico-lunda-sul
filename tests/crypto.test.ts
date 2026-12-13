import { describe, expect, it } from "vitest";
import { hashIp, hashPassword, hashToken, randomToken, verifyPassword, needsPasswordRehash } from "@/lib/security/crypto";
describe("palavras-passe", () => {
  it("verifica a palavra-passe correta e rejeita outra", async () => {
    const stored = await hashPassword("segredo-bem-guardado");
    expect(stored.startsWith("scrypt$131072$8$1$")).toBe(true);
    expect(needsPasswordRehash(stored)).toBe(false);
    expect(await verifyPassword("segredo-bem-guardado", stored)).toBe(true);
    expect(await verifyPassword("outra-palavra", stored)).toBe(false);
  });
  it("sinaliza hashes antigos para actualização no próximo login", () => {
    expect(needsPasswordRehash("scrypt$16384$8$1$c2FsdA$aGFzaA")).toBe(true);
  });

  it("gera sais diferentes para a mesma palavra-passe", async () => {
    const a = await hashPassword("mesma-palavra");
    const b = await hashPassword("mesma-palavra");
    expect(a).not.toBe(b);
  });
  it("recusa formatos desconhecidos sem lançar erro", async () => {
    expect(await verifyPassword("x", "formato-invalido")).toBe(false);
  });
});
describe("tokens e IP", () => {
  it("gera tokens aleatórios com tamanho suficiente", () => {
    expect(randomToken(32).length).toBeGreaterThanOrEqual(43);
    expect(randomToken()).not.toBe(randomToken());
  });
  it("o hash de token é estável e não devolve o token", () => {
    const token = randomToken();
    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(token)).not.toContain(token);
  });
  it("o hash de IP depende do segredo e não mostra o IP", () => {
    const previousSecret = process.env.IP_HASH_SECRET;
    process.env.IP_HASH_SECRET = randomToken(32);
    try {
      const hash = hashIp("192.0.2.10");
      expect(hash).not.toContain("192.0.2.10");
      expect(hashIp("192.0.2.10")).toBe(hash);
      expect(hashIp("192.0.2.11")).not.toBe(hash);
    } finally {
      if (previousSecret === undefined) delete process.env.IP_HASH_SECRET;
      else process.env.IP_HASH_SECRET = previousSecret;
    }
  });
});
