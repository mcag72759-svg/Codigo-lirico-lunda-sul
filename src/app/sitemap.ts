import type { MetadataRoute } from "next";
import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { posts, users } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL
    ? "https://" + process.env.VERCEL_URL
    : process.env.APP_URL || "https://codigo-lirico-lunda-sul.vercel.app").replace(/\/+$/, "");
  const [profiles, publications] = await Promise.all([
    getDb()
      .select({
        username: sql<string>`case
          when lower(${users.username}) = 'mc_ag_eigi_e6921e9131124625' then 'mcageigi'
          else ${users.username}
        end`,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(and(
        eq(users.status, "ativo"),
        sql`not exists (select 1 from staff s where s.user_id = ${users.id} and s.role <> 'proprietario')`,
      ))
      .orderBy(desc(users.updatedAt))
      .limit(5000),
    getDb()
      .select({ id: posts.id, updatedAt: posts.updatedAt })
      .from(posts)
      .where(and(
        eq(posts.status, "publicado"),
        sql`not exists (select 1 from staff s where s.user_id = ${posts.authorId} and s.role <> 'proprietario')`,
      ))
      .orderBy(desc(posts.updatedAt))
      .limit(10000),
  ]);

  const staticPages: MetadataRoute.Sitemap = [
    { url: baseUrl, changeFrequency: "daily", priority: 1 },
    { url: baseUrl + "/artistas", changeFrequency: "daily", priority: 0.9 },
    { url: baseUrl + "/oportunidades", changeFrequency: "daily", priority: 0.8 },
    { url: baseUrl + "/videos", changeFrequency: "daily", priority: 0.7 },
    { url: baseUrl + "/reels", changeFrequency: "daily", priority: 0.7 },
    { url: baseUrl + "/pesquisa", changeFrequency: "weekly", priority: 0.6 },
  ];

  return [
    ...staticPages,
    ...profiles.map((profile) => ({
      url: baseUrl + "/perfil/" + encodeURIComponent(profile.username),
      lastModified: profile.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...publications.map((post) => ({
      url: baseUrl + "/publicacao/" + post.id,
      lastModified: post.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
  ];
}
