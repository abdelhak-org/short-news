import { type Language, languageSchema } from "@short-news/contracts";
import { notFound } from "next/navigation";
import { web } from "./web-copy";

export function localeFor(raw: string) {
  const result = languageSchema.safeParse(raw);
  if (!result.success) notFound();
  return result.data;
}

const dictionaries = {
  en: () => import("@short-news/i18n/en"),
  de: () => import("@short-news/i18n/de"),
  ar: () => import("@short-news/i18n/ar"),
};
export async function dictionary(locale: Language) {
  return { ...(await dictionaries[locale]()).default, web: web[locale] };
}

export type Messages = Awaited<ReturnType<typeof dictionary>>;
