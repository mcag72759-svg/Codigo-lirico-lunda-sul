import { redirect } from "next/navigation";
import { getStaffMember, requireUser } from "@/lib/auth/guards";

// "Perfil" no menu leva sempre ao próprio perfil público.
export default async function PerfilPage() {
  const user = await requireUser();
  const staffMember = await getStaffMember(user.id);
  if (staffMember) redirect("/definicoes");
  redirect(`/perfil/${user.username}`);
}
