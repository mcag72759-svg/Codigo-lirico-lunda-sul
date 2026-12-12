import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { requestIdentityHash, requestIpHash } from "./request-ip";

describe("identificadores HMAC", () => {
  beforeEach(() => vi.stubEnv("IP_HASH_SECRET", "segredo-de-teste-com-mais-de-trinta-e-dois-bytes"));
  afterEach(() => vi.unstubAllEnvs());

  it("faz HMAC do primeiro IP encaminhado", () => {
    const request = new Request("https://example.test", { headers: { "x-forwarded-for": "192.0.2.10, 198.51.100.4" } });
    const expected = new Request("https://example.test", { headers: { "x-forwarded-for": "192.0.2.10" } });
    expect(requestIpHash(request)).toMatch(/^[a-f0-9]{64}$/);
    expect(requestIpHash(request)).toBe(requestIpHash(expected));
  });

  it("prefere o cabeçalho de IP da plataforma", () => {
    const request = new Request("https://example.test", { headers: { "x-real-ip": "203.0.113.7", "x-forwarded-for": "192.0.2.10" } });
    const expected = new Request("https://example.test", { headers: { "x-real-ip": "203.0.113.7" } });
    expect(requestIpHash(request)).toBe(requestIpHash(expected));
  });

  it("separa a identificação da conta da identificação do IP", () => {
    expect(requestIpHash(new Request("https://example.test"))).not.toBe(requestIdentityHash("membro@example.test"));
    expect(requestIdentityHash("Membro@example.test")).toBe(requestIdentityHash("membro@example.test"));
  });

  it("falha sem segredo forte, sem fallback para DATABASE_URL ou chave fixa", () => {
    vi.stubEnv("IP_HASH_SECRET", "");
    vi.stubEnv("DATABASE_URL", "postgres://local");
    expect(() => requestIpHash(new Request("https://example.test"))).toThrow("IP_HASH_SECRET");
  });
});
