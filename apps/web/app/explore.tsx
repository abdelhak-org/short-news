import { requestFeed } from "@short-news/api-client";
import { type Feed, languages, topicSchema } from "@short-news/contracts";
import type { Metadata } from "next";

import { notFound } from "next/navigation";
import { connection } from "next/server";
import { dictionary, localeFor } from "../lib/dictionaries";
import { apiOrigin, siteOrigin } from "../lib/origins";

import { ExploreFeed } from "./ExploreFeed";

type Props = { params: Promise<{ locale: string; topic?: string }> };
async function context(params: Props["params"]) {
  const raw = await params;
  const locale = localeFor(raw.locale);
  const parsed = topicSchema.optional().safeParse(raw.topic);
  if (!parsed.success) notFound();
  const topic = parsed.data;
  const path = topic ? `/explore/${topic}` : "/explore";
  const t = await dictionary(locale);
  return { locale, topic, t, path, title: topic ? t.topics[topic] : t.explore };
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, path, t, title } = await context(params);
  return {
    metadataBase: siteOrigin,
    title: `${title} | ${t.brand}`,
    description: t.web.description,
    alternates: {
      canonical: `/${locale}${path}`,
      languages: Object.fromEntries(
        languages.map((lang) => [lang, `/${lang}${path}`]),
      ),
    },
  };
}
export async function Explore({ params }: Props) {
  const { topic, path, title } = await context(params);
  await connection();
  let feed: Feed | null;
  try {
    feed = await requestFeed(
      apiOrigin,
      topic ? [topic] : [],
      AbortSignal.timeout(8000),
    );
  } catch {
    feed = null;
  }
  return (
    <ExploreFeed
      initial={feed}
      at={Date.now()}
      topic={topic}
      title={title}
      path={path}
    />
  );
}
