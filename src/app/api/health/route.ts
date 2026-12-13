import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const setupToken = env.setupToken();
    const cronSecret = env.cronSecret();
    const privatePath = env.adminPrivatePath();
    const configured =
      env.databaseUrl().length > 20 &&
      env.databaseUrlUnpooled().length > 20 &&
      env.ipHashSecret().length >= 32 &&
      Boolean(setupToken && setupToken.length >= 32) &&
      Boolean(cronSecret && cronSecret.length >= 32) &&
      Boolean(privatePath && privatePath.length >= 24);

    if (!configured) throw new Error("Configuration incomplete");
    await getDb().execute(sql`select 1`);
    return NextResponse.json(
      { status: "ok", database: "ok", securityConfiguration: "ok" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ status: "error" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
