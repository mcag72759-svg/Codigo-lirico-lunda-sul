import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { platformAuditLog, platformRuntimeSettings } from "@/lib/db/schema";
import { getAdminSession, requestOriginIsSame } from "@/lib/security/admin-session";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
function canManageSite(admin: { permissions: string[] } | null) {
  return Boolean(admin && (admin.permissions.includes("*") || admin.permissions.includes("site.manage") || admin.permissions.includes("administrators.manage")));
}
export async function GET() {
  const admin = await getAdminSession();
  if (!canManageSite(admin)) return NextResponse.json({ error: "Acesso não autorizado." }, { status: 403 });
  const rows = await db.select().from(platformRuntimeSettings);
  const settings = new Map(rows.map(row => [row.key, row.value]));
  return NextResponse.json({ maintenance: settings.get("maintenance_mode") === "true", message: settings.get("maintenance_message") || "Estamos a preparar melhorias. Voltamos em breve." }, { headers: { "Cache-Control": "no-store" } });
}
export async function PUT(request: Request) {
  if (!requestOriginIsSame(request)) return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  const admin = await getAdminSession();
  if (!canManageSite(admin)) return NextResponse.json({ error: "Acesso não autorizado." }, { status: 403 });
  let input: unknown;
  try { input = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  const body = input && typeof input === "object" ? input as Record<string, unknown> : {};
  if (typeof body.maintenance !== "boolean") return NextResponse.json({ error: "Estado de manutenção inválido." }, { status: 400 });
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 500) : "";
  const now = new Date();
  await db.transaction(async tx => {
    for (const [key, value] of [["maintenance_mode", String(body.maintenance)], ["maintenance_message", message || "Estamos a preparar melhorias. Voltamos em breve."]] as const) {
      await tx.insert(platformRuntimeSettings).values({ key, value, updatedBy: admin!.id, updatedAt: now }).onConflictDoUpdate({ target: platformRuntimeSettings.key, set: { value, updatedBy: admin!.id, updatedAt: now } });
    }
    await tx.insert(platformAuditLog).values({ actorAdminId: admin!.id, action: body.maintenance ? "site.maintenance.enable" : "site.maintenance.disable", entityType: "platform_runtime_settings", entityId: "maintenance_mode", details: { maintenance: body.maintenance, message }, createdAt: now });
  });
  return NextResponse.json({ ok: true, maintenance: body.maintenance, message: message || "Estamos a preparar melhorias. Voltamos em breve." });
}
