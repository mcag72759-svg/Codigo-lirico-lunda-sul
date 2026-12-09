"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { normalizeHashtag } from "@/lib/hashtags";

const HASHTAG_PATTERN = /(^|[^\p{L}\p{N}_])#([\p{L}\p{M}\p{N}_]{2,48})/gu;

export default function HashtagText({ text, className }: { text: string; className?: string }) {
  if (!text) return null;
  const parts: ReactNode[] = [];
  let cursor = 0;
  let index = 0;

  for (const match of text.matchAll(HASHTAG_PATTERN)) {
    const value = match[2] ?? "";
    const start = (match.index ?? 0) + (match[1]?.length ?? 0);
    const end = (match.index ?? 0) + match[0].length;
    if (start < cursor || !value) continue;
    if (start > cursor) parts.push(text.slice(cursor, start));
    const tag = normalizeHashtag(value);
    parts.push(
      <Link
        key={index++}
        className="cl-hashtag-link"
        href={"/hashtags/" + encodeURIComponent(tag)}
        aria-label={"Pesquisar o tema " + value}
        onClick={event => event.stopPropagation()}
      >
        #{value}
      </Link>,
    );
    cursor = end;
  }

  if (cursor === 0) return <span className={className}>{text}</span>;
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <span className={className}>{parts}</span>;
}
