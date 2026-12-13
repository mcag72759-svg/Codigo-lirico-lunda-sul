import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";

// "Perfil" no menu leva sempre ao próprio perfil público.
export default async function PerfilPage() {
  const user = await requireUser();
  redirect(`/perfil/${user.username}`);
}
