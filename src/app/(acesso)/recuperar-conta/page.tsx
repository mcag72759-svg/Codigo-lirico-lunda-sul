import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { requestPasswordRecoveryAction, completePasswordRecoveryAction } from "@/app/actions/recovery";

export const metadata = { title: "Recuperar conta" };

export default function RecuperarContaPage() {
  return (
    <section className="card stack">
      <h1>Recuperar conta</h1>
      <p className="small muted">
        A recuperação por SMS exige que o número angolano esteja registado e verificado nas definições da conta.
      </p>

      <div className="stack">
        <h2>1. Pedir código</h2>
        <ActionForm action={requestPasswordRecoveryAction} submitLabel="Enviar código SMS" pendingLabel="A pedir…">
          <label className="field">
            <span>Telemóvel registado</span>
            <input name="contact" type="tel" inputMode="tel" placeholder="+244 9XX XXX XXX" autoComplete="tel" required />
          </label>
        </ActionForm>
      </div>

      <div className="stack">
        <h2>2. Definir nova palavra-passe</h2>
        <ActionForm action={completePasswordRecoveryAction} submitLabel="Alterar palavra-passe" pendingLabel="A verificar…">
          <label className="field">
            <span>Telemóvel registado</span>
            <input name="contact" type="tel" inputMode="tel" placeholder="+244 9XX XXX XXX" autoComplete="tel" required />
          </label>
          <label className="field">
            <span>Código recebido por SMS</span>
            <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{4,8}" required />
          </label>
          <label className="field">
            <span>Nova palavra-passe</span>
            <input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={200} required />
          </label>
          <label className="field">
            <span>Confirmar nova palavra-passe</span>
            <input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={200} required />
          </label>
        </ActionForm>
      </div>

      <p className="small muted"><Link href="/entrar">Voltar a entrar</Link></p>
    </section>
  );
}
