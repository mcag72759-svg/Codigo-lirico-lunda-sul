"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { type ActionState } from "@/lib/action-state";
import { requireUser } from "@/lib/auth/guards";
import { isStoredMediaUrl } from "@/lib/media";
import { displayUsername } from "@/lib/display-username";
import { firstIssue, profileSchema } from "@/lib/validation";

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed) };

  const avatar = String(formData.get("avatarUrl") ?? "").trim();
  const cover = String(formData.get("coverUrl") ?? "").trim();
  if (avatar && !isStoredMediaUrl(avatar)) return { error: "Imagem de perfil inválida. Carregue-a de novo." };
  if (cover && !isStoredMediaUrl(cover)) return { error: "Imagem de capa inválida. Carregue-a de novo." };

  const data = parsed.data;
  const originalUsername = String(formData.get("usernameOriginal") ?? "").trim();
  const username = originalUsername && data.username === displayUsername(originalUsername)
    ? originalUsername
    : data.username;
  try {
    await getDb()
      .update(users)
      .set({
      username,
      displayName: data.displayName,
      artisticName: data.artisticName ?? null,
      bio: data.bio ?? null,
      location: data.location ?? null,
      accountType: data.accountType,
      genres: data.genres,
      websiteUrl: data.websiteUrl ?? null,
      openToWork: data.openToWork,
      ...(avatar ? { avatarUrl: avatar } : {}),
      ...(cover ? { coverUrl: cover } : {}),
      updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error &&
        (error as { code?: string }).code === "23505") {
      return { error: "Este nome de utilizador já está em uso." };
    }
    throw error;
  }

  revalidatePath(`/perfil/${user.username}`);
  revalidatePath(`/perfil/${username}`);
  revalidatePath("/", "layout");
  return { success: "Perfil atualizado." };
}
