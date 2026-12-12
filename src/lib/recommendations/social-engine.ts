import { extractHashtags } from "../hashtags";

export const SOCIAL_ALGORITHMS = [
  { id: "pulso-prata", name: "Pulso Prata" },
  { id: "para-ti", name: "Para Ti" },
  { id: "em-alta", name: "Em Alta" },
  { id: "circulo", name: "Círculo" },
  { id: "luz-prata", name: "Luz Prata" },
  { id: "voz", name: "Voz" },
  { id: "sino", name: "Sino" },
  { id: "dueto", name: "Dueto" },
  { id: "coracao-prata", name: "Coração de Prata" },
  { id: "escudo-prata", name: "Escudo Prata" },
  { id: "radar-prata", name: "Radar Prata" },
  { id: "busca-prata", name: "Busca Prata" },
] as const;

const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));
const ageHours = (date: Date, now = new Date()) => Math.max(0, (now.getTime() - date.getTime()) / 3_600_000);
const normalise = (value: string) => value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-AO").trim();

export type PulsoSignals = {
  createdAt: Date; isFollowed: boolean; topicAffinity?: number;
  reactions?: number; comments?: number; views?: number; negativeFeedback?: number; trustMultiplier?: number;
};

/** 1. Feed: recência, afinidade, relações, interacções e sinais negativos. */
export function scorePulsoPrata(input: PulsoSignals, now = new Date()): number {
  const decay = 20 * Math.pow(2 / (ageHours(input.createdAt, now) + 2), 1.8);
  const actions = Math.max(0, input.reactions ?? 0) + 2.5 * Math.max(0, input.comments ?? 0) + 0.015 * Math.max(0, input.views ?? 0);
  const relationship = input.isFollowed ? 5 : 0;
  const affinity = clamp(input.topicAffinity ?? 0, 0, 5) * 1.5;
  const trust = clamp(input.trustMultiplier ?? 1, 0.7, 1.2);
  const penalty = Math.min(18, Math.max(0, input.negativeFeedback ?? 0) * 4);
  return Math.max(0, (decay + Math.log1p(actions) * 2 + relationship + affinity - penalty) * trust);
}

export type DiscoveryPost = PulsoSignals & {
  id: string; authorId: string; isFollowed: boolean; alreadySeen?: boolean; ignored?: boolean;
};

/** 2. Descoberta: só contas e publicações fora dos seguimentos e ainda elegíveis. */
export function rankParaTiPrata<T extends DiscoveryPost>(items: T[], now = new Date()): T[] {
  return items.filter((item) => !item.isFollowed && !item.alreadySeen && !item.ignored)
    .sort((a, b) => scorePulsoPrata(b, now) - scorePulsoPrata(a, now));
}

/** 3. Tendências: taxa de acções normalizada por visualizações e decaimento. */
export function scoreEmAltaPrata(input: { createdAt: Date; reactions?: number; comments?: number; views?: number }, now = new Date()): number {
  const views = Math.max(0, input.views ?? 0);
  const actions = Math.max(0, input.reactions ?? 0) + 2 * Math.max(0, input.comments ?? 0);
  return (actions / Math.max(20, views)) * 100 * Math.exp(-ageHours(input.createdAt, now) / 18);
}

export type CircleCandidate = {
  id: string; stageName: string; genre?: string; municipality?: string; accountType?: string;
  commonFollows?: number; collaborations?: number; alreadyFollowing?: boolean; blocked?: boolean;
};

/** 4. Sugestões: interesses, município, relações em comum e colaborações. */
export function rankCirculoPrata<T extends CircleCandidate>(
  items: T[], viewer: { genre?: string; municipality?: string; accountType?: string },
): T[] {
  const genre = normalise(viewer.genre ?? "");
  const region = normalise(viewer.municipality ?? "");
  const role = normalise(viewer.accountType ?? "");
  return items.filter((item) => !item.alreadyFollowing && !item.blocked).map((item) => {
    const sameGenre = genre && normalise(item.genre ?? "").includes(genre) ? 3 : 0;
    const sameRegion = region && normalise(item.municipality ?? "") === region ? 2 : 0;
    const sameRole = role && normalise(item.accountType ?? "").includes(role) ? 1 : 0;
    const score = Math.min(20, (item.commonFollows ?? 0) * 2) + Math.min(12, (item.collaborations ?? 0) * 2) + sameGenre + sameRegion + sameRole;
    return { item, score };
  }).sort((a, b) => b.score - a.score || a.item.stageName.localeCompare(b.item.stageName, "pt-AO"))
    .map(({ item }) => item);
}

type ExposureCandidate = { id: string; impressions: number; engagedImpressions: number; exposureLimit: number };
function gammaSample(shape: number, random: () => number): number {
  if (shape < 1) {
    const u = Math.max(Number.EPSILON, random());
    return gammaSample(shape + 1, random) * Math.pow(u, 1 / shape);
  }
  const d = shape - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (let i = 0; i < 100; i++) {
    const u1 = Math.max(Number.EPSILON, random()), u2 = Math.max(Number.EPSILON, random());
    const x = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const v0 = 1 + c * x;
    if (v0 <= 0) continue;
    const v = v0 * v0 * v0, u = random();
    if (u < 1 - 0.0331 * x ** 4 || Math.log(Math.max(Number.EPSILON, u)) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
  return shape;
}
function betaSample(a: number, b: number, random: () => number): number {
  const x = gammaSample(Math.max(0.001, a), random), y = gammaSample(Math.max(0.001, b), random);
  return x / Math.max(Number.EPSILON, x + y);
}

/** 5. Exploração: Thompson sampling com taxa média observada, nunca prior de 50%. */
export function rankLuzPrata<T extends ExposureCandidate>(
  items: T[], platformMeanRate: number, random: () => number = Math.random, priorImpressions = 20,
): T[] {
  if (!(platformMeanRate > 0 && platformMeanRate < 1)) throw new Error("A taxa média tem de estar entre 0 e 1.");
  return items.filter((item) => item.impressions < item.exposureLimit).map((item) => {
    const impressions = Math.max(0, item.impressions);
    const successes = clamp(item.engagedImpressions, 0, impressions);
    const alpha = platformMeanRate * priorImpressions + successes;
    const beta = (1 - platformMeanRate) * priorImpressions + impressions - successes;
    return { item, sample: betaSample(alpha, beta, random) };
  }).sort((a, b) => b.sample - a.sample).map(({ item }) => item);
}

export type CommentSignal = {
  id: string; createdAt: Date; positiveVotes?: number; totalVotes?: number;
  authorFollowed?: boolean; artistReplied?: boolean; spam?: boolean; hate?: boolean; personalData?: boolean;
};
function wilsonLowerBound(positive: number, total: number): number {
  if (total <= 0) return 0;
  const n = Math.max(0, total), p = clamp(positive / n), z = 1.96, z2 = z * z;
  const denominator = 1 + z2 / n;
  const centre = p + z2 / (2 * n);
  const margin = z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n);
  return Math.max(0, (centre - margin) / denominator);
}

/** 6. Comentários: Wilson quando existirem votos; recência e contexto como desempate. */
export function rankVozPrata<T extends CommentSignal>(items: T[], now = new Date()): T[] {
  return items.filter((item) => !item.spam && !item.hate && !item.personalData).map((item) => ({
    item,
    score: wilsonLowerBound(item.positiveVotes ?? 0, item.totalVotes ?? 0) +
      Math.exp(-ageHours(item.createdAt, now) / 96) * 0.08 +
      (item.artistReplied ? 0.08 : 0) + (item.authorFollowed ? 0.04 : 0),
  })).sort((a, b) => b.score - a.score).map(({ item }) => item);
}

export type NotificationSignal = { id: string; kind: string; createdAt: Date; readAt: Date | null };
export type NotificationDecision = "now" | "digest" | "suppress";

/** 7. Notificações: respeita silêncio nocturno, preferências e limite diário. */
export function decideSinoPrata(input: {
  notification: NotificationSignal; now?: Date; pushesToday: number; enabled?: boolean;
}): { decision: NotificationDecision; score: number } {
  if (input.enabled === false || input.notification.readAt) return { decision: "suppress", score: 0 };
  const now = input.now ?? new Date();
  const hour = Number(new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit", hourCycle: "h23", timeZone: "Africa/Luanda",
  }).format(now));
  const importance: Record<string, number> = { reaction: 0.45, comment: 0.65, follow: 0.5, message: 1, opportunity: 0.9, warning: 1, content: 0.35 };
  const score = (importance[input.notification.kind] ?? 0.3) * Math.exp(-ageHours(input.notification.createdAt, now) / 36);
  if (hour >= 22 || hour < 7 || input.pushesToday >= 3) return { decision: "digest", score };
  return { decision: score >= 0.4 ? "now" : "digest", score };
}
export function rankSinoPrata<T extends NotificationSignal>(items: T[], now = new Date()): T[] {
  return [...items].sort((a, b) =>
    decideSinoPrata({ notification: b, now, pushesToday: 0 }).score -
    decideSinoPrata({ notification: a, now, pushesToday: 0 }).score);
}

export type DuetoCandidate = {
  id: string; title: string; genre?: string; location?: string; compatibleRoles?: string[]; alreadyDismissed?: boolean;
};

/** 8. Parcerias: compatibilidade de estilos, funções e região sem expor contactos. */
export function rankDuetoPrata<T extends DuetoCandidate>(
  items: T[], viewer: { genres: string[]; role: string; municipality?: string },
): T[] {
  const genres = new Set(viewer.genres.map(normalise)), role = normalise(viewer.role);
  const region = normalise(viewer.municipality ?? "");
  return items.filter((item) => !item.alreadyDismissed).map((item) => ({
    item,
    score: (genres.has(normalise(item.genre ?? "")) ? 4 : 0) +
      ((item.compatibleRoles ?? []).map(normalise).includes(role) ? 3 : 0) +
      (region && normalise(item.location ?? "") === region ? 2 : 0),
  })).sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, "pt-AO"))
    .map(({ item }) => item);
}

export type TrustSignals = {
  accountAgeDays: number; profileCompleteness: number; consistency: number;
  positiveInteractionRate: number; confirmedReports: number; recentWarnings: number;
};

/** 9. Confiança privada: sem nota pública; sanções confirmadas reduzem distribuição. */
export function calcularCoracaoPrata(input: TrustSignals): {
  score: number; multiplier: number; state: "em crescimento" | "bom" | "em revisão";
} {
  const age = clamp(input.accountAgeDays / 180) * 12;
  const profile = clamp(input.profileCompleteness) * 18;
  const consistency = clamp(input.consistency) * 18;
  const interactions = clamp(input.positiveInteractionRate) * 22;
  const penalties = Math.min(35, Math.max(0, input.confirmedReports) * 12 + Math.max(0, input.recentWarnings) * 7);
  const score = Math.round(clamp(age + profile + consistency + interactions + 30 - penalties, 0, 100));
  const review = input.confirmedReports >= 2 || input.recentWarnings >= 2;
  return { score, multiplier: 0.7 + score / 100 * 0.5, state: review ? "em revisão" : score < 65 ? "em crescimento" : "bom" };
}

export type ShieldResult = { action: "publish" | "review"; flags: Array<"dados_pessoais" | "possivel_burla" | "spam"> };

/** 10. Integridade: regras claras sinalizam para revisão; nunca suspendem contas sozinhas. */
export function triagemEscudoPrata(title: string, body: string, externalUrl = ""): ShieldResult {
  const text = (title + " " + body).trim(), flags: ShieldResult["flags"] = [];
  const personalContact = /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(text) ||
    /(?:\+?244[\s-]?)?9\d{2}[\s-]?\d{3}[\s-]?\d{3}/.test(text);
  if (personalContact) flags.push("dados_pessoais");
  const asksForSecret = /(palavra[- ]passe|senha|código de acesso).{0,40}(envia|partilha|manda|confirma)/i.test(text);
  const falsePromise = /(ganha|recebe).{0,40}(garantido|sem esforço)/i.test(text);
  if ((asksForSecret || falsePromise) && /^https:\/\//i.test(externalUrl)) flags.push("possivel_burla");
  const repeated = text.length > 80 && /(.)\1{14,}/u.test(text);
  const tooManyLinks = (text.match(/https?:\/\//gi) ?? []).length >= 5;
  if (repeated || tooManyLinks) flags.push("spam");
  return { action: flags.length ? "review" : "publish", flags };
}

export type HashtagCandidate = { id: string; text: string; createdAt: Date; views?: number; region?: string; genre?: string };

/** 11. Temas: hashtags recentes com normalização pela audiência. */
export function rankRadarPrata(posts: HashtagCandidate[], now = new Date()): Array<{ tag: string; score: number; region: string; genre: string }> {
  const totals = new Map<string, { score: number; region: string; genre: string }>();
  for (const post of posts) {
    const freshness = Math.exp(-ageHours(post.createdAt, now) / 36);
    const audience = Math.max(1, post.views ?? 0);
    for (const tag of extractHashtags(post.text)) {
      const key = normalise(tag), old = totals.get(key) ?? { score: 0, region: post.region ?? "", genre: post.genre ?? "" };
      old.score += (1 + Math.log1p(audience) * 0.15) * freshness;
      totals.set(key, old);
    }
  }
  return [...totals.entries()].map(([tag, value]) => ({ tag, ...value })).sort((a, b) => b.score - a.score);
}

export type SearchCandidate = { title: string; description?: string; artist?: string; createdAt?: Date | null; popularity?: number };

/** 12. Pesquisa global: relevância textual primeiro, recência e popularidade como reforço. */
export function rankBuscaPrata<T extends SearchCandidate>(items: T[], query: string, now = new Date()): T[] {
  const needle = normalise(query);
  if (needle.length < 2) return [];
  const tokens = needle.split(/\s+/).filter(Boolean);
  const getScore = (item: T) => {
    const title = normalise(item.title), description = normalise(item.description ?? ""), artist = normalise(item.artist ?? "");
    const combined = title + " " + description + " " + artist;
    const exact = title === needle ? 12 : title.includes(needle) ? 8 : 0;
    const prefix = title.startsWith(needle) ? 3 : 0;
    const tokenHits = tokens.filter((token) => combined.includes(token)).length;
    const popularity = Math.log1p(Math.max(0, item.popularity ?? 0)) * 0.25;
    const recency = item.createdAt ? Math.exp(-ageHours(item.createdAt, now) / 720) : 0;
    return exact + prefix + tokenHits * 1.5 + popularity + recency;
  };
  return items.map((item, index) => ({ item, index, score: getScore(item) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ item }) => item);
}
