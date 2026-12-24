# Short News

Use Node.js 24 and pnpm 11.27.0. Run `pnpm install --frozen-lockfile` from the repository root on a fresh checkout.

- `pnpm start` starts Expo. Use an Android device with a compatible Expo Go version or an Android emulator.
- `pnpm android` starts Expo and opens the Android app on a connected device or emulator.
- `pnpm api` starts Fastify in watch mode. Check [GET /health](http://127.0.0.1:3000/health). The server accepts optional `HOST` and `PORT` environment variables.
- `pnpm check` runs Biome, strict TypeScript checks and both test suites.
- `pnpm format` applies Biome fixes.
- `pnpm --filter mobile exec expo export --platform android` exports the Android JavaScript bundle.

## Environment setup

Both apps work without any environment files. To configure a new checkout, run these commands from the repository root. Existing files are preserved.

```sh
cp -n .env.example .env
cp -n apps/mobile/.env.example apps/mobile/.env
```

- The API and importer use the root `.env`. The loader resolves paths relative to its own file, so root and workspace commands agree. The default `.env.development` override switches to `.env.production` when the launching process sets `NODE_ENV=production`. Exported process values take precedence, including empty strings. Restart the backend after changes. For deployment, supply secrets through the host environment and keep local files out of the deployment.
- The API defaults to `127.0.0.1:3000`. Set `DATABASE_URL` to a PostgreSQL URL to use stored stories. Leave it empty for archive mode. Only the manual importer requires OpenAI settings, a request limit and approved sources. Put the sources JSON below inside single quotes in `NEWS_SOURCES`, replacing the empty array.
- Expo uses its own files in `apps/mobile`. Only set `EXPO_PUBLIC_API_URL` there. Leave it empty for offline samples. For physical-device testing on a trusted network, set backend `HOST` to the computer's LAN address and point Expo at that address and port. Restart Expo and reload the app after editing. Public values are visible in the bundle. Keep database credentials, tokens and OpenAI settings out of mobile files.
- Git ignores local environment files and includes both examples. The optional disposable database test still requires explicit `TEST_POSTGRES_PORT` and `TEST_POSTGRES_PASSWORD` in the test process.

## Supabase connection

In the [Supabase dashboard](https://supabase.com/dashboard), open the target project and choose **Connect → Session pooler**. Copy its PostgreSQL URI into `DATABASE_URL` in the root `.env`. Replace the password placeholder with the URL-encoded database password. Keep the URI out of Expo and Git.

Run `pnpm db:check` to read the stories table through the API’s database client. This check refuses archive mode and never writes data. A new database needs `apps/api/migrations/001_stories.sql` applied once. Restart the API after changing the URI. The HTTP health check alone does not test the database.

## Phase 1 reader

Choose a language and at least one interest. Home shows matching archive samples. Explore covers all categories. Settings applies language and appearance immediately and saves interest changes when you press the confirmation button. SQLite stores preferences, saved IDs and snapshots of remote stories on the device.

The five historical samples in `shared/archive.ts` have hand-written summaries in English, German and Arabic. Each links to the original announcement. The app runs without credentials or a server.

To test refresh with an Android emulator, start `pnpm api` and run `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000 pnpm start` in another terminal. Use a development build that allows local HTTP. The app requests up to 30 full stories from `GET /feed?topics=science,world`. Omit topics for all stories. The server uses archive samples unless `DATABASE_URL` is set. Home and Explore refresh on opening, on demand and every 15 minutes while active. Saved uses local content independently.

## Server imports

The API and importer are separate processes. Run the server as usual to read stored results. Only the importer contacts news and summary providers. No live provider is enabled by default.

1. Apply `apps/api/migrations/001_stories.sql` once as the PostgreSQL table owner. The private schema uses row-level security. Use an owner connection for the server and importer with verified TLS. Keep `DATABASE_URL` and all provider credentials out of Expo.
2. Supply environment variables to the importer process. Use `OPENAI_API_KEY`, a structured-output capable `OPENAI_MODEL`, `NEWS_SUMMARY_LIMIT` (1–100 requests per run), `DATABASE_URL` and `NEWS_SOURCES` (JSON array). The example below is deliberately inactive.
3. Confirm that each publisher permits sending the text for summarization, translation, display and saved copies in all three languages before setting `rightsConfirmed` to true. Only add `imageHosts` for explicitly licensed images. Topics apply to every item in that source. Use category-specific feeds.
4. Once credentials, source rights and spending are approved, `pnpm --filter api ingest` runs one batch. Avoid overlapping runs. A summary request can incur charges even when validation rejects the result. Inspect the counters and review representative summaries before public release.

```json
[{
  "format": "rss",
  "publisher": "Example",
  "url": "https://example.org/science.xml",
  "articleHosts": ["example.org"],
  "topics": ["science"],
  "rightsConfirmed": false
}]
```

RSS items need link, pubDate and description. For `format` set to `json`, provide an endpoint returning an articles array with url, publishedAt, content and optional urlToImage. A bearer token can be supplied through a variable named in `tokenEnv` with prefix `NEWS_TOKEN_`. Sources need at least 70 words of usable text. The importer keeps original URLs, strips common tracking parameters for identity and skips previously stored IDs. Different URLs covering the same event are still separate stories.

## Device checks

On a disposable Android test install, run `maestro test apps/mobile/.maestro/reader.yaml`. This clears the app's local data. The flow checks English onboarding, scrolling and reopening a bookmark after restart. Also check German and Arabic with enlarged text, right-to-left navigation, native sharing and browser handoff on a device.

The Android package ID is provisional. Confirm it before publishing. See [PLAN.md](PLAN.md) for the roadmap and [SKILL.md](SKILL.md) for development conventions.
