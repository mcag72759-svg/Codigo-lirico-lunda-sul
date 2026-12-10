"use client";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { Bookmark, MessageCircle, Share2 } from "lucide-react";
import { setPostBookmarkAction, setPostReactionAction } from "@/lib/actions/post-actions";
import ReactionPicker, { REACTIONS, type Anchor, type ReactionKind } from "./reaction-picker";

type SummaryItem = { reaction: string; count: number };
type State = { reaction: string | null; count: number; summary: SummaryItem[]; saved: boolean };
type Person = { actorId: string; reaction: string; stageName: string; photoUrl: string };
type Props = { postId: string; reaction: string | null; count: number; summary?: SummaryItem[]; commentCount?: number; saved?: boolean; disabled?: boolean; onComment: () => void; onShare: () => void; onSavedChange?: (saved: boolean) => void };

function optimisticReaction(state: State, reaction: string | null): State {
  if (state.reaction === reaction) return state;
  const delta = !state.reaction && reaction ? 1 : state.reaction && !reaction ? -1 : 0;
  const counts = new Map(state.summary.map(item => [item.reaction, item.count]));
  if (state.reaction) counts.set(state.reaction, Math.max(0, (counts.get(state.reaction) ?? 0) - 1));
  if (reaction) counts.set(reaction, (counts.get(reaction) ?? 0) + 1);
  return { ...state, reaction, count: Math.max(0, state.count + delta), summary: [...counts].filter(([, n]) => n > 0).map(([r, n]) => ({ reaction: r, count: n })) };
}

export default function ReactionBar({ postId, reaction, count, summary = [], commentCount = 0, saved = false, disabled = false, onComment, onShare, onSavedChange }: Props) {
  const [base, setBase] = useState<State>({ reaction, count, summary, saved });
  const [state, setOptimistic] = useOptimistic(base, (current: State, action: { reaction?: string | null; saved?: boolean }) =>
    "saved" in action ? { ...current, saved: Boolean(action.saved) } : optimisticReaction(current, action.reaction ?? null));
  const [pending, startTransition] = useTransition();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [peopleOpen, setPeopleOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hover = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);

  function showPicker() {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) { setAnchor({ top: rect.top, bottom: rect.bottom, left: rect.left }); setPickerOpen(true); }
  }
  function react(next: string | null) {
    if (disabled || pending) return;
    startTransition(async () => {
      setOptimistic({ reaction: next });
      try {
        const result = await setPostReactionAction(postId, next as ReactionKind | null);
        setBase(current => ({ ...current, reaction: result.reaction, count: result.reactionCount, summary: result.reactionSummary }));
        setNotice("");
      } catch (error) { setNotice(error instanceof Error ? error.message : "Não foi possível guardar a reacção."); }
    });
    if (typeof navigator !== "undefined") navigator.vibrate?.(12);
  }
  function onHoldStart() {
    held.current = false;
    hold.current = setTimeout(() => { held.current = true; showPicker(); }, 430);
  }
  function onHoldEnd() {
    if (hold.current) clearTimeout(hold.current);
    hold.current = null;
  }
  function save() {
    if (disabled || pending) return;
    const next = !state.saved;
    startTransition(async () => {
      setOptimistic({ saved: next });
      try { await setPostBookmarkAction(postId, next); setBase(current => ({ ...current, saved: next })); onSavedChange?.(next); setNotice(""); }
      catch (error) { setNotice(error instanceof Error ? error.message : "Não foi possível guardar."); }
    });
  }
  async function loadPeople() {
    setPeopleOpen(true);
    if (people !== null) return;
    try {
      const response = await fetch("/api/community/react?postId=" + encodeURIComponent(postId), { cache: "no-store", credentials: "same-origin" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível carregar as reacções.");
      setPeople(data.people || []);
    } catch (error) { setPeople([]); setNotice(error instanceof Error ? error.message : "Falha ao carregar reacções."); }
  }
  const grouped = REACTIONS.map(item => ({ ...item, people: (people || []).filter(person => person.reaction === item.value) })).filter(item => item.people.length);

  return <div className="cl-reaction-area">
    <div className="cl-engagement-summary">
      <button className="cl-reaction-summary" type="button" onClick={() => void loadPeople()} disabled={state.count === 0} aria-label={state.count + " reacções; ver lista"}>
        <span className="cl-summary-emojis">{state.summary.slice(0, 3).map(item => <span key={item.reaction}>{REACTIONS.find(r => r.value === item.reaction)?.emoji || "👍"}</span>)}</span>
        <span>{state.count}</span>
      </button>
      <button type="button" className="cl-comments-count" onClick={onComment}>{commentCount} comentários</button>
    </div>
    <div className="cl-post-action-tray">
      <div className="cl-reaction-wrap" onMouseEnter={() => { hover.current = setTimeout(showPicker, 450); }} onMouseLeave={() => { if (hover.current) clearTimeout(hover.current); }}>
        <button ref={buttonRef} type="button" className={"cl-action-button cl-react-button" + (state.reaction ? " is-active" : "")}
          aria-label="Reagir" aria-pressed={Boolean(state.reaction)} disabled={disabled || pending}
          onPointerDown={onHoldStart} onPointerUp={onHoldEnd} onPointerLeave={onHoldEnd}
          onContextMenu={event => { event.preventDefault(); onHoldEnd(); showPicker(); }}
          onClick={() => { if (held.current) { held.current = false; return; } react(state.reaction ? null : "like"); }}>
          <span className="cl-reaction-emoji">{REACTIONS.find(r => r.value === state.reaction)?.emoji || "👍"}</span>
        </button>
        <ReactionPicker open={pickerOpen} anchor={anchor} selected={state.reaction} onSelect={value => react(state.reaction === value ? null : value)} onClose={() => setPickerOpen(false)} />
      </div>
      <button type="button" className="cl-action-button" aria-label="Comentar" onClick={onComment}><MessageCircle size={21} /></button>
      <button type="button" className="cl-action-button" aria-label="Partilhar" onClick={onShare}><Share2 size={21} /></button>
      <button type="button" className={"cl-action-button" + (state.saved ? " is-active" : "")} aria-label={state.saved ? "Remover dos guardados" : "Guardar publicação"} aria-pressed={state.saved} disabled={disabled || pending} onClick={save}><Bookmark size={21} fill={state.saved ? "currentColor" : "none"} /></button>
    </div>
    {peopleOpen && <div className="cl-reaction-list-layer" role="dialog" aria-label="Pessoas que reagiram">
      <button className="cl-reaction-list-backdrop" type="button" aria-label="Fechar" onClick={() => setPeopleOpen(false)} />
      <section className="cl-reaction-list"><header><strong>Reacções</strong><button type="button" onClick={() => setPeopleOpen(false)} aria-label="Fechar">×</button></header>
        {people === null ? <p>A carregar…</p> : !grouped.length ? <p>Ainda não há reacções.</p> : grouped.map(group => <div key={group.value} className="cl-reaction-group">
          <h3><span className="cl-reaction-emoji">{group.emoji}</span> {group.label} <small>{group.people.length}</small></h3>
          {group.people.map(person => <div className="cl-reaction-person" key={person.actorId}><span className="cl-reaction-person-avatar">{person.photoUrl ? <img src={person.photoUrl} alt="" loading="lazy" /> : person.stageName.slice(0, 1)}</span><span>{person.stageName}</span></div>)}
        </div>)}
      </section>
    </div>}
    {notice && <p className="cl-post-notice" role="status">{notice}</p>}
  </div>;
}
