import type { PostItem } from "@/lib/queries/posts";
import { AI100_MANIFEST, scoreAI100Algorithms, scoreAI100Aggregate } from "@/lib/algorithms/ai-100";

export type AlgorithmName =
  | "CoracaoDePrata" | "Eco" | "Trilho" | "Guardiao" | "Relogio" | "Farol" | "Pulso"
  | "Afinidade" | "Descoberta" | "Vitrine" | "Radar" | "Mare" | "Ponte" | "Escuta"
  | "Cena" | "Agenda" | "Oportunidade" | "Colmeia" | "Sentinela" | "Equilibrio"
  | "Contexto" | "Conversa" | "Mensageiro" | "Cofre" | "Reacender" | "Reputacao"
  | "Qualidade" | "NovosTalentos" | "Alcance" | "Ciclo";

export type AlgorithmPostInput = {
  createdAt: Date | number;
  now?: Date | number;
  reactions?: Partial<Record<"gostei" | "adoro" | "apoio" | "haha" | "uau" | "triste", number>>;
  reactionCount?: number;
  commentCount?: number;
  repostCount?: number;
  hasLink?: boolean;
  accountType?: string;
  eventHours?: number | null;
  hashtagCount?: number;
  tagPostCount?: number;
  tagAgeHours?: number;
  wordCount?: number;
  bodyLength?: number;
  hasTitle?: boolean;
  viewCount?: number;
  followsAuthor?: boolean;
  kind?: string;
  mediaKind?: string | null;
  hasMedia?: boolean;
  title?: string | null;
  body?: string;
  hashtags?: string[];
  query?: string;
  matchedHashtag?: boolean;
  matchedTitle?: boolean;
  matchedExact?: boolean;
  viewerGenres?: string[];
  postGenres?: string[];
  preferredKinds?: string[];
  profileCompleteness?: number;
  verified?: boolean;
  followers?: number;
  sameLocation?: boolean;
  viewerScope?: "local" | "regional" | "national" | "global";
  eventAt?: Date | number | null;
  mutualFollows?: number;
  duplicateSimilarity?: number;
  reports?: number;
  accountAgeDays?: number;
  creatorInactiveDays?: number;
  postsByAuthorInFeed?: number;
  viewerAlreadySaw?: boolean;
  viewerSavedKind?: boolean;
  openToWork?: boolean;
  opportunitySkills?: string[];
  creatorSkills?: string[];
  unreadMessages?: number;
  lastMessageAt?: Date | number | null;
  notificationKind?: string;
  notificationAgeHours?: number;
  failedAttemptsInWindow?: number;
  actionsPerMinute?: number;
  explorationRatio?: number;
};

const clamp = (value: number, min = 0, max = 100): number => Math.min(max, Math.max(min, Number.isFinite(value) ? value : 0));
const asDate = (value: Date | number): Date => value instanceof Date ? value : new Date(value);
const hoursOld = (input: AlgorithmPostInput): number => Math.max(0, (asDate(input.now ?? Date.now()).getTime() - asDate(input.createdAt).getTime()) / 3_600_000);
const dayOld = (input: AlgorithmPostInput): number => hoursOld(input) / 24;
const overlap = (a: string[] = [], b: string[] = []): number => {
  const left = new Set(a.map((x) => x.trim().toLocaleLowerCase()).filter(Boolean));
  if (!left.size) return 0;
  const right = new Set(b.map((x) => x.trim().toLocaleLowerCase()).filter(Boolean));
  return [...left].filter((x) => right.has(x)).length / left.size;
};

// 01 — Coração de Prata: relevância social, relacionamento e decaimento temporal.
export function scoreCoracaoDePrata(input: AlgorithmPostInput): number {
  const engagement = 1 + (input.reactionCount ?? sumReactions(input.reactions)) + 2 * (input.commentCount ?? 0);
  return (engagement * (input.followsAuthor ? 3 : 1)) / Math.pow(hoursOld(input) + 2, 1.3);
}

// 02 — Eco: força de tendência com janela temporal curta.
export function scoreEco(input: AlgorithmPostInput): number {
  const engagement = (input.reactionCount ?? sumReactions(input.reactions)) * 3 + (input.commentCount ?? 0) * 4 + (input.viewCount ?? 0);
  return engagement / Math.pow(hoursOld(input) + 2, 1.5);
}

// 03 — Trilho: pontuação de proximidade no grafo social.
export function scoreTrilho(mutualFollows: number): number { return Math.log2(Math.max(0, mutualFollows) + 1) * 12; }

// 04 — Guardião: limiar de revisão automática; nunca remove definitivamente conteúdo.
export function shouldGuardiaoHide(distinctOpenReports: number): boolean { return distinctOpenReports >= 3; }

// 05 — Relógio: expiração de dados temporários por idade em dias.
export function isRelogioExpired(ageDays: number, retentionDays: number): boolean {
  return Number.isFinite(ageDays) && Number.isFinite(retentionDays) && ageDays > retentionDays;
}

// 06 — Farol: pesquisa global, com prioridade para hashtag e correspondência exacta.
export function scoreFarol(input: AlgorithmPostInput): number {
  let score = 0;
  if (input.matchedExact) score += 60;
  if (input.matchedHashtag) score += 45;
  if (input.matchedTitle) score += 25;
  const query = (input.query ?? "").replace(/^#/, "").toLocaleLowerCase().trim();
  const text = `${input.title ?? ""} ${input.body ?? ""}`.toLocaleLowerCase();
  if (query && text.includes(query)) score += 15;
  return score;
}

// 07 — Pulso: reações têm pesos diferentes; interacção negativa não é premiada.
export function scorePulso(reactions: AlgorithmPostInput["reactions"] = {}): number {
  return (reactions?.gostei ?? 0) + (reactions?.adoro ?? 0) * 1.4 + (reactions?.apoio ?? 0) * 1.5
    + (reactions?.haha ?? 0) * 0.8 + (reactions?.uau ?? 0) * 1.1
    + (reactions?.triste ?? 0) * 0.25;
}

// 08 — Afinidade: aproxima conteúdos dos géneros que a pessoa escolheu seguir.
export function scoreAfinidade(input: AlgorithmPostInput): number { return overlap(input.viewerGenres, input.postGenres) * 40; }

// 09 — Descoberta: reduz repetição de conteúdo já visto e favorece novas publicações relevantes.
export function scoreDescoberta(input: AlgorithmPostInput): number { return (input.viewerAlreadySaw ? 0 : 1) * (8 + scoreEco(input) * 0.15); }

// 10 — Vitrine: qualidade de preenchimento do perfil, sem usar características sensíveis.
export function scoreVitrine(profileCompleteness = 0, verified = false): number {
  return clamp(profileCompleteness) * 0.35 + (verified ? 8 : 0);
}

// 11 — Radar: tendência de hashtag por volume com redução por idade.
export function scoreRadar(postCount: number, ageHours: number): number {
  return Math.log2(Math.max(0, postCount) + 1) * 10 / Math.pow(Math.max(0, ageHours) + 2, 0.7);
}

// 12 — Maré: decaimento temporal simples e monotónico.
export function scoreMare(ageHours: number, halfLifeHours = 36): number {
  return Math.pow(0.5, Math.max(0, ageHours) / Math.max(1, halfLifeHours)) * 100;
}

// 13 — Ponte: afinidade de comunidade por ligações em comum.
export function scorePonte(mutualFollows: number, sameLocation = false): number {
  return Math.min(50, Math.max(0, mutualFollows) * 5) + (sameLocation ? 6 : 0);
}

// 14 — Escuta: recomenda formatos áudio/vídeo quando a pessoa demonstra preferência por música.
export function scoreEscuta(mediaKind: string | null | undefined, preferredKinds: string[] = []): number {
  const normalized = (mediaKind ?? "").toLocaleLowerCase();
  const audioOrVideo = normalized === "audio" || normalized === "video";
  return (audioOrVideo ? 10 : 0) + (preferredKinds.includes(normalized) ? 12 : 0);
}

// 15 — Cena: relevância de proximidade escolhida pela pessoa, sem recolha de GPS.
export function scoreCena(sameLocation = false, viewerScope: AlgorithmPostInput["viewerScope"] = "global"): number {
  if (viewerScope === "global") return 0;
  return sameLocation ? (viewerScope === "local" ? 24 : viewerScope === "regional" ? 14 : 8) : 0;
}

// 16 — Agenda: eventos próximos sobem; eventos passados saem da recomendação.
export function scoreAgenda(eventAt: Date | number | null | undefined, now = Date.now()): number {
  if (!eventAt) return 0;
  const hours = (asDate(eventAt).getTime() - now) / 3_600_000;
  if (hours < 0) return -100;
  return 30 / (1 + hours / 24);
}

// 17 — Oportunidade: aproxima ofertas e parcerias das competências declaradas.
export function scoreOportunidade(input: AlgorithmPostInput): number {
  return overlap(input.creatorSkills, input.opportunitySkills) * 50 + (input.openToWork ? 10 : 0);
}

// 18 — Colmeia: sinaliza duplicação provável para revisão, sem apagar automaticamente.
export function scoreColmeia(duplicateSimilarity = 0): number { return clamp(duplicateSimilarity * 100); }

// 19 — Sentinela: risco operacional por rajadas de tentativas/ações.
export function scoreSentinela(failedAttemptsInWindow = 0, actionsPerMinute = 0): number {
  return clamp(Math.max(0, failedAttemptsInWindow - 3) * 8 + Math.max(0, actionsPerMinute - 30) * 1.5);
}

// 20 — Equilíbrio: limita sequências do mesmo autor no feed.
export function penaltyEquilibrio(postsByAuthorInFeed = 0): number { return Math.min(35, Math.max(0, postsByAuthorInFeed) * 8); }

// 21 — Contexto: dá prioridade aos formatos escolhidos pela pessoa.
export function scoreContexto(kind: string | undefined, preferredKinds: string[] = []): number {
  return kind && preferredKinds.includes(kind) ? 16 : 0;
}

// 22 — Conversa: conversas por ler e recentes ganham prioridade.
export function scoreConversa(unreadMessages = 0, lastMessageAt: Date | number | null = null, now = Date.now()): number {
  const ageHours = lastMessageAt ? Math.max(0, (now - asDate(lastMessageAt).getTime()) / 3_600_000) : 720;
  return Math.min(40, Math.max(0, unreadMessages) * 6) + 20 / (1 + ageHours / 12);
}

// 23 — Mensageiro: organiza notificações por importância e actualidade.
export function scoreMensageiro(kind: string | undefined, ageHours = 0): number {
  const priority: Record<string, number> = { mensagem: 30, resposta: 24, comentario: 20, oportunidade: 18, seguidor: 12, reacao: 8, aviso: 16, sistema: 5 };
  return (priority[kind ?? ""] ?? 0) / (1 + Math.max(0, ageHours) / 24);
}

// 24 — Cofre: reforça conteúdo do mesmo formato que a pessoa costuma guardar.
export function scoreCofre(input: AlgorithmPostInput): number { return input.viewerSavedKind ? 12 : 0; }

// 25 — Reacender: descobre criadores activos que receberam pouca exposição recentemente.
export function scoreReacender(creatorInactiveDays = 0, followers = 0): number {
  if (creatorInactiveDays > 90) return 0;
  return Math.min(18, Math.max(0, creatorInactiveDays) * 0.15 + (followers < 100 ? 8 : followers < 500 ? 4 : 0));
}

// 26 — Reputação: sinais transparentes de confiança; denúncias reduzem a pontuação.
export function scoreReputacao(verified = false, reports = 0): number { return (verified ? 8 : 0) - Math.min(30, Math.max(0, reports) * 5); }

// 27 — Qualidade: avalia completude básica, sem classificar opinião ou género artístico.
export function scoreQualidade(input: AlgorithmPostInput): number {
  const bodyLength = (input.body ?? "").trim().length;
  return (input.title?.trim() ? 4 : 0) + (input.hasMedia ? 8 : 0)
    + Math.min(12, bodyLength / 80) + ((input.kind === "musica" || input.kind === "video") ? 3 : 0);
}

// 28 — Novos Talentos: dá uma janela de exposição a contas recentes e menos seguidas.
export function boostNovosTalentos(accountAgeDays = 365, followers = 0): number {
  if (accountAgeDays > 60) return 0;
  return Math.max(0, 18 - accountAgeDays * 0.25) + (followers < 100 ? 6 : 0);
}

// 29 — Alcance: ajusta a distribuição ao âmbito regional/nacional/global escolhido.
export function scoreAlcance(sameLocation = false, viewerScope: AlgorithmPostInput["viewerScope"] = "global"): number {
  if (viewerScope === "global") return 4;
  return sameLocation ? 18 : viewerScope === "national" ? 8 : 2;
}

// 30 — Ciclo: equilibra descoberta e familiaridade, de acordo com preferência explícita.
export function scoreCiclo(input: AlgorithmPostInput): number {
  const exploration = clamp(input.explorationRatio ?? 0.35, 0, 1);
  return (input.viewerAlreadySaw ? 0 : 1) * (5 + exploration * 15)
    + (input.followsAuthor ? 1 - exploration : exploration) * 8;
}

function sumReactions(reactions: AlgorithmPostInput["reactions"]): number {
  return Object.values(reactions ?? {}).reduce<number>((sum, value) => sum + (value ?? 0), 0);
}

export function evaluateAllAlgorithms(input: AlgorithmPostInput): Record<string, number> {
  const now = asDate(input.now ?? Date.now()).getTime();
  const ageHours = hoursOld(input);
  const eventScore = scoreAgenda(input.eventAt, now);
  const reports = input.reports ?? 0;
  const openReportsScore = shouldGuardiaoHide(reports) ? 100 : 0;
  const maintenanceScore = isRelogioExpired(dayOld(input), 90) ? 100 : 0;
  return {
    CoracaoDePrata: scoreCoracaoDePrata(input), Eco: scoreEco(input), Trilho: scoreTrilho(input.mutualFollows ?? 0),
    Guardiao: openReportsScore, Relogio: maintenanceScore,
    Farol: scoreFarol(input), Pulso: scorePulso(input.reactions), Afinidade: scoreAfinidade(input),
    Descoberta: scoreDescoberta(input), Vitrine: scoreVitrine(input.profileCompleteness, input.verified),
    Radar: scoreRadar(input.viewCount ?? 0, ageHours), Mare: scoreMare(ageHours),
    Ponte: scorePonte(input.mutualFollows ?? 0, input.sameLocation),
    Escuta: scoreEscuta(input.mediaKind, input.preferredKinds), Cena: scoreCena(input.sameLocation, input.viewerScope),
    Agenda: eventScore, Oportunidade: scoreOportunidade(input), Colmeia: scoreColmeia(input.duplicateSimilarity),
    Sentinela: scoreSentinela(input.failedAttemptsInWindow, input.actionsPerMinute),
    Equilibrio: penaltyEquilibrio(input.postsByAuthorInFeed), Contexto: scoreContexto(input.kind, input.preferredKinds),
    Conversa: scoreConversa(input.unreadMessages, input.lastMessageAt, now),
    Mensageiro: scoreMensageiro(input.notificationKind, input.notificationAgeHours),
    Cofre: scoreCofre(input), Reacender: scoreReacender(input.creatorInactiveDays, input.followers),
    Reputacao: scoreReputacao(input.verified, reports), Qualidade: scoreQualidade(input),
    NovosTalentos: boostNovosTalentos(input.accountAgeDays, input.followers),
    Alcance: scoreAlcance(input.sameLocation, input.viewerScope), Ciclo: scoreCiclo(input),
    ...scoreAI100Algorithms(input),
  };
}

export function scoreFeedCandidate(input: AlgorithmPostInput): number {
  return scoreCoracaoDePrata(input)
    + scorePulso(input.reactions) * 0.4
    + scoreAfinidade(input)
    + scoreDescoberta(input)
    + scoreVitrine(input.profileCompleteness, input.verified)
    + scoreMare(hoursOld(input)) * 0.12
    + scoreEscuta(input.mediaKind, input.preferredKinds)
    + scoreCena(input.sameLocation, input.viewerScope)
    + scoreContexto(input.kind, input.preferredKinds)
    + scoreCofre(input)
    + scoreReacender(input.creatorInactiveDays, input.followers)
    + scoreReputacao(input.verified, input.reports)
    + scoreQualidade(input)
    + boostNovosTalentos(input.accountAgeDays, input.followers)
    + scoreAlcance(input.sameLocation, input.viewerScope)
    + scoreCiclo(input)
    - penaltyEquilibrio(input.postsByAuthorInFeed)
    + scoreAI100Aggregate(input);
}

export type FeedViewerContext = { genres?: string[]; location?: string | null; scope?: AlgorithmPostInput["viewerScope"]; preferredKinds?: string[] };

export function rankFeedCandidates<T extends PostItem>(items: T[], now = Date.now(), viewer: FeedViewerContext = {}): T[] {
  const remaining = [...items];
  const ranked: T[] = [];
  const authorCounts = new Map<string, number>();
  while (remaining.length > 0) {
    let bestIndex = 0;
    let bestScore = Number.NEGATIVE_INFINITY;
    for (let index = 0; index < remaining.length; index += 1) {
      const item = remaining[index];
      const score = scoreFeedCandidate({
        createdAt: item.createdAt, now, reactions: item.reactions, reactionCount: item.reactionCount,
        commentCount: item.commentCount, repostCount: item.repostCount, viewCount: item.viewCount ?? 0,
        kind: item.kind, mediaKind: item.mediaKind, hasMedia: Boolean(item.mediaUrl), hasLink: Boolean(item.linkUrl),
        title: item.title, hasTitle: Boolean(item.title?.trim()), body: item.body,
        bodyLength: item.body.trim().length,
        wordCount: (item.body.match(/[\p{L}\p{N}]+/gu) ?? []).length,
        hashtagCount: [...item.body.matchAll(/#([\p{L}\p{N}_]+)/gu)].length,
        tagPostCount: [...item.body.matchAll(/#([\p{L}\p{N}_]+)/gu)].length,
        tagAgeHours: Math.max(0, (now - item.createdAt.getTime()) / 3_600_000),
        accountType: item.author.accountType,
        eventHours: item.eventAt ? (item.eventAt.getTime() - now) / 3_600_000 : 1_000_000,
        postsByAuthorInFeed: authorCounts.get(item.author.id) ?? 0,
        viewerGenres: viewer.genres ?? [], postGenres: item.author.genres ?? [],
        sameLocation: Boolean(viewer.location && item.author.location && viewer.location.toLocaleLowerCase() === item.author.location.toLocaleLowerCase()),
        viewerScope: viewer.scope ?? "global", followers: item.author.followers ?? 0,
        accountAgeDays: item.author.accountAgeDays ?? 365, creatorInactiveDays: item.author.lastLoginAt
          ? Math.max(0, (now - new Date(item.author.lastLoginAt).getTime()) / 86_400_000) : 365,
        profileCompleteness: item.author.profileCompleteness ?? 0, verified: item.author.verified,
        reports: item.author.openReports ?? 0, followsAuthor: item.author.viewerFollows,
        viewerAlreadySaw: item.viewerAlreadySaw, preferredKinds: viewer.preferredKinds ?? [],
        viewerSavedKind: (viewer.preferredKinds ?? []).includes(item.mediaKind || item.kind), openToWork: item.author.openToWork,
      });
      if (score > bestScore) { bestScore = score; bestIndex = index; }
    }
    const [chosen] = remaining.splice(bestIndex, 1);
    ranked.push(chosen);
    authorCounts.set(chosen.author.id, (authorCounts.get(chosen.author.id) ?? 0) + 1);
  }
  return ranked;
}

export function rankSearchCandidates<T extends PostItem>(items: T[], query: string): T[] {
  const term = query.replace(/^#/, "").toLocaleLowerCase().trim();
  return [...items].sort((a, b) => {
    const rank = (post: T): number => {
      const title = (post.title ?? "").toLocaleLowerCase();
      const body = post.body.toLocaleLowerCase();
      const hashtags = [...body.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((match) => match[1]);
      return scoreFarol({
        createdAt: post.createdAt, now: Date.now(), title: post.title, body: post.body, query,
        matchedExact: title === term || body.trim() === term,
        matchedTitle: title.includes(term), matchedHashtag: hashtags.includes(term),
      }) + scorePulso(post.reactions) * 0.1 + scoreMare(hoursOld({ createdAt: post.createdAt })) * 0.05;
    };
    return rank(b) - rank(a);
  });
}

export const ALGORITHM_MANIFEST: ReadonlyArray<{ id: number; name: string; purpose: string; mode: "ranking" | "safety" | "maintenance" | "discovery"; slug?: string; weight?: number }> = [
  { id: 1, name: "CoracaoDePrata", purpose: "Classifica o feed por relevância social e actualidade.", mode: "ranking" },
  { id: 2, name: "Eco", purpose: "Calcula tendências recentes por interacções e visualizações.", mode: "ranking" },
  { id: 3, name: "Trilho", purpose: "Sugere pessoas com ligações sociais em comum.", mode: "discovery" },
  { id: 4, name: "Guardiao", purpose: "Oculta temporariamente publicações com denúncias independentes suficientes.", mode: "safety" },
  { id: 5, name: "Relogio", purpose: "Limpa sessões, tentativas e métricas expiradas.", mode: "maintenance" },
  { id: 6, name: "Farol", purpose: "Ordena pesquisa global, incluindo hashtags.", mode: "discovery" },
  { id: 7, name: "Pulso", purpose: "Pondera os sete tipos de reacção sem incentivar reacções negativas.", mode: "ranking" },
  { id: 8, name: "Afinidade", purpose: "Aproxima géneros e interesses declarados.", mode: "discovery" },
  { id: 9, name: "Descoberta", purpose: "Evita repetição e introduz publicações ainda não vistas.", mode: "discovery" },
  { id: 10, name: "Vitrine", purpose: "Avalia completude do perfil artístico.", mode: "discovery" },
  { id: 11, name: "Radar", purpose: "Detecta hashtags em crescimento.", mode: "discovery" },
  { id: 12, name: "Mare", purpose: "Controla a perda de relevância ao longo do tempo.", mode: "ranking" },
  { id: 13, name: "Ponte", purpose: "Combina ligações mútuas e proximidade comunitária.", mode: "discovery" },
  { id: 14, name: "Escuta", purpose: "Recomenda formatos de áudio e vídeo preferidos.", mode: "discovery" },
  { id: 15, name: "Cena", purpose: "Dá prioridade à comunidade local quando escolhida.", mode: "discovery" },
  { id: 16, name: "Agenda", purpose: "Ordena eventos futuros pela proximidade da data.", mode: "ranking" },
  { id: 17, name: "Oportunidade", purpose: "Combina ofertas com competências e disponibilidade declaradas.", mode: "discovery" },
  { id: 18, name: "Colmeia", purpose: "Identifica duplicações prováveis para revisão humana.", mode: "safety" },
  { id: 19, name: "Sentinela", purpose: "Assinala rajadas anormais de autenticação e acções.", mode: "safety" },
  { id: 20, name: "Equilibrio", purpose: "Evita que um único autor domine o feed.", mode: "ranking" },
  { id: 21, name: "Contexto", purpose: "Ajusta o feed aos formatos escolhidos pela pessoa.", mode: "ranking" },
  { id: 22, name: "Conversa", purpose: "Prioriza conversas com mensagens por ler e recentes.", mode: "ranking" },
  { id: 23, name: "Mensageiro", purpose: "Ordena notificações pela importância e actualidade.", mode: "ranking" },
  { id: 24, name: "Cofre", purpose: "Usa formatos guardados para personalizar sugestões.", mode: "discovery" },
  { id: 25, name: "Reacender", purpose: "Ajuda criadores com pouca exposição a regressar à descoberta.", mode: "discovery" },
  { id: 26, name: "Reputacao", purpose: "Pondera sinais transparentes de confiança e denúncias.", mode: "safety" },
  { id: 27, name: "Qualidade", purpose: "Avalia completude e contexto básico da publicação.", mode: "ranking" },
  { id: 28, name: "NovosTalentos", purpose: "Reserva exposição inicial a novos criadores.", mode: "discovery" },
  { id: 29, name: "Alcance", purpose: "Distribui conteúdo de acordo com o âmbito escolhido.", mode: "discovery" },
  { id: 30, name: "Ciclo", purpose: "Equilibra exploração e familiaridade no feed.", mode: "ranking" },
  ...AI100_MANIFEST.map((algorithm) => ({
    id: algorithm.id,
    name: algorithm.name,
    purpose: algorithm.purpose,
    mode: algorithm.mode,
    slug: algorithm.slug,
    weight: algorithm.weight,
  })),
];
