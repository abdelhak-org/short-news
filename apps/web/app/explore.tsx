import { type FeedPage, requestFeedPage } from "@short-news/api-client";
import { topicSchema } from "@short-news/contracts";
import type { Metadata } from "next";

import { notFound } from "next/navigation";
import { connection } from "next/server";
import { dictionary, localeFor } from "../lib/dictionaries";
import { apiOrigin, siteOrigin } from "../lib/origins";
import { publicMetadata } from "../lib/seo";
import { ExploreFeed } from "./ExploreFeed";
import { StructuredData } from "./StructuredData";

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
  const { locale, path, t, title, topic } = await context(params);
  return publicMetadata({
    locale,
    path,
    brand: t.brand,
    title: topic
      ? t.web.topicTitle.replace("{topic}", title)
      : t.web.exploreTitle,
    description: topic
      ? t.web.topicDescription.replace("{topic}", title)
      : t.web.description,
  });
}
export async function Explore({ params }: Props) {
  const { topic, title, locale, path } = await context(params);
  // Keep the first batch visible in the initial document without client scripts.
  await connection();
  let feed: FeedPage | null;
  try {
    feed = await requestFeedPage(
      apiOrigin,
      topic ? [topic] : [],
      AbortSignal.timeout(8000),
    );
  } catch {
    feed = null;
  }
  const items = feed?.feed.filter((story) => !story.sample) ?? [];
  return (
    <>
      {items.length > 0 && (
        <StructuredData
          data={{
            "@type": "CollectionPage",
            name: title,
            inLanguage: locale,
            url: new URL(`/${locale}${path}`, siteOrigin).href,
            mainEntity: {
              "@type": "ItemList",
              itemListElement: items.map((story, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: story.text[locale][0],
                url: new URL(`/${locale}/story/${story.id}`, siteOrigin).href,
              })),
            },
          }}
        />
      )}
      <ExploreFeed initial={feed} at={Date.now()} topic={topic} title={title} />
    </>
  );
}
