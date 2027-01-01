import { z } from "zod";
export const topics = [
  "world",
  "politics",
  "business",
  "tech",
  "ai",
  "sports",
  "science",
  "health",
  "entertainment",
  "gaming",
  "cars",
  "environment",
] as const;
export function isHttps(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 2048 &&
    /^https:\/\/[a-z0-9.-]+(\/[^\s\\]*)?$/i.test(value)
  );
}
export const languages = ["en", "de", "ar"] as const;
export const topicSchema = z.enum(topics);
export const languageSchema = z.enum(languages);
export type Topic = z.infer<typeof topicSchema>;
export type Language = z.infer<typeof languageSchema>;

const https = z.string().refine(isHttps);
const nonBlank = z.string().refine((value) => value.trim().length > 0);
const translation = z.tuple([
  nonBlank.max(180),
  nonBlank.max(2000).refine((value) => {
    const words = value.trim().split(/\s+/).length;
    return words >= 40 && words <= 70;
  }),
]);
export const storySchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,80}$/),
  sample: z.boolean().optional(),
  imageUrl: https.optional(),
  topics: z.array(topicSchema).min(1).max(topics.length),
  date: z.string().refine((value) => Number.isFinite(Date.parse(value))),
  publisher: nonBlank.max(120),
  url: https,
  text: z.object({ en: translation, de: translation, ar: translation }),
});
export type Story = z.infer<typeof storySchema>;
export const feedSize = 30;
export const feedSchema = z
  .array(storySchema)
  .max(feedSize)
  .refine(
    (items) => new Set(items.map((item) => item.id)).size === items.length,
    "Duplicate story ID",
  );
export type Feed = z.infer<typeof feedSchema>;
export function isStory(value: unknown): value is Story {
  return storySchema.safeParse(value).success;
}
