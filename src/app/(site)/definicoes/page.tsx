import { notFound } from "next/navigation";
import { changePasswordAction, revokeSessionAction } from "@/app/actions/auth";
import { toggleBlockAction } from "@/app/actions/social";
import { updateProfileAction } from "@/app/actions/profile";
import { ActionForm } from "@/components/action-form";
import { Avatar } from "@/components/avatar";
import { MediaPicker } from "@/components/media-picker";
import { SubmitButton } from "@/components/submit-button";
import { requireUser } from "@/lib/auth/guards";
import { ACCOUNT_TYPES, ACCOUNT_TYPE_LABELS } from "@/lib/constants";
import { timeAgo } from "@/lib/format";
import { getBlockedUsers, getSessionsFor } from "@/lib/queries/account";
import { getProfile } from "@/lib/queries/people";

export default async function DefinicoesPage() {
  const user = await requireUser();
  const [profile, sessions, blocked] = await Promise.all([
    getProfile(user.username, user.id),
    getSessionsFor(user.id),
    getBlockedUsers(user.id),
  ]);
  if (!profile) notFound();

  return (
    <>
      <h1>Definições</h1>

      <section className="card stack">
        <h2>Perfil</h2>
        <ActionForm action={updateProfileAction} submitLabel="Guardar perfil" pendingLabel="A guardar…">
          <label className="field">
            <span>Nome</span>
            <input name="displayName" defaultValue={profile.displayName} required maxLength={80} />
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
