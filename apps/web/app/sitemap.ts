import { languages, storySchema, topics } from "@short-news/contracts";
import type { MetadataRoute } from "next";
import { apiOrigin } from "../lib/origins";
import { localizedUrls } from "../lib/seo";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const response = await fetch(`${apiOrigin}/story-ids`, {
    signal: AbortSignal.timeout(10000),
    next: { revalidate: 300 },
  });
  if (!response.ok) throw Error("Unable to load story URLs");
  const ids = storySchema.shape.id.array().parse(await response.json());
  return [
    "/explore",
    ...topics.map((t) => `/explore/${t}`),
    ...ids.map((id) => `/story/${id}`),
  ].flatMap((path) => {
    const versions = localizedUrls(path);
    return languages.map((lang) => ({
      url: versions[lang],
      alternates: { languages: versions },
    }));
  });
}
