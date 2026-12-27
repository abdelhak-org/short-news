import { readFile, writeFile } from "node:fs/promises";

// Only ship the static reader and its own production dependencies.
const html = await readFile(".next/server/app/offline.html", "utf8");
const id = (await readFile(".next/BUILD_ID", "utf8")).trim();
const assets = new Set([
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable.png",
  "/icons/apple-touch-icon.png",
]);
for (const [, url] of html.matchAll(
  /(?:src|href)="(\/_next\/static\/[^"]+\.(?:css|js))"/g,
))
  assets.add(url);
if (
  ![...assets].some((url) => url.endsWith(".js")) ||
  ![...assets].some((url) => url.endsWith(".css"))
)
  throw Error("Missing offline reader assets");
const worker = await readFile("pwa/worker.js", "utf8");
await writeFile(
  "public/sw.js",
  `const CACHE=${JSON.stringify(`short-news-shell-${id}`)};\nconst ASSETS=${JSON.stringify([...assets])};\n${worker}`,
);
