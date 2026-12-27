import { type Language, languageSchema } from "@short-news/contracts";
export function preferredLanguage(cookie?: string, header = ""): Language {
  const saved = languageSchema.safeParse(cookie);
  if (saved.success) return saved.data;
  const entries = header
    .split(",")
    .map((entry) => {
      const [tag, q = "1"] = entry
        .trim()
        .toLowerCase()
        .split(/\s*;\s*q=/);
      return { locale: tag.split("-")[0], quality: Number(q) };
    })
    .filter(({ quality }) => quality > 0 && quality <= 1)
    .sort((a, b) => b.quality - a.quality);
  for (const { locale } of entries) {
    const result = languageSchema.safeParse(locale);
    if (result.success) return result.data;
  }
  return "en";
}
