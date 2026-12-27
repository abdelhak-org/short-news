"use client";
import type { Feed, Story, Topic } from "@short-news/contracts";
import Image from "next/image";
import { useEffect, useState } from "react";
import s from "./reader.module.css";
import { useReader } from "./Shell";

function Actions({ story }: { story: Story }) {
  const { t, saved, toggle, ready, locale } = useReader();
  const [share, setShare] = useState<"copied" | "manual" | null>(null);
  const marked = saved.some((item) => item.id === story.id);
  async function send() {
    if (navigator.share) {
      try {
        await navigator.share({ title: story.text[locale][0], url: story.url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
      }
    }
    try {
      await navigator.clipboard.writeText(story.url);
      setShare("copied");
    } catch {
      setShare("manual");
    }
  }
  return (
    <div className={s.actions}>
      <button
        type="button"
        disabled={!ready}
        aria-pressed={marked}
        onClick={() => toggle(story)}
      >
        <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true">
          <path
            d="M2 2h12v14l-6-4-6 4Z"
            stroke="currentColor"
            strokeWidth="1.6"
            fill={marked ? "currentColor" : "none"}
          />
        </svg>
        {marked ? t.remove : t.save}
      </button>
      <button type="button" onClick={send}>
        {t.share}
      </button>
      {share === "copied" && <span role="status">{t.web.copied}</span>}
      {share === "manual" && (
        <input
          aria-label={t.web.copy}
          readOnly
          value={story.url}
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  );
}
const covers: Record<string, string> = {
  "paris-2024": "paris",
  "showcase-2024": "gaming",
  "ai-act-2024": "ai",
  "ev-2024": "ev",
  "webb-2022": "webb",
};

export function Stories({
  feed,
  title,
  topic,
}: {
  feed: Feed;
  title: string;
  topic?: Topic;
}) {
  const { locale, t } = useReader();
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);
  return (
    <div className={s.grid}>
      <section aria-label={title}>
        {feed.map((story, i) => {
          const [headline, summary] = story.text[locale];
          const cover =
            story.sample && covers[story.id]
              ? `/archive/${covers[story.id]}.png`
              : story.imageUrl;
          return (
            <article
              id={story.id}
              tabIndex={-1}
              key={story.id}
              className={s.story}
            >
              {cover && (
                <Image
                  onError={(e) => {
                    e.currentTarget.hidden = true;
                  }}
                  className={s.cover}
                  src={cover}
                  unoptimized
                  loading={i === 0 ? "eager" : "lazy"}
                  width={1200}
                  height={500}
                  alt=""
                />
              )}
              <div className={s.meta}>
                <strong>{t.topics[topic ?? story.topics[0]]}</strong>
                <time dateTime={story.date}>
                  {date.format(new Date(story.date))}
                </time>
                {story.sample && <span>{t.sample}</span>}
              </div>
              <h2>{headline}</h2>
              <p>{summary}</p>
              <Actions story={story} />{" "}
              <footer>
                <bdi>{story.publisher}</bdi>
                <a
                  className={s.sourceLink}
                  href={story.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t.source}
                </a>
              </footer>
              <nav className={s.steps}>
                {i > 0 && <a href={`#${feed[i - 1].id}`}>{t.web.previous} ↑</a>}
                {i < feed.length - 1 && (
                  <a href={`#${feed[i + 1].id}`}>{t.next}</a>
                )}
              </nav>
            </article>
          );
        })}
      </section>
      <aside className={s.index}>
        <h2>{t.web.index}</h2>
        {feed.map((story, i) => (
          <a className={s.storyLink} key={story.id} href={`#${story.id}`}>
            <span>{String(i + 1).padStart(2, "0")}</span>
            <div>
              <small>{t.topics[story.topics[0]]}</small>
              {story.text[locale][0]}
            </div>
          </a>
        ))}
      </aside>
    </div>
  );
}
