import { describe, expect, it } from "vitest";
import {
  ALGORITHM_MANIFEST, evaluateAllAlgorithms, boostNovosTalentos, isRelogioExpired, penaltyEquilibrio,
  scoreAgenda, scoreAfinidade, scoreAlcance, scoreCiclo, scoreColmeia, scoreConversa, scoreContexto,
  scoreCoracaoDePrata, scoreDescoberta, scoreEco, scoreEscuta, scoreFarol, scoreMare, scoreMensageiro,
  scoreOportunidade, scorePonte, scorePulso, scoreQualidade, scoreRadar, scoreReacender, scoreReputacao,
  scoreSentinela, scoreTrilho, scoreVitrine, shouldGuardiaoHide,
} from "@/lib/algorithms/engine";

const now = new Date("2026-12-12T12:00:00.000Z");

describe("motor dos 30 algoritmos sociais", () => {
  it("documenta exactamente 30 algoritmos numerados", () => {
    expect(ALGORITHM_MANIFEST).toHaveLength(30);
    expect(ALGORITHM_MANIFEST.map((item) => item.id)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
  });
  it("executa os 30 algoritmos e devolve pontuações numéricas", () => {
    const scores = evaluateAllAlgorithms({ createdAt: now, now, reactionCount: 4, commentCount: 2, mutualFollows: 3,
      reports: 1, query: "lunda", matchedHashtag: true, viewerGenres: ["rap"], postGenres: ["rap"],
      profileCompleteness: 80, verified: true, followers: 10, sameLocation: true, viewerScope: "regional",
      eventAt: new Date("2026-12-13T12:00:00.000Z"), duplicateSimilarity: 0.4, openToWork: true,
      opportunitySkills: ["voz"], creatorSkills: ["voz"], unreadMessages: 2, notificationKind: "mensagem",
      accountAgeDays: 3, creatorInactiveDays: 4, actionsPerMinute: 3, failedAttemptsInWindow: 1 });
    expect(Object.keys(scores)).toHaveLength(30);
    expect(Object.values(scores).every(Number.isFinite)).toBe(true);
  });
  it("Coração de Prata, Eco, Pulso e Maré ordenam sinais e actualidade", () => {
    const fresh = { createdAt: now, now, reactionCount: 10, commentCount: 3, followsAuthor: true };
    const old = { ...fresh, createdAt: new Date("2026-12-01T12:00:00.000Z") };
    expect(scoreCoracaoDePrata(fresh)).toBeGreaterThan(scoreCoracaoDePrata(old));
    expect(scoreEco(fresh)).toBeGreaterThan(0);
    expect(scorePulso({ adoro: 2, apoio: 1 })).toBeGreaterThan(scorePulso({ triste: 3 }));
    expect(scoreMare(0)).toBeGreaterThan(scoreMare(48));
  });
  it("Trilho e Ponte aumentam com ligações mútuas", () => {
    expect(scoreTrilho(4)).toBeGreaterThan(scoreTrilho(1));
    expect(scorePonte(2, true)).toBeGreaterThan(scorePonte(1, false));
  });
  it("Guardião e Relógio aplicam limiares explícitos", () => {
    expect(shouldGuardiaoHide(2)).toBe(false);
    expect(shouldGuardiaoHide(3)).toBe(true);
    expect(isRelogioExpired(31, 30)).toBe(true);
    expect(isRelogioExpired(30, 30)).toBe(false);
  });
  it("Farol reconhece a procura por hashtag", () => {
    expect(scoreFarol({ createdAt: now, query: "#lunda", matchedHashtag: true }))
      .toBeGreaterThan(scoreFarol({ createdAt: now, query: "lunda" }));
  });
  it("Afinidade e Oportunidade comparam apenas preferências declaradas", () => {
    expect(scoreAfinidade({ createdAt: now, viewerGenres: ["rap", "trap"], postGenres: ["trap"] })).toBeGreaterThan(0);
    expect(scoreOportunidade({ createdAt: now, creatorSkills: ["voz", "mixagem"], opportunitySkills: ["mixagem"], openToWork: true })).toBeGreaterThan(0);
  });
  it("Vitrine, Radar, Escuta, Agenda e Contexto produzem pontuações limitadas", () => {
    expect(scoreVitrine(100, true)).toBeLessThanOrEqual(100);
    expect(scoreRadar(50, 2)).toBeGreaterThan(0);
    expect(scoreEscuta("audio", ["audio"])).toBeGreaterThan(0);
    expect(scoreAgenda(new Date("2026-12-13T12:00:00.000Z"), now.getTime())).toBeGreaterThan(0);
    expect(scoreContexto("musica", ["musica"])).toBe(16);
  });
  it("Colmeia, Sentinela e Reputação assinalam riscos sem apagar conteúdo", () => {
    expect(scoreColmeia(0.95)).toBeGreaterThan(scoreColmeia(0.1));
    expect(scoreSentinela(20, 100)).toBeGreaterThan(scoreSentinela(0, 2));
    expect(scoreReputacao(false, 3)).toBeLessThan(scoreReputacao(true, 0));
  });
  it("Equilíbrio e Novos Talentos reduzem concentração e ajudam contas recentes", () => {
    expect(penaltyEquilibrio(3)).toBeGreaterThan(penaltyEquilibrio(0));
    expect(boostNovosTalentos(5, 20)).toBeGreaterThan(boostNovosTalentos(90, 20));
  });
  it("Conversa, Mensageiro, Cofre, Reacender, Alcance e Ciclo respondem ao contexto", () => {
    expect(scoreConversa(3, now)).toBeGreaterThan(scoreConversa(0, new Date("2026-11-01T12:00:00.000Z")));
    expect(scoreMensageiro("mensagem", 1)).toBeGreaterThan(scoreMensageiro("reacao", 1));
    expect(scoreDescoberta({ createdAt: now, viewerAlreadySaw: false })).toBeGreaterThan(0);
    expect(scoreReacender(20, 30)).toBeGreaterThan(scoreReacender(120, 30));
    expect(scoreAlcance(true, "local")).toBeGreaterThan(scoreAlcance(false, "local"));
    expect(scoreCiclo({ createdAt: now, viewerAlreadySaw: false, explorationRatio: 0.8 })).toBeGreaterThan(0);
    expect(scoreQualidade({ createdAt: now, body: "Uma publicação com contexto", hasMedia: true })).toBeGreaterThan(0);
  });
});

import { AUTOMATION_MANIFEST, AI_ALGORITHM_MANIFEST, evaluateAutomationAlgorithms, evaluateAIAlgorithms } from "@/lib/algorithms/advanced";

describe("expansão de automação e pontuação inteligente", () => {
  it("regista exactamente 50 regras e 45 módulos inteligentes", () => {
    expect(AUTOMATION_MANIFEST).toHaveLength(50);
    expect(AUTOMATION_MANIFEST.map(x=>x.id)).toEqual(Array.from({length:50},(_,i)=>i+31));
    expect(AI_ALGORITHM_MANIFEST).toHaveLength(45);
    expect(AI_ALGORITHM_MANIFEST.map(x=>x.id)).toEqual(Array.from({length:45},(_,i)=>i+81));
  });
  it("avalia eventos e sinaliza revisão sem executar punições automáticas", () => {
    const result=evaluateAutomationAlgorithms({event:"post.created",metrics:{accountAgeDays:2,uploadBytes:90000000,duplicateSimilarity:0.96,kind:"musica"}});
    expect(result.some(x=>x.slug==="primeiro_lancamento")).toBe(true);
    expect(result.some(x=>x.slug==="duplicado_provavel" && x.requiresHumanReview)).toBe(true);
  });
  it("devolve 45 pontuações finitas no intervalo 0–100", () => {
    const result=evaluateAIAlgorithms({ageHours:3,reactions:12,comments:4,views:200,shares:2,followers:80,
      profileCompleteness:0.75,accountAgeDays:4,genreAffinity:0.8,formatAffinity:0.7,
      locationAffinity:0.6,followsAuthor:true,alreadySeen:false,saves:3,uniqueEngagers:9});
    expect(Object.keys(result)).toHaveLength(45);
    expect(Object.values(result).every(v=>Number.isFinite(v)&&v>=0&&v<=100)).toBe(true);
  });
});
