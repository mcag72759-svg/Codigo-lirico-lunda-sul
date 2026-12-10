import { describe, expect, it } from "vitest";
import { rankCommunityFeed } from "./rank-feed";

const now = new Date("2026-12-10T12:00:00.000Z");

function candidate(overrides: Partial<{
  id: string; authorId: string; title: string; body: string; contentType: string;
  genre: string; ageHours: number; reactionCount: number; commentCount: number;
  viewCount: number; isFollowed: boolean;
}> = {}) {
  return {
    id: overrides.id ?? "post-1",
    authorId: overrides.authorId ?? "artist-1",
    title: overrides.title ?? "Nova publicação",
    body: overrides.body ?? "",
    contentType: overrides.contentType ?? "general",
    genre: overrides.genre ?? "Rap",
    createdAt: new Date(now.getTime() - (overrides.ageHours ?? 1) * 3_600_000),
    reactionCount: overrides.reactionCount ?? 0,
    commentCount: overrides.commentCount ?? 0,
    viewCount: overrides.viewCount ?? 0,
    isFollowed: overrides.isFollowed ?? false,
  };
}

describe("community recommendation ranking", () => {
  it("uses followed creators as a strong relevance signal", () => {
    const followed = candidate({ id: "followed", authorId: "artist-followed", isFollowed: true, ageHours: 3 });
    const unrelated = candidate({ id: "unrelated", authorId: "artist-new", genre: "Jazz", ageHours: 1 });
    const ranked = rankCommunityFeed([unrelated, followed], [], now);
    expect(ranked[0]?.id).toBe("followed");
    expect(ranked[0]?.recommendationReason).toContain("segues");
  });

  it("matches topics and hashtags from a member's interests", () => {
    const matching = candidate({ id: "matching", title: "Novo som #Drill", genre: "Trap", ageHours: 20 });
    const other = candidate({ id: "other", title: "Nova exposição", genre: "Artes visuais", ageHours: 2 });
    const ranked = rankCommunityFeed([other, matching], [
      { topic: "drill", weight: 3 },
      { topic: "trap", weight: 2 },
    ], now);
    expect(ranked[0]?.id).toBe("matching");
    expect(ranked[0]?.recommendationReason).toContain("temas");
  });

  it("re-ranks repeated creators to keep the feed varied", () => {
    const ranked = rankCommunityFeed([
      candidate({ id: "a1", authorId: "artist-a", reactionCount: 200 }),
      candidate({ id: "a2", authorId: "artist-a", reactionCount: 180 }),
      candidate({ id: "a3", authorId: "artist-a", reactionCount: 160 }),
      candidate({ id: "b1", authorId: "artist-b", reactionCount: 60 }),
      candidate({ id: "c1", authorId: "artist-c", reactionCount: 50 }),
    ], [], now);
    expect(ranked[0]?.authorId).toBe("artist-a");
    expect(ranked[1]?.authorId).not.toBe("artist-a");
  });

  it("falls back to freshness and engagement when there is no history", () => {
    const newPost = candidate({ id: "new", ageHours: 1 });
    const popularPost = candidate({ id: "popular", ageHours: 30, reactionCount: 80, commentCount: 15 });
    const ranked = rankCommunityFeed([popularPost, newPost], [], now);
    expect(ranked[0]?.id).toBe("popular");
    expect(ranked).toHaveLength(2);
  });
});
