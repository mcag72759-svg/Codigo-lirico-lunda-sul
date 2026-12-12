import { describe, expect, it } from "vitest";
import {
  calcularCoracaoPrata, decideSinoPrata, rankBuscaPrata, rankCirculoPrata,
  rankDuetoPrata, scoreEmAltaPrata, rankLuzPrata, rankParaTiPrata,
  rankRadarPrata, rankVozPrata, scorePulsoPrata, triagemEscudoPrata,
} from "./social-engine";

const now = new Date("2026-12-12T12:00:00.000Z");

describe("12 algoritmos sociais", () => {
  it("Pulso Prata favorece conteúdo recente", () => {
    const recent = scorePulsoPrata({ createdAt: now, isFollowed: true, reactions: 2 });
    const old = scorePulsoPrata({ createdAt: new Date(now.getTime() - 72 * 3_600_000), isFollowed: false, reactions: 2 });
    expect(recent).toBeGreaterThan(old);
  });
  it("Para Ti exclui seguimentos, vistos e ignorados", () => {
    const base = { createdAt: now, isFollowed: false, reactions: 1 };
    const result = rankParaTiPrata([
      { ...base, id: "a", authorId: "a" },
      { ...base, id: "b", authorId: "b", isFollowed: true },
      { ...base, id: "c", authorId: "c", alreadySeen: true },
      { ...base, id: "d", authorId: "d", ignored: true },
    ]);
    expect(result.map((item) => item.id)).toEqual(["a"]);
  });
  it("Em Alta normaliza interacções pela audiência", () => {
    const small = scoreEmAltaPrata({ createdAt: now, reactions: 8, comments: 2, views: 30 }, now);
    const large = scoreEmAltaPrata({ createdAt: now, reactions: 40, comments: 10, views: 10000 }, now);
    expect(small).toBeGreaterThan(large);
  });
  it("Círculo favorece estilo e município em comum", () => {
    const result = rankCirculoPrata([
      { id: "a", stageName: "Artista A", genre: "Rap", municipality: "Saurimo" },
      { id: "b", stageName: "Artista B", genre: "Kizomba", municipality: "Dundo" },
    ], { genre: "Rap", municipality: "Saurimo" });
    expect(result[0].id).toBe("a");
  });
  it("Luz Prata respeita o limite de exposição", () => {
    const result = rankLuzPrata([
      { id: "novo", impressions: 1, engagedImpressions: 0, exposureLimit: 20 },
      { id: "esgotado", impressions: 20, engagedImpressions: 3, exposureLimit: 20 },
    ], 0.04, () => 0.5);
    expect(result.map((item) => item.id)).toContain("novo");
    expect(result.map((item) => item.id)).not.toContain("esgotado");
  });
  it("Voz favorece comentários com confiança positiva", () => {
    const result = rankVozPrata([
      { id: "bom", createdAt: now, positiveVotes: 9, totalVotes: 10 },
      { id: "fraco", createdAt: now, positiveVotes: 1, totalVotes: 10 },
    ], now);
    expect(result[0].id).toBe("bom");
  });
  it("Sino envia notificações importantes para resumo no silêncio", () => {
    const result = decideSinoPrata({
      notification: { id: "n", kind: "message", createdAt: now, readAt: null },
      now: new Date("2026-12-12T22:30:00+01:00"), pushesToday: 0,
    });
    expect(result.decision).toBe("digest");
  });
  it("Dueto favorece estilo e função compatíveis", () => {
    const result = rankDuetoPrata([
      { id: "a", title: "Beatmaker de Rap", genre: "Rap", compatibleRoles: ["rapper"] },
      { id: "b", title: "Evento de Kizomba", genre: "Kizomba", compatibleRoles: ["dj"] },
    ], { genres: ["Rap"], role: "rapper" });
    expect(result[0].id).toBe("a");
  });
  it("Coração de Prata reduz confiança perante denúncias confirmadas", () => {
    const good = calcularCoracaoPrata({ accountAgeDays: 180, profileCompleteness: 1, consistency: 1, positiveInteractionRate: 0.9, confirmedReports: 0, recentWarnings: 0 });
    const risky = calcularCoracaoPrata({ accountAgeDays: 180, profileCompleteness: 1, consistency: 1, positiveInteractionRate: 0.9, confirmedReports: 3, recentWarnings: 2 });
    expect(good.score).toBeGreaterThan(risky.score);
    expect(good.multiplier).toBeGreaterThan(risky.multiplier);
  });
  it("Escudo Prata encaminha dados de contacto para revisão humana", () => {
    const result = triagemEscudoPrata("Contacto", "Escreve para artista@example.test");
    expect(result.action).toBe("review");
    expect(result.flags).toContain("dados_pessoais");
  });
  it("Radar Prata identifica hashtags repetidas", () => {
    const result = rankRadarPrata([
      { id: "a", text: "#Rap #LundaSul", createdAt: now, views: 20 },
      { id: "b", text: "#Rap", createdAt: now, views: 10 },
    ], now);
    expect(result[0].tag).toContain("rap");
  });
  it("Busca Prata dá prioridade à correspondência exacta", () => {
    const result = rankBuscaPrata([
      { title: "Notícias da música", description: "Novidades", popularity: 100 },
      { title: "Código Lírico", description: "Plataforma cultural", popularity: 1 },
    ], "Código Lírico", now);
    expect(result[0].title).toBe("Código Lírico");
  });
});

