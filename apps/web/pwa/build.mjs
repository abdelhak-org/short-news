import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { validateDeployment } from "../lib/deployment.ts";

if (process.env.VERCEL === "1") validateDeployment(process.env);

// Generate before Next packages public files, independent of adapter output.
const id = randomUUID();
const assets = [
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable.png",
  "/icons/apple-touch-icon.png",
];
const worker = await readFile("pwa/worker.js", "utf8");
await writeFile(
  "public/sw.js",
  `const CACHE=${JSON.stringify(`short-news-shell-${id}`)};\nconst ASSETS=${JSON.stringify(assets)};\n${worker}`,
);
