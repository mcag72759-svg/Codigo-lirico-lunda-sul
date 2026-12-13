import { timingSafeEqual } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

// Chamado pelo Vercel Cron (ver vercel.json). Atualiza a vista Eco e limpa dados antigos (Relógio).
export async function GET(request: Request): Promise<Response> {
  const secret = env.cronSecret();
  if (!secret || !authorized(request.headers.get("authorization"), secret)) {
    return Response.json({ error: "Não autorizado." }, { status: 401 });
  }

  const db = getDb();
  await db.execute(sql`refresh materialized view concurrently trending_posts`);
  const limpeza = (await db.execute(sql`select * from relogio_limpar()`)) as unknown as {
    tabela: string;
    removidas: number;
  }[];

  return Response.json({ ok: true, limpeza });
}

function authorized(header: string | null, secret: string): boolean {
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header ?? "");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
