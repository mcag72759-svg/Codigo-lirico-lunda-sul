import { extractHashtags, normalizeHashtag } from "../hashtags";
import { rankLuzPrata, rankParaTiPrata, scorePulsoPrata } from "./social-engine";

export type FeedTopicSignal = {
  topic: string;
  weight: number;
};

export type FeedRankCandidate = {
  id: string;
  authorId: string;
  title: string;
  body: string;
  contentType: string;
  genre: string;
  createdAt: Date;
  reactionCount: number;
  commentCount: number;
  viewCount: number;
  isFollowed: boolean;
  trustMultiplier?: number;
};

type ScoredCandidate<T extends FeedRankCandidate> = T & {
  recommendationReason: string;
  rankScore: number;
};

function normalizeTopic(value: string): string {
  return normalizeHashtag(value.replace(/^#+/, ""));
}

function getTopics(candidate: FeedRankCandidate): Set<string> {
  const topics = new Set<string>(extractHashtags(`${candidate.title} ${candidate.body}`));
  for (const part of candidate.genre.split(/[,/|&;]+/)) {
    const topic = normalizeTopic(part);
    if (topic.length >= 2) topics.add(topic);
  }
  return topics;
}

function scoreCandidate<T extends FeedRankCandidate>(
  candidate: T,
  topicWeights: Map<string, number>,
  now: Date,
  paraTi: boolean,
  luz: boolean,
): ScoredCandidate<T> {
  const ageHours = Math.max(0, (now.getTime() - candidate.createdAt.getTime()) / 3_600_000);
  const freshness = 14 * Math.exp(-ageHours / 72);
  const topics = getTopics(candidate);
  let topicAffinity = 0;
  for (const topic of topics) topicAffinity += Math.min(4, topicWeights.get(topic) ?? 0);
  topicAffinity = Math.min(13, topicAffinity * 2.15);

  const relationship = candidate.isFollowed ? 8 : 0;
  const engagement = Math.min(
    7,
    Math.log1p(candidate.reactionCount * 1.2 + candidate.commentCount * 2.1 + candidate.viewCount * 0.04) * 2,
  );
  const creatorDiscovery = candidate.isFollowed ? 0 : 1.5;
  const pulsoScore = scorePulsoPrata({
    createdAt: candidate.createdAt,
    isFollowed: candidate.isFollowed,
    topicAffinity,
    reactions: candidate.reactionCount,
    comments: candidate.commentCount,
    views: candidate.viewCount,
    trustMultiplier: candidate.trustMultiplier,
  }, now);
  const rankScore = freshness + topicAffinity + relationship + engagement + creatorDiscovery +
    pulsoScore * 0.25 + (paraTi ? 1.2 : 0) + (luz ? 2.5 : 0);

  let recommendationReason = "Publicação recente";
  if (luz) recommendationReason = "A dar espaço a conteúdos com pouca exposição";
  else if (paraTi) recommendationReason = "Porque combina com os teus interesses";
  else if (candidate.isFollowed) recommendationReason = "Porque segues este perfil";
  else if (topicAffinity > 0) recommendationReason = "Relacionado com temas que acompanhas";
  else if (engagement >= 3.5) recommendationReason = "Em destaque na comunidade";

  return { ...candidate, rankScore, recommendationReason };
}

/**
 * Hybrid, rule-based ranking for the first production recommender.
 * It combines explicit social relationships, declared content topics,
 * recent member actions, freshness and community engagement, then
 * re-ranks the list to avoid repeating one author or media type.
 */
export function rankCommunityFeed<T extends FeedRankCandidate>(
  candidates: T[],
  topicSignals: FeedTopicSignal[],
  now = new Date(),
): Array<T & { recommendationReason: string }> {
  const topicWeights = new Map<string, number>();
  for (const signal of topicSignals) {
    const topic = normalizeTopic(signal.topic);
    if (!topic || !Number.isFinite(signal.weight) || signal.weight <= 0) continue;
    topicWeights.set(topic, (topicWeights.get(topic) ?? 0) + signal.weight);
  }

  const paraTiCandidates = candidates.map((candidate) => ({
    id: candidate.id,
    authorId: candidate.authorId,
    createdAt: candidate.createdAt,
    isFollowed: candidate.isFollowed,
    reactions: candidate.reactionCount,
    comments: candidate.commentCount,
    views: candidate.viewCount,
  }));
  const paraTiIds = new Set(rankParaTiPrata(paraTiCandidates, now)
    .slice(0, Math.max(1, Math.ceil(candidates.length * 0.25)))
    .map((candidate) => candidate.id));

  // A taxa média observada na janela serve de prior; não se assume 50% de sucesso.
  const totalViews = candidates.reduce((sum, item) => sum + Math.max(0, item.viewCount), 0);
  const totalActions = candidates.reduce((sum, item) => sum + Math.max(0, item.reactionCount + item.commentCount), 0);
  const platformRate = Math.max(0.01, Math.min(0.95, totalActions / Math.max(20, totalViews)));
  const lightCandidates = candidates.filter((item) =>
    now.getTime() - item.createdAt.getTime() <= 48 * 60 * 60_000 && item.viewCount < 50
  ).map((item) => ({
    id: item.id,
    impressions: item.viewCount,
    engagedImpressions: item.reactionCount + item.commentCount,
    exposureLimit: 50,
  }));
  let seed = Math.floor(now.getTime() / 3_600_000);
  const seededRandom = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4_294_967_296;
  };
  const luzIds = new Set(rankLuzPrata(lightCandidates, platformRate, seededRandom)
    .slice(0, Math.ceil(candidates.length * 0.1))
    .map((candidate) => candidate.id));

  const remaining = candidates.map((candidate) => scoreCandidate(
    candidate, topicWeights, now, paraTiIds.has(candidate.id), luzIds.has(candidate.id),
  ));
  const ranked: ScoredCandidate<T>[] = [];
  const recentAuthors = new Map<string, number>();
  const recentTypes = new Map<string, number>();

  while (remaining.length > 0) {
    let bestIndex = 0;
    let bestAdjustedScore = Number.NEGATIVE_INFINITY;

    for (let index = 0; index < remaining.length; index += 1) {
      const candidate = remaining[index]!;
      const authorCount = recentAuthors.get(candidate.authorId) ?? 0;
      const typeCount = recentTypes.get(candidate.contentType) ?? 0;
      const diversityPenalty = authorCount * 5.5 + typeCount * 1.8 + (authorCount >= 2 ? 14 : 0);
      const adjustedScore = candidate.rankScore - diversityPenalty;

      if (
        adjustedScore > bestAdjustedScore ||
        (adjustedScore === bestAdjustedScore &&
          candidate.createdAt.getTime() > remaining[bestIndex]!.createdAt.getTime())
      ) {
        bestAdjustedScore = adjustedScore;
        bestIndex = index;
      }
    }

    const [chosen] = remaining.splice(bestIndex, 1);
    if (!chosen) break;
    ranked.push(chosen);

    const authorWindow = ranked.slice(-5);
    recentAuthors.clear();
    for (const item of authorWindow) {
      recentAuthors.set(item.authorId, (recentAuthors.get(item.authorId) ?? 0) + 1);
    }

    const typeWindow = ranked.slice(-4);
    recentTypes.clear();
    for (const item of typeWindow) {
      recentTypes.set(item.contentType, (recentTypes.get(item.contentType) ?? 0) + 1);
    }
  }

  return ranked.map((candidate) => {
    const { rankScore, ...rest } = candidate;
    void rankScore;
    return {
      ...(rest as T),
      recommendationReason: candidate.recommendationReason,
    };
  });
}
