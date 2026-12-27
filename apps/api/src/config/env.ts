import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { inactiveFeed, resolveFeed } from "../news/german-feeds.ts";
import { isSource, type Source } from "../news/source.ts";

type Env = Record<string, string | undefined>;
const root = new URL("../../../../", import.meta.url);

function readFile(path: URL): Env {
  try {
    return parseEnv(readFileSync(path, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

export function loadEnv(runtime: Env = process.env, dir = root): Env {
  const mode = runtime.NODE_ENV === "production" ? "production" : "development";
  return {
    ...readFile(new URL(".env", dir)),
    ...readFile(new URL(`.env.${mode}`, dir)),
    ...runtime,
  };
}

function required(env: Env, key: string) {
  const value = env[key]?.trim();
  if (!value) throw Error(`Missing ${key}`);
  return value;
}

function integer(value: string, key: string, max: number) {
  const n = Number(value);
  if (!/^\d+$/.test(value) || n < 1 || n > max)
    throw Error(`${key} must be an integer from 1 to ${max}`);
  return n;
}

function postgresUrl(value: string) {
  const url = URL.parse(value);
  if (!url?.hostname || !["postgres:", "postgresql:"].includes(url.protocol))
    throw Error("DATABASE_URL must be a PostgreSQL connection URL");
  return value;
}

export function serverConfig(env = loadEnv(), requireDatabase = false) {
  const database = requireDatabase
    ? required(env, "DATABASE_URL")
    : env.DATABASE_URL?.trim();
  return {
    host: env.HOST?.trim() || "127.0.0.1",
    port: integer(env.PORT?.trim() ?? "3000", "PORT", 65535),
    databaseUrl: database ? postgresUrl(database) : undefined,
  };
}

function parseSources(raw: string): Source[] {
  let sources: unknown;
  try {
    sources = JSON.parse(raw);
  } catch {
    throw Error("NEWS_SOURCES must be valid JSON");
  }
  if (!Array.isArray(sources) || !sources.length)
    throw Error("NEWS_SOURCES must contain at least one source");
  const active: Source[] = [];
  for (const [index, entry] of sources.entries()) {
    const source = resolveFeed(entry);
    if (source === inactiveFeed) continue;
    if (!isSource(source))
      throw Error(
        `Invalid NEWS_SOURCES[${index}]. Check feed ID, source fields and rightsConfirmed.`,
      );
    active.push(source);
  }
  if (!active.length) throw Error("NEWS_SOURCES has no confirmed sources");
  return active;
}

export function importerConfig(env = loadEnv()) {
  const databaseUrl = postgresUrl(required(env, "DATABASE_URL"));
  const apiKey = required(env, "OPENAI_API_KEY");
  const model = required(env, "OPENAI_MODEL");
  const limit = integer(
    required(env, "NEWS_SUMMARY_LIMIT"),
    "NEWS_SUMMARY_LIMIT",
    100,
  );
  return { databaseUrl, apiKey, model, limit, ...sourceConfig(env) };
}

export function sourceConfig(env = loadEnv()) {
  const sources = parseSources(required(env, "NEWS_SOURCES"));
  const tokens = new Map<string, string>();
  for (const source of sources)
    if (source.tokenEnv)
      tokens.set(source.tokenEnv, required(env, source.tokenEnv));
  return { sources, tokens };
}

// A manual batch allowance does not authorize recurring API use.
export function scheduledConfig(env = loadEnv()) {
  const raw = env.NEWS_SCHEDULED_SUMMARY_LIMIT?.trim();
  if (!raw || raw === "0") return null;
  const config = importerConfig(env);
  const limit = integer(raw, "NEWS_SCHEDULED_SUMMARY_LIMIT", config.limit);
  return { ...config, limit };
}
