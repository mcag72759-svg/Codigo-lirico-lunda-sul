import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { platformRuntimeSettings } from "@/lib/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await db.select({
    key: platformRuntimeSettings.key,
    value: platformRuntimeSettings.value,
  }).from(platformRuntimeSettings)
    .where(eq(platformRuntimeSettings.key, "maintenance_mode"));
  const messageRows = await db.select({ value: platformRuntimeSettings.value })
    .from(platformRuntimeSettings)
    .where(eq(platformRuntimeSettings.key, "maintenance_message"));
  return NextResponse.json({
    maintenance: rows[0]?.value === "true",
    message: messageRows[0]?.value || "Estamos a preparar melhorias. Voltamos em breve.",
  }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
