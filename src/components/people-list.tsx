import Link from "next/link";
import { toggleFollowAction } from "@/app/actions/social";
import { Avatar } from "@/components/avatar";
import { SubmitButton } from "@/components/submit-button";
import { ACCOUNT_TYPE_LABELS, type AccountType } from "@/lib/constants";
import { displayUsername } from "@/lib/display-username";
import { formatCount } from "@/lib/format";
import type { PersonItem } from "@/lib/queries/people";

export function PeopleList({ items, authenticated = true }: {
  items: PersonItem[];
  authenticated?: boolean;
}) {
  return (
    <ul className="list">
      {items.map((person) => (
        <li key={person.id} className="list-item">
          <Link href={`/perfil/${person.username}`} aria-label={`Perfil de ${person.displayName}`}>
            <Avatar src={person.avatarUrl} name={person.displayName} size={48} />
          </Link>
          <div className="grow">
            <Link href={`/perfil/${person.username}`} className="author">
              {person.displayName}
              {person.verified && <span className="verified" title="Conta verificada">✔</span>}
            </Link>
            {person.artisticName && <span className="muted small"> ({person.artisticName})</span>}
            <div className="muted small">
              @{displayUsername(person.username)} · {ACCOUNT_TYPE_LABELS[person.accountType as AccountType] ?? "Criador"} ·{" "}
              {formatCount(person.followers)} seguidores
            </div>
            {person.openToWork && <span className="kind-badge">Disponível para trabalhos</span>}
          </div>
          {authenticated ? (
            <form action={toggleFollowAction.bind(null, person.id)}>
              <SubmitButton className={`btn small${person.viewerFollows ? "" : " primary"}`}>
                {person.viewerFollows ? "A seguir" : "Seguir"}
              </SubmitButton>
            </form>
          ) : (
            <Link href="/entrar" className="btn small">Seguir</Link>
          )}
        </li>
      ))}
    </ul>
  );
}
