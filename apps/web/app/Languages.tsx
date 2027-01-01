"use client";
import { type Language, languages } from "@short-news/contracts";
import { useEffect } from "react";

import s from "./reader.module.css";

const labels = { en: "EN", de: "DE", ar: "العربية" };
export function Languages({
  locale,
  path,
  label,
}: {
  locale: Language;
  path: string;
  label: string;
}) {
  useEffect(() => {
    // biome-ignore lint/suspicious/noDocumentCookie: Persist only the validated locale, including on browsers without Cookie Store.
    document.cookie = `locale=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
  }, [locale]);
  return (
    <nav className={s.languages} dir="ltr" aria-label={label}>
      {languages.map((lang) => (
        <a
          className={s.languageLink}
          key={lang}
          lang={lang}
          href={`/${lang}${path}`}
          aria-current={lang === locale ? "page" : undefined}
          onClick={(event) => {
            const current = Array.from(
              document.querySelectorAll("article[id]"),
            ).find(
              (article) =>
                article.getBoundingClientRect().bottom > window.innerHeight / 3,
            );
            event.currentTarget.hash =
              window.scrollY > 0 && current ? current.id : window.location.hash;
          }}
        >
          {labels[lang]}
        </a>
      ))}
    </nav>
  );
}
