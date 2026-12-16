import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
const migrationsFolder = fileURLToPath(new URL("../drizzle", import.meta.url));
describe("migrações numa base vazia", () => {
  it("criam as tabelas, a vista Eco e as funções de algoritmos", async () => {
    const client = new PGlite();
    try {
      await migrate(drizzle(client), { migrationsFolder });
      const tables = await client.query<{ table_name: string }>("select table_name from information_schema.tables where table_schema = 'public'");
      const names = tables.rows.map((row) => row.table_name);
      for (const table of ["users", "sessions", "posts", "post_reactions", "comments", "reports", "notifications", "conversations", "messages", "staff", "audit_log", "settings", "warnings", "stories", "story_views", "post_reposts", "feed_feedback"]) {
        expect(names).toContain(table);
      }
      const socialConstraints = await client.query<{ conname: string; definition: string }>(
        "select conname, pg_get_constraintdef(oid) as definition from pg_constraint where conname in ('stories_expiry_window', 'stories_audience_values', 'post_reposts_comment_length', 'feed_feedback_kind_values')",
      );
      const constraintNames = socialConstraints.rows.map((row) => row.conname);
      for (const name of ["stories_expiry_window", "stories_audience_values", "post_reposts_comment_length", "feed_feedback_kind_values"]) {
        expect(constraintNames).toContain(name);
      }
      const coverColumn = await client.query<{ column_name: string }>(
        "select column_name from information_schema.columns where table_schema = 'public' and table_name = 'posts' and column_name = 'cover_url'",
      );
      expect(coverColumn.rows).toHaveLength(1);
      const coverConstraint = await client.query<{ conname: string }>(
        "select conname from pg_constraint where conname = 'posts_cover_audio_only'",
      );
      expect(coverConstraint.rows).toHaveLength(1);
      const algorithmCount = await client.query<{ total: number; enabled: number }>(
        "select count(*)::int as total, count(*) filter (where enabled)::int as enabled from social_algorithm_catalog",
      );
      expect(algorithmCount.rows[0].total).toBe(130);
      expect(algorithmCount.rows[0].enabled).toBe(130);
      const addedAlgorithms = await client.query<{ total: number }>(
        "select count(*)::int as total from social_algorithm_catalog where algorithm_id between 31 and 130 and enabled = true",
      );
      expect(addedAlgorithms.rows[0].total).toBe(100);
      const views = await client.query<{ matviewname: string }>("select matviewname from pg_matviews");
      expect(views.rows.map((row) => row.matviewname)).toContain("trending_posts");
      const functions = await client.query<{ proname: string }>("select proname from pg_proc where proname in ('trilho_sugestoes', 'guardiao_ocultar_publicacao', 'relogio_limpar', 'farol_pesquisar', 'pulso_pontuacao', 'afinidade_pontuacao', 'descoberta_pontuacao', 'vitrine_pontuacao', 'radar_hashtags')");
      expect(functions.rows.length).toBe(9);
    } finally {
      await client.close();
    }
  });
});
