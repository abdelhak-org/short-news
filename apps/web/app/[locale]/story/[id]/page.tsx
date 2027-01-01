import { storySchema } from "@short-news/contracts";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { dictionary, localeFor } from "../../../../lib/dictionaries";
import { apiOrigin, siteOrigin } from "../../../../lib/origins";
import { localizedUrls, publicMetadata } from "../../../../lib/seo";
import { ReadingTime } from "../../../ReadingTools";
import s from "../../../reader.module.css";
import { SourceLink } from "../../../SourceLink";
import { Actions } from "../../../Stories";
import { StructuredData } from "../../../StructuredData";

type Props = { params: Promise<{ locale: string; id: string }> };

const load = cache(async (raw: string, id: string) => {
  const locale = localeFor(raw);
  if (!storySchema.shape.id.safeParse(id).success) notFound();
  const response = await fetch(`${apiOrigin}/stories/${id}`, {
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  if (response.status === 404) notFound();
  if (!response.ok) throw Error("Story unavailable");
  const story = storySchema.parse(await response.json());
  if (story.sample || story.id !== id) notFound();
  const [headline, summary] = story.text[locale];
  return {
    locale,
    story,
    headline,
    summary,
    path: `/story/${id}`,
    t: await dictionary(locale),
  };
});

export async function generateMetadata({ params }: Props) {
  const raw = await params;
  const { locale, story, headline, summary, path, t } = await load(
    raw.locale,
    raw.id,
  );
  const description =
    summary.length > 160
      ? `${summary.slice(0, 157).replace(/\s+\S*$/u, "")}…`
      : summary;
  return publicMetadata({
    locale,
    path,
    title: headline,
    description,
    brand: t.brand,
    article: true,
    imageUrl: story.imageUrl,
  });
}

export default async function Page({ params }: Props) {
  const raw = await params;
  const { locale, story, headline, summary, path, t } = await load(
    raw.locale,
    raw.id,
  );
  const topic = story.topics[0];
  const url = localizedUrls(path)[locale];
  const topicUrl = `/${locale}/explore/${topic}`;
  const published = new Date(story.date);
  return (
    <main className={`${s.page} ${s.detail}`} id="main-content" tabIndex={-1}>
      <StructuredData
        data={{
          "@graph": [
            {
              "@type": "Article",
              mainEntityOfPage: url,
              url,
              inLanguage: locale,
              headline,
              articleBody: summary,
              articleSection: t.topics[topic],
              image: story.imageUrl,
              publisher: { "@type": "Organization", name: t.brand },
              isBasedOn: {
                "@type": "NewsArticle",
                url: story.url,
                datePublished: published.toISOString(),
                publisher: { "@type": "Organization", name: story.publisher },
              },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: t.explore,
                  item: new URL(`/${locale}/explore`, siteOrigin).href,
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: t.topics[topic],
                  item: new URL(topicUrl, siteOrigin).href,
                },
                { "@type": "ListItem", position: 3, name: headline, item: url },
              ],
            },
          ],
        }}
      />
      <nav className={s.trail} aria-label={t.web.navigation}>
        <Link href={`/${locale}/explore`}>{t.explore}</Link>
        <span aria-hidden="true">/</span>
        <Link href={topicUrl}>{t.topics[topic]}</Link>
      </nav>
      <article className={s.story} id={story.id}>
        <div className={s.meta}>
          <strong>{t.topics[topic]}</strong>
          <time dateTime={published.toISOString()}>
            {published.toLocaleDateString(locale, {
              dateStyle: "medium",
              timeZone: "UTC",
              numberingSystem: "latn",
            })}
          </time>
          <ReadingTime text={`${headline} ${summary}`} locale={locale} />
        </div>
        <h1>{headline}</h1>
        {story.imageUrl && (
          <Image
            className={s.cover}
            src={story.imageUrl}
            width={1200}
            height={500}
            unoptimized
            loading="eager"
            alt=""
          />
        )}
        <p>{summary}</p>
        <Actions story={story} />
        <footer>
          <bdi>{story.publisher}</bdi>
          <SourceLink url={story.url} label={t.web.source} />
        </footer>
      </article>
      <Link className={s.noticeLink} href={topicUrl}>
        {t.web.related} · {t.topics[topic]}
      </Link>
    </main>
  );
}
