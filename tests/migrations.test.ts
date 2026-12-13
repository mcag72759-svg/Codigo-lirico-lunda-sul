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
      for (const table of ["users", "sessions", "posts", "post_reactions", "comments", "reports", "notifications", "conversations", "messages", "staff", "audit_log", "settings", "warnings"]) {
        expect(names).toContain(table);
      }
      const views = await client.query<{ matviewname: string }>("select matviewname from pg_matviews");
      expect(views.rows.map((row) => row.matviewname)).toContain("trending_posts");
      const functions = await client.query<{ proname: string }>("select proname from pg_proc where proname in ('trilho_sugestoes', 'guardiao_ocultar_publicacao', 'relogio_limpar', 'farol_pesquisar', 'pulso_pontuacao', 'afinidade_pontuacao', 'descoberta_pontuacao', 'vitrine_pontuacao', 'radar_hashtags')");
      expect(functions.rows.length).toBe(9);
    } finally {
      await client.close();
    }
  });
});
