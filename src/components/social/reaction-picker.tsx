"use client";
import { useEffect, useState } from "react";

export const REACTIONS = [
  { value: "like", label: "Gostei", emoji: "👍" },
  { value: "love", label: "Adoro", emoji: "❤️" },
  { value: "care", label: "Apoio", emoji: "🤗" },
  { value: "haha", label: "Haha", emoji: "😆" },
  { value: "wow", label: "Uau", emoji: "😮" },
  { value: "sad", label: "Triste", emoji: "😢" },
  { value: "angry", label: "Irritado", emoji: "😠" },
] as const;
export type ReactionKind = typeof REACTIONS[number]["value"];
export type Anchor = { top: number; bottom: number; left: number };

type Props = { open: boolean; anchor: Anchor | null; selected: string | null; onSelect: (value: ReactionKind) => void; onClose: () => void };

export default function ReactionPicker({ open, anchor, selected, onSelect, onClose }: Props) {
  const [position, setPosition] = useState({ top: 0, left: 8 });
  useEffect(() => {
    if (!open || !anchor) return;
    const place = () => {
      const width = Math.min(276, window.innerWidth - 16);
      const height = 78;
      const left = Math.max(8, Math.min(anchor.left, window.innerWidth - width - 8));
      const top = anchor.top - height - 10 >= 8
        ? anchor.top - height - 10
        : Math.min(anchor.bottom + 10, window.innerHeight - height - 8);
      setPosition({ top: Math.max(8, top), left });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, anchor]);
  if (!open) return null;
  return <>
    <button className="cl-reaction-backdrop" type="button" aria-label="Fechar selector" onClick={onClose} />
    <div className="cl-reaction-picker" style={{ top: position.top, left: position.left }} role="group" aria-label="Escolher reacção">
      {REACTIONS.map(item => <button key={item.value} type="button" title={item.label} aria-label={item.label} aria-pressed={selected === item.value}
        className={selected === item.value ? "is-active" : ""} onClick={() => { onSelect(item.value); onClose(); }}>
        <span className="cl-reaction-emoji">{item.emoji}</span><small>{item.label}</small>
      </button>)}
    </div>
  </>;
}
