"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { reactAction } from "@/app/actions/posts";
import { REACTION_EMOJI, REACTION_KINDS, REACTION_LABELS, type ReactionKind } from "@/lib/constants";

type Props = { postId: string; viewerReaction: ReactionKind | null };

// Toque curto: gosto (ou retira). Toque longo ou passagem do rato: escolhe uma das 6 reações.
export function ReactionButton({ postId, viewerReaction }: Props) {
  const router = useRouter();
  const [current, setCurrent] = useState<ReactionKind | null>(viewerReaction);
  const [open, setOpen] = useState(false);
  const [pulse, setPulse] = useState<ReactionKind | null>(null);
  const [, startTransition] = useTransition();
  const pressTimer = useRef<number | undefined>(undefined);
  const longPressed = useRef(false);

  function send(kind: ReactionKind) {
    setCurrent(kind === current ? null : kind);
    setOpen(false);
    setPulse(kind);
    startTransition(async () => {
      await reactAction(postId, kind);
      router.refresh();
    });
  }

  function startPress() {
    longPressed.current = false;
    pressTimer.current = window.setTimeout(() => {
      longPressed.current = true;
      setOpen(true);
    }, 450);
  }

  function cancelPress() {
    window.clearTimeout(pressTimer.current);
  }

  function handleClick() {
    if (longPressed.current) {
      longPressed.current = false;
      return;
    }
    if (open) {
      setOpen(false);
      return;
    }
    send(current ?? "gostei");
  }

  function handleHover() {
    setOpen(true);
  }

  const label = current ? REACTION_LABELS[current] : "Gostar";
  const emoji = current ? REACTION_EMOJI[current] : "👍";

  return (
    <div className="reaction-wrap" onMouseEnter={handleHover} onMouseLeave={() => setOpen(false)}>
      {open && (
        <div className="reaction-picker" role="menu" aria-label="Escolher reação">
          {REACTION_KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              role="menuitem"
              title={REACTION_LABELS[kind]}
              aria-label={REACTION_LABELS[kind]}
              className={`reaction-option${pulse === kind ? " selected" : ""}`}
              onClick={() => send(kind)}
            >
              {REACTION_EMOJI[kind]}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className={`action${current ? " on" : ""}`}
        aria-pressed={Boolean(current)}
        aria-expanded={open}
        aria-haspopup="menu"
        onFocus={handleHover}
        onClick={handleClick}
        onPointerDown={startPress}
        onPointerUp={cancelPress}
        onPointerLeave={cancelPress}
      >
        <span aria-hidden="true">{emoji}</span> {label}
      </button>
    </div>
  );
}
