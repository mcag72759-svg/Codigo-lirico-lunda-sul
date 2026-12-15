import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { unaccent } from "@electric-sql/pglite/contrib/unaccent";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
const migrationsFolder = fileURLToPath(new URL("../drizzle", import.meta.url));
describe("migrações numa base vazia", () => {
  it("criam as tabelas, a vista Eco e as funções de algoritmos", async () => {
    const client = new PGlite({ extensions: { pg_trgm, unaccent } });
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
      const normalized = await client.query<{ value: string }>(
        "select public.clls_search_normalize('MC ÁG EIGI') as value",
      );
      expect(normalized.rows[0].value).toBe("mcageigi");
      const searchIndexes = await client.query<{ indexname: string }>(
        "select indexname from pg_indexes where schemaname = 'public' and indexname in ('users_username_search_trgm_idx', 'users_display_name_search_trgm_idx', 'users_artistic_name_search_trgm_idx')",
      );
      expect(searchIndexes.rows).toHaveLength(3);
    } finally {
      await client.close();
    }
  });
});
