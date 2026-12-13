import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/lib/env";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;

let cached: Db | undefined;

// Ligação preguiçosa e de uma só conexão por instância serverless (o pooler do Neon faz o resto).
export function getDb(): Db {
  if (!cached) {
    const client = postgres(env.databaseUrl(), {
      prepare: false,
      max: 1,
      idle_timeout: 20,
      connect_timeout: 10,
    });
    cached = drizzle(client, { schema });
  }
  return cached;
}
