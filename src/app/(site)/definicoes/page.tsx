import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { changePasswordAction, revokeSessionAction } from "@/app/actions/auth";
import { sendPhoneVerificationAction, verifyPhoneContactAction } from "@/app/actions/recovery";
import { updateNotificationPreferencesAction } from "@/app/actions/notifications";
import { toggleBlockAction } from "@/app/actions/social";
import { updateProfileAction } from "@/app/actions/profile";
import { ActionForm } from "@/components/action-form";
import { Avatar } from "@/components/avatar";
import { MediaPicker } from "@/components/media-picker";
import { SubmitButton } from "@/components/submit-button";
import { NotificationSoundUnlock } from "@/components/notification-sound-unlock";
import { BrowserNotificationPermission } from "@/components/browser-notification-permission";
import { DataSaverToggle } from "@/components/data-saver-toggle";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { requireUser } from "@/lib/auth/guards";
import { ACCOUNT_TYPES, ACCOUNT_TYPE_LABELS } from "@/lib/constants";
import { timeAgo } from "@/lib/format";
import { getBlockedUsers, getSessionsFor } from "@/lib/queries/account";
import { getNotificationPreferences } from "@/lib/queries/inbox";
import { getProfile } from "@/lib/queries/people";

export const metadata = {
  title: "Definições da conta",
  robots: { index: false, follow: false },
};

export default async function DefinicoesPage() {
  const user = await requireUser();
  const [profile, sessions, blocked, account, preferences] = await Promise.all([
    getProfile(user.username, user.id),
    getSessionsFor(user.id),
    getBlockedUsers(user.id),
    getDb().select({ phone: users.phone, phoneVerifiedAt: users.phoneVerifiedAt }).from(users).where(eq(users.id, user.id)).limit(1).then(rows => rows[0]),
    getNotificationPreferences(user.id),
  ]);
  if (!profile) notFound();

  return (
    <>
      <h1>Definições</h1>
      <DataSaverToggle />

      <section className="card stack">
        <h2>Perfil</h2>
        <ActionForm action={updateProfileAction} submitLabel="Guardar perfil" pendingLabel="A guardar…">
          <label className="field">
            <span>Nome</span>
            <input name="displayName" defaultValue={profile.displayName} required maxLength={80} />
          </label>
          <label className="field">
            <span>Nome de utilizador</span>
            <input name="username" defaultValue={profile.username} required minLength={3} maxLength={30} pattern="[a-z0-9_]+" autoComplete="username" />
            <small className="muted">Podes alterar o teu identificador público. Usa letras minúsculas, números e _.</small>
          </label>
          <label className="field">
            <span>Nome artístico</span>
            <input name="artisticName" defaultValue={profile.artisticName ?? ""} maxLength={80} />
          </label>
          <label className="field">
            <span>Tipo de conta</span>
            <select name="accountType" defaultValue={profile.accountType}>
              {ACCOUNT_TYPES.map((type) => (
                <option key={type} value={type}>{ACCOUNT_TYPE_LABELS[type]}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Localização</span>
            <input name="location" defaultValue={profile.location ?? ""} maxLength={120} />
          </label>
          <label className="field">
            <span>Biografia</span>
            <textarea name="bio" rows={3} maxLength={500} defaultValue={profile.bio ?? ""} />
          </label>
          <label className="field">
            <span>Géneros (separados por vírgula, máximo 8)</span>
            <input name="genres" maxLength={300} defaultValue={profile.genres.join(", ")} />
          </label>
          <label className="field">
            <span>Website</span>
            <input name="websiteUrl" type="url" defaultValue={profile.websiteUrl ?? ""} />
          </label>
          <label className="field inline">
            <input type="checkbox" name="openToWork" defaultChecked={profile.openToWork} />
            <span>Aberto a trabalhos</span>
          </label>
          <MediaPicker
            userId={user.id}
            accept="image/*"
            label="Foto de perfil"
            urlName="avatarUrl"
            onlyKind="imagem"
            defaultUrl={profile.avatarUrl}
          />
          <MediaPicker
            userId={user.id}
            accept="image/*"
            label="Imagem de capa"
            urlName="coverUrl"
            onlyKind="imagem"
            defaultUrl={profile.coverUrl}
          />
        </ActionForm>
      </section>

      <section className="card stack">
        <h2>Notificações e som</h2>
        <p className="small muted">Escolhe como queres receber avisos. O som só toca depois de o ativares no navegador.</p>
        <ActionForm action={updateNotificationPreferencesAction} submitLabel="Guardar preferências" resetOnSuccess>
          <label className="field inline">
            <input type="checkbox" name="inAppEnabled" defaultChecked={preferences.inAppEnabled} />
            <span>Notificações dentro do Código Lírico</span>
          </label>
          <label className="field inline">
            <input type="checkbox" name="soundEnabled" defaultChecked={preferences.soundEnabled} />
            <span>Som quando chega uma nova notificação</span>
          </label>
          <label className="field inline">
            <input type="checkbox" name="smsEnabled" defaultChecked={preferences.smsEnabled} disabled={!account?.phoneVerifiedAt} />
            <span>Alertas por SMS {account?.phoneVerifiedAt ? "" : "(verifica primeiro o telemóvel)"}</span>
          </label>
        </ActionForm>
        <NotificationSoundUnlock />
        <BrowserNotificationPermission />
        <div className="small muted">O som depende das permissões do navegador e do volume do dispositivo. Os alertas SMS dependem de um fornecedor configurado e podem ter custo.</div>
      </section>

      <section className="card stack">
        <h2>Verificação do telemóvel</h2>
        {account?.phone ? (
          <>
            <p className="small muted">Número registado: {account.phone.replace(/(\\+244\\d{3})\\d{3}(\\d{3})/, "$1•••$2")}</p>
            {account.phoneVerifiedAt ? (
              <p className="notice success">Telemóvel verificado. A recuperação por SMS está disponível.</p>
            ) : (
              <>
                <p className="small muted">Verifica que tens acesso a este número para poderes recuperar a conta por SMS.</p>
                <ActionForm action={sendPhoneVerificationAction} submitLabel="Enviar código SMS" pendingLabel="A enviar…">
                  <p className="small muted">O código é temporário e só pode ser utilizado uma vez.</p>
                </ActionForm>
                <ActionForm action={verifyPhoneContactAction} submitLabel="Verificar telemóvel" pendingLabel="A verificar…">
                  <label className="field">
                    <span>Código recebido por SMS</span>
                    <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{4,8}" required />
                  </label>
                </ActionForm>
              </>
            )}
          </>
        ) : (
          <p className="small muted">Não há um telemóvel angolano registado nesta conta.</p>
        )}
      </section>

      <section className="card stack">
        <h2>Palavra-passe</h2>
        <ActionForm action={changePasswordAction} submitLabel="Alterar palavra-passe" resetOnSuccess>
          <label className="field">
            <span>Palavra-passe atual</span>
            <input name="current" type="password" autoComplete="current-password" required />
          </label>
          <label className="field">
            <span>Nova palavra-passe (mínimo 8)</span>
            <input name="next" type="password" autoComplete="new-password" required minLength={8} />
          </label>
        </ActionForm>
      </section>

      <section className="card stack">
        <h2>Sessões ativas</h2>
        <ul className="list">
          {sessions.map((session) => (
            <li key={session.id} className="list-item">
              <div className="grow">
                <strong className="small">{describeAgent(session.userAgent)}</strong>
                <div className="small muted">Último acesso {timeAgo(new Date(session.lastSeenAt))}</div>
              </div>
              {session.id === user.sessionId ? (
                <span className="kind-badge">Esta sessão</span>
              ) : (
                <form action={revokeSessionAction.bind(null, session.id)}>
                  <SubmitButton className="btn small danger">Terminar</SubmitButton>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="card stack">
        <h2>Utilizadores bloqueados</h2>
        {blocked.length === 0 && <p className="muted small">Não bloqueou ninguém.</p>}
        <ul className="list">
          {blocked.map((person) => (
            <li key={person.id} className="list-item">
              <Avatar src={person.avatarUrl} name={person.displayName} size={36} />
              <div className="grow">
                {person.displayName} <span className="muted small">@{person.username}</span>
              </div>
              <form action={toggleBlockAction.bind(null, person.id)}>
                <SubmitButton className="btn small">Desbloquear</SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function describeAgent(userAgent: string | null): string {
  if (!userAgent) return "Dispositivo desconhecido";
  return userAgent.length > 70 ? `${userAgent.slice(0, 70)}…` : userAgent;
}
