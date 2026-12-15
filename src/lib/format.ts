// Formatação em português de Angola, com horas sempre no fuso de Luanda.
const dateFormat = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Luanda",
});
const compactDateFormat = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "short",
  timeZone: "Africa/Luanda",
});
const timeFormat = new Intl.DateTimeFormat("pt-PT", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Luanda",
});

export function timeAgo(date: Date, now: Date = new Date()): string {
  const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
  if (seconds < 60) return "agora";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `há ${days} d`;
  return dateFormat.format(date);
}

export function formatPostTime(date: Date): string {
  return `${compactDateFormat.format(date)} · ${timeFormat.format(date)}`;
}

export function formatWhen(date: Date): string {
  return `${dateFormat.format(date)} às ${timeFormat.format(date)}`;
}

export function formatCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(".0", "")} M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(".0", "")} mil`;
  return String(value);
}
