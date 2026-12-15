import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function DownloadsPage() {
  if (!(await getCurrentUser())) redirect("/entrar");

  return (
    <section className="card stack">
      <h1>Downloads</h1>
      <p className="muted">
        Os ficheiros descarregados pelo navegador ficam na pasta Transferências ou Downloads do teu telemóvel.
      </p>
      <p className="muted small">
        O Código Lírico ainda não mantém um histórico de downloads dentro da conta.
      </p>
    </section>
  );
}
