import assert from "node:assert/strict";
import { requestFeed } from "@short-news/api-client";
import { languages, topics } from "@short-news/contracts";
import { apiOrigin, siteOrigin } from "./lib/origins.ts";

const site = siteOrigin.origin;
const robots = await (await fetch(`${site}/robots.txt`)).text();
assert.ok(robots.includes(`Sitemap: ${site}/sitemap.xml`));
const sitemap = await (await fetch(`${site}/sitemap.xml`)).text();
const indexed = new Set(
  [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]),
);
const ids: string[] = await (await fetch(`${apiOrigin}/story-ids`)).json();
assert.equal(indexed.size, languages.length * (topics.length + 1 + ids.length));
for (const id of ids) {
  for (const locale of languages)
    assert.ok(indexed.has(`${site}/${locale}/story/${id}`));
}
if (ids.length) {
  const story = await (await fetch(`${apiOrigin}/stories/${ids[0]}`)).json();
  for (const locale of languages) {
    const path = `/story/${story.id}`;
    const url = `${site}/${locale}${path}`;
    const response = await fetch(url);
    assert.equal(response.status, 200, url);
    const html = await response.text();
    assert.ok(html.includes(`rel="canonical" href="${url}"`), url);
    assert.ok(html.includes('property="og:type" content="article"'), url);
    assert.doesNotMatch(html, /name="robots" content="noindex/);
    for (const lang of languages)
      assert.ok(
        html.includes(`hrefLang="${lang}" href="${site}/${lang}${path}"`),
        url,
      );
    const json = html.match(
      /<script type="application\/ld\+json">(.*?)<\/script>/s,
    )?.[1];
    assert.ok(json, url);
    const [article, crumbs] = JSON.parse(json)["@graph"];
    assert.equal(article.headline, story.text[locale][0]);
    assert.equal(article.articleBody, story.text[locale][1]);
    assert.equal(article.isBasedOn.url, story.url);
    assert.equal(crumbs.itemListElement.at(-1).item, url);
  }
}
assert.equal((await fetch(`${site}/ar/story/invalid_id`)).status, 404);
for (const topic of [undefined, ...topics]) {
  const args = topic ? [topic] : [];
  const native = await requestFeed(apiOrigin, args);
  assert.deepEqual(await requestFeed(`${site}/api`, args), native);
  for (const locale of languages) {
    const path = `/${locale}/explore${topic ? `/${topic}` : ""}`;
    const res = await fetch(site + path);
    const html = await res.text();
    assert.ok(html.includes('aria-controls="install-help"'), path);
    assert.equal(res.status, 200, path);
    assert.ok(
      html.includes(
        `lang="${locale}" dir="${locale === "ar" ? "rtl" : "ltr"}"`,
      ),
      path,
    );
    assert.ok(html.includes(`rel="canonical" href="${site}${path}"`), path);
    assert.ok(indexed.has(site + path), path);
    const published = native.filter((story) => !story.sample);
    if (published.length) {
      const json = html.match(
        /<script type="application\/ld\+json">(.*?)<\/script>/s,
      )?.[1];
      assert.ok(json, path);
      const collection = JSON.parse(json);
      assert.equal(collection["@type"], "CollectionPage");
      assert.deepEqual(
        collection.mainEntity.itemListElement.map(
          (item: { url: string }) => item.url,
        ),
        published.map((story) => `${site}/${locale}/story/${story.id}`),
      );
    }
    for (const story of native)
      if (!story.sample)
        assert.ok(html.includes(`href="/${locale}/story/${story.id}"`), path);
    assert.ok(
      html.includes(`property="og:url" content="${site}${path}"`),
      path,
    );
    assert.ok(
      html.includes(`property="og:image" content="${site}/icons/icon-512.png"`),
      path,
    );
    assert.ok(html.includes('name="twitter:card" content="summary"'), path);
    assert.deepEqual(
      [...html.matchAll(/<article id="([^"]+)"/g)].map((m) => m[1]),
      native.map((s) => s.id),
      path,
    );
  }
}
for (const locale of languages) {
  for (const suffix of ["", "/saved", "/settings"]) {
    const path = `/${locale}${suffix}`;
    const response = await fetch(site + path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.ok(
      html.includes('rel="manifest" href="/manifest.webmanifest"'),
      path,
    );
    assert.ok(html.includes('aria-controls="install-help"'), path);
    assert.match(html, /name="robots" content="noindex/, path);
    assert.ok(html.includes(`href="${path}" aria-current="page"`), path);
  }
}
for (const path of ["/en/explore/invalid", "/fr/explore"])
  assert.equal((await fetch(site + path)).status, 404);
assert.equal((await fetch(`${site}/api/feed?topics=invalid`)).status, 400);
const home = await fetch(site, {
  headers: { "accept-language": "de", cookie: "locale=ar" },
});
assert.equal(new URL(home.url).pathname, "/ar");
console.log(
  "Localized pages, language redirect, API parity and invalid routes passed.",
);

const manifestResponse = await fetch(`${site}/manifest.webmanifest`);
assert.equal(manifestResponse.status, 200);
const manifest = await manifestResponse.json();
assert.equal(manifest.scope, "/");
for (const size of [192, 512]) {
  const icon = manifest.icons.find(
    (item: { sizes: string; purpose?: string }) =>
      item.sizes === `${size}x${size}` && !item.purpose,
  );
  assert.ok(icon, `Missing ${size}px app icon`);
  const response = await fetch(site + icon.src);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^image\/png/);
  const png = Buffer.from(await response.arrayBuffer());
  assert.equal(png.readUInt32BE(16), size);
  assert.equal(png.readUInt32BE(20), size);
}
assert.equal(manifest.start_url, "/");
assert.equal(manifest.display, "standalone");
assert.ok(
  manifest.icons.some(
    (icon: { purpose?: string }) => icon.purpose === "maskable",
  ),
);
const worker = await fetch(`${site}/sw.js`);
assert.equal(worker.status, 200);
assert.match(worker.headers.get("cache-control") ?? "", /no-cache/);
const assets: string[] = JSON.parse(
  (await worker.text()).match(/^const ASSETS=(.*);$/m)?.[1] ?? "[]",
);
assert.ok(assets.includes("/offline"));
for (const icon of manifest.icons) assert.ok(assets.includes(icon.src));
const offline = await fetch(`${site}/offline`);
assert.equal(offline.status, 200);
const html = await offline.text();
const chunks = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)]
  .map((match) => match[1].replaceAll("&amp;", "&"))
  .filter((path) => /\.(js|css)$/.test(new URL(path, site).pathname));
for (const ext of [".js", ".css"])
  assert.ok(chunks.some((path) => new URL(path, site).pathname.endsWith(ext)));
for (const path of new Set([...assets, ...chunks])) {
  assert.match(
    path,
    /^\/(offline$|manifest\.webmanifest$|icons\/|_next\/static\/)/,
  );
  const response = await fetch(site + path);
  assert.equal(response.status, 200, path);
  await response.body?.cancel();
}
console.log("Production worker, manifest and offline assets passed.");
