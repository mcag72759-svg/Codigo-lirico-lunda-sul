"use client";

import { useEffect, useId, useOptimistic, useRef, useState, useTransition, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { useRouter } from "next/navigation";
import { reactAction } from "@/app/actions/posts";
import { REACTION_EMOJI, REACTION_KINDS, REACTION_LABELS, type ReactionKind } from "@/lib/constants";

type Props = { postId: string; viewerReaction: ReactionKind | null };

// Toque normal = reagir; pressão curta = abrir as seis reacções.
const LONG_PRESS_MS = 280;
const MOVE_CANCEL_PX = 12;

export function ReactionButton({ postId, viewerReaction }: Props) {
  const router = useRouter();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const pressTimer = useRef<number | undefined>(undefined);
  const pointerId = useRef<number | null>(null);
  const pointerStart = useRef({ x: 0, y: 0 });
  const longPressFired = useRef(false);
  const suppressClick = useRef(false);
  const suppressResetTimer = useRef<number | undefined>(undefined);
  const focusFirstMenuItem = useRef(false);
  const [current, setCurrent] = useOptimistic<ReactionKind | null>(viewerReaction);
  const [open, setOpen] = useState(false);
  const [pulse, setPulse] = useState<ReactionKind | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;

    if (focusFirstMenuItem.current) {
      rootRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
      focusFirstMenuItem.current = false;
    }

    function closeOutside(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        rootRef.current?.querySelector<HTMLButtonElement>(".reaction-trigger")?.focus();
      }
    }

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function clearPressTimer() {
    if (pressTimer.current !== undefined) {
      window.clearTimeout(pressTimer.current);
      pressTimer.current = undefined;
    }
  }

  function clearSuppressTimer() {
    if (suppressResetTimer.current !== undefined) {
      window.clearTimeout(suppressResetTimer.current);
      suppressResetTimer.current = undefined;
    }
  }

  function startPress(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || event.pointerType === "mouse") return;

    clearPressTimer();
    clearSuppressTimer();
    pointerId.current = event.pointerId;
    pointerStart.current = { x: event.clientX, y: event.clientY };
    longPressFired.current = false;

    pressTimer.current = window.setTimeout(() => {
      longPressFired.current = true;
      setOpen(true);
      pressTimer.current = undefined;
    }, LONG_PRESS_MS);
  }

  function movePress(event: ReactPointerEvent<HTMLButtonElement>) {
    if (pointerId.current !== event.pointerId || pressTimer.current === undefined) return;
    const dx = event.clientX - pointerStart.current.x;
    const dy = event.clientY - pointerStart.current.y;
    if (Math.hypot(dx, dy) > MOVE_CANCEL_PX) {
      clearPressTimer();
      pointerId.current = null;
    }
  }

  function finishPress(event: ReactPointerEvent<HTMLButtonElement>) {
    if (pointerId.current !== event.pointerId) return;
    clearPressTimer();
    pointerId.current = null;

    if (longPressFired.current) {
      // The browser emits a click after pointerup; consume that click so a hold only opens the picker.
      suppressClick.current = true;
      suppressResetTimer.current = window.setTimeout(() => {
        suppressClick.current = false;
        suppressResetTimer.current = undefined;
      }, 500);
    }
  }

  function cancelPress(event: ReactPointerEvent<HTMLButtonElement>) {
    if (pointerId.current !== event.pointerId) return;
    clearPressTimer();
    pointerId.current = null;
    longPressFired.current = false;
  }

  function send(kind: ReactionKind) {
    const next = current === kind ? null : kind;
    setOpen(false);
    setPulse(kind);

    startTransition(async () => {
      setCurrent(next);
      try {
        await reactAction(postId, kind);
        router.refresh();
      } catch {
        // useOptimistic reverts to the server value when the transition fails.
      }
    });
  }

  function handleClick() {
    if (suppressClick.current) {
      suppressClick.current = false;
      clearSuppressTimer();
      return;
    }
    send(current ?? "gostei");
  }

  function handlePointerEnter(event: ReactPointerEvent<HTMLDivElement>) {
    // Touch browsers can dispatch pointerenter before pointerdown. Only a real hovering pointer opens on entry.
    if (event.pointerType === "mouse") setOpen(true);
  }

  function handlePointerLeave(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") setOpen(false);
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      focusFirstMenuItem.current = true;
      setOpen(true);
    }
  }

  const label = current ? REACTION_LABELS[current] : "Gostar";
  const emoji = current ? REACTION_EMOJI[current] : "👍";

  return (
    <div
      className="reaction-wrap"
      ref={rootRef}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      {open && (
        <div className="reaction-picker" id={menuId} role="menu" aria-label="Escolher reação">
          {REACTION_KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              role="menuitem"
              title={REACTION_LABELS[kind]}
              aria-label={REACTION_LABELS[kind]}
              className={`reaction-option${pulse === kind ? " selected" : ""}`}
              disabled={pending}
              onClick={() => send(kind)}
            >
              {REACTION_EMOJI[kind]}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className={`action reaction-trigger${current ? " on" : ""}`}
        aria-label={label}
        aria-pressed={Boolean(current)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        title="Toque para gostar; mantenha premido brevemente para escolher uma reação"
        disabled={pending}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onPointerDown={startPress}
        onPointerMove={movePress}
        onPointerUp={finishPress}
        onPointerCancel={cancelPress}
        onContextMenu={(event) => event.preventDefault()}
      >
        <span aria-hidden="true">{emoji}</span> {label}
      </button>
    </div>
  );
}
