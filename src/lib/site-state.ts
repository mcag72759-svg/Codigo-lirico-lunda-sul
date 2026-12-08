import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { platformRuntimeSettings } from "@/lib/db/schema";
export async function isSiteMaintenanceEnabled(): Promise<boolean> {
  const [setting] = await db.select({ value: platformRuntimeSettings.value }).from(platformRuntimeSettings).where(eq(platformRuntimeSettings.key, "maintenance_mode")).limit(1);
  return setting?.value === "true";
}
