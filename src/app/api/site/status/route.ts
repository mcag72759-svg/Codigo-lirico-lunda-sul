import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { platformRuntimeSettings } from "@/lib/db/schema";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const rows = await db.select().from(platformRuntimeSettings);
  const settings = new Map(rows.map(row => [row.key, row.value]));
  return NextResponse.json({ maintenance: settings.get("maintenance_mode") === "true", message: settings.get("maintenance_message") || "Estamos a preparar melhorias. Voltamos em breve." }, { headers: { "Cache-Control": "no-store" } });
}
