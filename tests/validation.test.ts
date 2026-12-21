import { describe, expect, it } from "vitest";
import { passwordChangeSchema, postSchema, registerSchema, reportSchema } from "@/lib/validation";
describe("registo", () => {
  const base = { displayName: "Ana Lunda", username: "analunda", contact: "923456789", password: "palavra-segura", confirmPassword: "palavra-segura", termsAccepted: "on", accountType: "musico" };
  it("aceita dados válidos", () => {
    expect(registerSchema.safeParse(base).success).toBe(true);
  });
  it("aceita @mcageigi e guarda o identificador sem @ e em minúsculas", () => {
    const parsed = registerSchema.safeParse({ ...base, username: "@MCAGEIGI" });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.username).toBe("mcageigi");
  });
  it("rejeita identificadores com espaços, acentos ou símbolos", () => {
    for (const username of ["nome com espaços", "músico", "mc.ag", "ab"]) {
      expect(registerSchema.safeParse({ ...base, username }).success).toBe(false);
    }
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
  it("exige capa JPG/PNG lógica para música e só permite capa em áudio", () => {
    const audio = postSchema.safeParse({
      kind: "musica",
      body: "Single de teste",
      mediaUrl: "https://example.test/faixa.mp3",
      mediaKind: "audio",
      coverUrl: "https://example.test/capa.webp",
    });
    expect(audio.success).toBe(true);
    const missingCover = postSchema.safeParse({
      kind: "musica",
      body: "Single sem capa",
      mediaUrl: "https://example.test/faixa.mp3",
      mediaKind: "audio",
    });
    expect(missingCover.success).toBe(false);
    const textWithCover = postSchema.safeParse({
      kind: "publicacao",
      body: "Texto normal",
      coverUrl: "https://example.test/capa.webp",
    });
    expect(textWithCover.success).toBe(false);
  });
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
