const HASHTAG_PATTERN = /(^|[^\p{L}\p{N}_])#([\p{L}\p{M}\p{N}_]{2,48})/gu;

export function normalizeHashtag(value: string): string {
  return value
    .replace(/^#+/, "")
    .normalize("NFC")
    .toLocaleLowerCase("pt-AO")
    .trim();
}

export function extractHashtags(value: string): string[] {
  const found = new Set<string>();
  for (const match of value.matchAll(HASHTAG_PATTERN)) {
    const tag = normalizeHashtag(match[2] ?? "");
    if (tag.length >= 2 && tag.length <= 48) found.add(tag);
  }
  return [...found];
}

export function isValidHashtag(value: string): boolean {
  const tag = normalizeHashtag(value);
  return /^[\p{L}\p{N}][\p{L}\p{M}\p{N}_]{1,47}$/u.test(tag);
}
