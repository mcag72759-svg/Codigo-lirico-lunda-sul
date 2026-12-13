import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
const connectionString = process.env.DATABASE_URL_UNPOOLED;
if (!connectionString) throw new Error("DATABASE_URL_UNPOOLED is required.");
const sql = postgres(connectionString, { max: 1, prepare: false });
describe("PostgreSQL migrations", () => {
  beforeAll(async () => { await sql`select 1`; });
  afterAll(async () => { await sql.end(); });
  it("creates the expected social tables and one-owner index", async () => {
    const tables = await sql`select table_name from information_schema.tables where table_schema = 'public'`;
    const names = tables.map((row) => String(row.table_name));
    for (const name of ["users", "staff", "posts", "post_reactions", "comments", "reports", "messages", "notifications"]) expect(names).toContain(name);
    const indexes = await sql`select indexname from pg_indexes where schemaname = 'public' and indexname = 'staff_um_proprietario'`;
    expect(indexes).toHaveLength(1);
  });
  it("keeps exactly the six public reactions in the database constraint", async () => {
    const rows = await sql`select pg_get_constraintdef(oid) as definition from pg_constraint where conname = 'post_reactions_kind_values'`;
    expect(rows).toHaveLength(1);
    const definition = String(rows[0].definition);
    expect(definition).not.toContain("raiva");
    for (const reaction of ["gostei", "adoro", "apoio", "haha", "uau", "triste"]) expect(definition).toContain(reaction);
  });
});
