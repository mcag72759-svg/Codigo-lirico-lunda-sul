import { describe, expect, it } from "vitest";
import { passwordChangeSchema, postSchema, profileSchema, registerSchema, reportSchema } from "@/lib/validation";
import { generateUsername } from "@/lib/auth/username";
describe("registo", () => {
  const base = { displayName: "Ana Lunda", contact: "923456789", password: "palavra-segura", accountType: "musico" };
  it("aceita dados válidos", () => {
    expect(registerSchema.safeParse(base).success).toBe(true);
  });
  it("aceita nome artístico e identificador público opcionais no registo", () => {
    const parsed = registerSchema.safeParse({ ...base, artisticName: "MC AG", username: "MC ÁG 7" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.artisticName).toBe("MC AG");
      expect(parsed.data.username).toBe("MC ÁG 7");
    }
  });
  it("gera identificadores curtos, sem acentos, números nem sufixos aleatórios", () => {
    const first = generateUsername("Músico de Lunda Sul 2026");
    const second = generateUsername("Músico de Lunda Sul 2026");
    expect(first).toBe("musico_de_lunda_sul");
    expect(second).toBe(first);
    expect(first).toMatch(/^[a-z_]{3,30}$/);
  });
  it("normaliza o identificador ao guardar o perfil", () => {
    const parsed = profileSchema.safeParse({
      username: "MC ÁG_2026",
      displayName: "MC AG",
      accountType: "musico",
      genres: "",
      openToWork: false,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.username).toBe("mc_ag");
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
