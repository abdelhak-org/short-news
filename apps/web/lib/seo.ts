import { type Language, languages } from "@short-news/contracts";
import type { Metadata } from "next";
import { siteOrigin } from "./origins";

export function localizedUrls(path: string) {
  return Object.fromEntries(
    languages.map((lang) => [
      lang,
      new URL(`/${lang}${path}`, siteOrigin).href,
    ]),
  );
}

export function publicMetadata({
  locale,
  path,
  title,
  description,
  brand,
  imageUrl,
  article,
}: {
  locale: Language;
  path: string;
  title: string;
  description: string;
  brand: string;
  imageUrl?: string;
  article?: boolean;
}): Metadata {
  const versions = localizedUrls(path);
  const url = versions[locale];
  const image = imageUrl
    ? { url: imageUrl, alt: title }
    : {
        url: new URL("/icons/icon-512.png", siteOrigin).href,
        width: 512,
        height: 512,
        alt: brand,
      };
  const pageTitle = `${title} · ${brand}`;
  return {
    metadataBase: siteOrigin,
    title: pageTitle,
    description,
    alternates: { canonical: url, languages: versions },
    openGraph: {
      type: article ? "article" : "website",
      url,
      title: pageTitle,
      description,
      siteName: brand,
      images: [image],
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title: pageTitle,
      description,
      images: [image],
    },
  };
}
