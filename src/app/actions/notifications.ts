"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { notificationPreferences } from "@/db/schema";
import { requireUser } from "@/lib/auth/guards";
import type { ActionState } from "@/lib/action-state";

export async function updateNotificationPreferencesAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const values = {
    userId: user.id,
    inAppEnabled: formData.get("inAppEnabled") === "on",
    soundEnabled: formData.get("soundEnabled") === "on",
    smsEnabled: formData.get("smsEnabled") === "on",
    pushEnabled: false,
    emailEnabled: false,
    updatedAt: new Date(),
  };

  await getDb().insert(notificationPreferences).values(values).onConflictDoUpdate({
    target: notificationPreferences.userId,
    set: {
      inAppEnabled: values.inAppEnabled,
      soundEnabled: values.soundEnabled,
      smsEnabled: values.smsEnabled,
      updatedAt: values.updatedAt,
    },
  });

  revalidatePath("/", "layout");
  revalidatePath("/definicoes");
  return { success: "Preferências de notificação guardadas." };
}
