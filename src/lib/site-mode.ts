import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/db/client";
import { settings } from "@/db/schema";

export const SITE_MODE_KEY = "modo_site";
export type SiteMode = "ativo" | "manutencao";

// Botão de suspensão do site (para reconstrução completa). Lido em cada pedido, com cache por pedido.
export const getSiteMode = cache(async (): Promise<SiteMode> => {
  const [row] = await getDb()
    .select({ value: settings.value })
    .from(settings)
    .where(eq(settings.key, SITE_MODE_KEY))
    .limit(1);
  return row?.value === "manutencao" ? "manutencao" : "ativo";
});

export async function setSiteMode(mode: SiteMode, actorId: string): Promise<void> {
  const now = new Date();
  await getDb()
    .insert(settings)
    .values({ key: SITE_MODE_KEY, value: mode, updatedBy: actorId, updatedAt: now })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value: mode, updatedBy: actorId, updatedAt: now },
    });
}
