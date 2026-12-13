import { describe, expect, it } from "vitest";
import { passwordChangeSchema, postSchema, registerSchema, reportSchema } from "@/lib/validation";
import { generateUsername } from "@/lib/auth/username";
describe("registo", () => {
  const base = { displayName: "Ana Lunda", contact: "923456789", password: "palavra-segura", accountType: "musico" };
  it("aceita dados válidos", () => {
    expect(registerSchema.safeParse(base).success).toBe(true);
  });
  it("não exige nem aceita um nome de utilizador escolhido no formulário", () => {
    const parsed = registerSchema.safeParse({ ...base, username: "nome com espaços!" });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data).not.toHaveProperty("username");
  });
  it("gera identificadores internos válidos e distintos", () => {
    const first = generateUsername("Músico de Lunda Sul");
    const second = generateUsername("Músico de Lunda Sul");
    expect(first).toMatch(/^[a-z0-9_]{3,30}$/);
    expect(second).toMatch(/^[a-z0-9_]{3,30}$/);
    expect(second).not.toBe(first);
  });
  it("recusa palavras-passe curtas e tipos de conta desconhecidos", () => {
    expect(registerSchema.safeParse({ ...base, password: "curta" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, accountType: "outro" }).success).toBe(false);
  });
});
describe("palavra-passe nova", () => {
  it("exige que a nova seja diferente da atual", () => {
    expect(passwordChangeSchema.safeParse({ current: "mesma-coisa", next: "mesma-coisa" }).success).toBe(false);
    expect(passwordChangeSchema.safeParse({ current: "antiga-1", next: "nova-palavra" }).success).toBe(true);
  });
});
describe("publicações e denúncias", () => {
  it("aceita uma publicação de texto vazia de título", () => {
    const parsed = postSchema.safeParse({ kind: "poesia", body: "Verso curto", mediaUrl: "", linkUrl: "" });
    expect(parsed.success).toBe(true);
  });
  it("recusa tipos de publicação desconhecidos", () => {
    expect(postSchema.safeParse({ kind: "inventado", body: "x" }).success).toBe(false);
  });
  it("exige um motivo e um alvo válido nas denúncias", () => {
    const id = "123e4567-e89b-12d3-a456-426614174000";
    expect(reportSchema.safeParse({ targetType: "publicacao", targetId: id, reason: "spam" }).success).toBe(true);
    expect(reportSchema.safeParse({ targetType: "publicacao", targetId: "nao-e-uuid", reason: "spam" }).success).toBe(false);
  });
});
