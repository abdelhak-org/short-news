import type { Language } from "@short-news/contracts";

const formats = new Map<string, Intl.NumberFormat>();

export function readingTime(text: string, locale: Language) {
  const words = text.trim().split(/\s+/u).filter(Boolean).length;
  // Estimate at 200 words per minute, rounded up to five seconds.
  const seconds = Math.max(5, Math.ceil((words * 60) / 200 / 5) * 5);
  const unit = seconds < 60 ? "second" : "minute";
  const key = `${locale}-${unit}`;
  let formatter = formats.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      style: "unit",
      unit,
      unitDisplay: "short",
      numberingSystem: "latn",
    });
    formats.set(key, formatter);
  }
  return formatter.format(seconds < 60 ? seconds : Math.ceil(seconds / 60));
}

export function parsePosition(raw: string | null) {
  if (!raw) return;
  try {
    const { id, offset } = JSON.parse(raw);
    if (
      typeof id === "string" &&
      typeof offset === "number" &&
      offset >= -1 &&
      offset <= 1
    )
      return { id, offset };
  } catch {
    return;
  }
}
