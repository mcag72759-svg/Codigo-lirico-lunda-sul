"use client";

import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { ACCOUNT_TYPE_LABELS, type AccountType } from "@/lib/constants";

type Props = {
  displayName: string;
  username: string;
  avatarUrl: string | null;
  verified: boolean;
  accountType: string;
  dateLabel?: string;
  dateTime?: string;
  size?: number;
  tone?: "post" | "reel";
};

export function CreatorIdentity({
  displayName,
  username,
  avatarUrl,
  verified,
  accountType,
  dateLabel,
  dateTime,
  size = 44,
  tone = "post",
}: Props) {
  const accountTypeLabel = ACCOUNT_TYPE_LABELS[accountType as AccountType] ?? "Criador";

  return (
    <Link
      href={`/perfil/${username}`}
      className={`creator-identity creator-identity-${tone}`}
      aria-label={`Perfil de ${displayName}`}
    >
      <Avatar src={avatarUrl} name={displayName} size={size} />
      <span className="creator-identity-copy">
        <strong>
          <span className="creator-display-name">{displayName}</span>
          {verified && <span className="verified" title="Conta verificada" aria-label="Verificada">✔</span>}
        </strong>
        <small>
          <span className="creator-meta-handle">@{username}</span>
          <span aria-hidden="true">·</span>
          <span className="creator-meta-type" title={accountTypeLabel}>{accountTypeLabel}</span>
          {dateLabel && (
            <>
              <span aria-hidden="true">·</span>
              <time className="creator-meta-time" dateTime={dateTime}>{dateLabel}</time>
            </>
          )}
        </small>
      </span>
    </Link>
  );
}
