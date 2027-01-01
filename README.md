# Short News

Use Node.js 24 and pnpm 11.27.0. Run `pnpm install --frozen-lockfile` from the repository root on a fresh checkout.

- `pnpm start` starts Expo. Use an Android device with a compatible Expo Go version or an Android emulator.
- `pnpm android` starts Expo and opens the Android app on a connected device or emulator.
- `pnpm api` starts Fastify in watch mode. Check [GET /health](http://127.0.0.1:3000/health). The server accepts optional `HOST` and `PORT` environment variables.
- `pnpm check` runs Biome, strict TypeScript checks and workspace tests.
- `pnpm format` applies Biome fixes.
- `pnpm --filter mobile exec expo export --platform android` exports the Android JavaScript bundle.

## Next.js web reader

Run `DATABASE_URL= pnpm api` for labeled archive samples, then `pnpm web` in a second terminal. Visit [Explore](http://localhost:3001/en/explore), [Entdecken](http://localhost:3001/de/explore) or [استكشف](http://localhost:3001/ar/explore). The root uses the saved language, then browser preferences. Open [Home](http://localhost:3001/en) to select interests. Settings manages interests, appearance and saved stories. Preferences and saved story snapshots live in IndexedDB for this browser. Choose Install Short News below the header for a browser prompt or device instructions. Test installation with the production build over HTTPS on mobile.

Home and Explore show up to 30 stories per batch. Readers choose when to load older stories. The reader pauses periodic refresh while multiple batches are open to keep the current order stable. Only the first batch is eligible for the automatic offline snapshot. Saving an individual story works in any batch.

The API returns the same JSON array for each batch. When more stories exist, the `X-Next-Cursor` response header contains the last story ID. Pass it as `after` on the next request, keeping the same topics, e.g. `GET /feed?topics=science,world&after=story-30`. Stop when the header is absent. Deploy the API before the web reader to enable pagination.

### Public news pages

Each published summary has a stable URL at `/{locale}/story/{id}`. The Explore headlines link to those pages. The original source and share actions still point to the publisher. Personal pages remain excluded from search. The sitemap includes all public Explore routes and the latest 1,000 published story IDs across the three languages, excluding archive samples. Older URLs remain available.

Deploy the API with `GET /story-ids` and `GET /stories/:id` before updating the web app. Set `SITE_ORIGIN` to the public web origin and `API_ORIGIN` to the API origin. Run `pnpm --filter web smoke` against those origins to check the sitemap, canonical URLs, language links and structured data.


Use `pnpm web:build` followed by `pnpm web:start` for the production server. Set `API_ORIGIN` to the Fastify origin and `SITE_ORIGIN` to the public site origin in the web environment before deploying. Local defaults are in `apps/web/.env.example`. Server-rendered pages use the shared client directly. Browser requests to `/api/feed` forward to the same Fastify feed. Keep provider and database credentials in the backend.

### Installation and offline reading

Run `pnpm --filter web smoke` with the production web server and archive API running. This checks localized routes, feed parity, the manifest and every file required by the offline reader. The production build generates `apps/web/public/sw.js`. Serve that file with its matching Next.js build over HTTPS or localhost.

Open Home, choose interests and save a story. After the worker installs, close the tab, disconnect and reopen the same origin. Home shows the last matching download and its timestamp. Saved retains manual bookmarks separately. Switch views before reconnecting to verify that the selected view reopens online.

Automatic Home downloads default to labeled samples. Set `NEXT_PUBLIC_OFFLINE_FEED=true` before building only when every source permits offline storage. Turning it off and rebuilding prevents previous live downloads from appearing after the new reader loads. Manual bookmarks are independent of this setting.

### Read stored news locally

With the root `.env` configured, use `pnpm api:live` in place of the archive API. It requires a PostgreSQL connection URL. The API shares public feed results for up to 30 seconds per topic selection and retries a database connection timeout once. Start the web reader separately and run `pnpm live:check` to compare the API with the browser feed, including a personalized query. The check rejects samples and empty main feeds and reports the newest publication date. Run it between imports for a consistent comparison. A successful check alone does not establish that the stories are current.

## Environment setup

All apps work without any environment files. To configure a new checkout, run these commands from the repository root. Existing files are preserved.

```sh
cp -n .env.example .env
cp -n apps/mobile/.env.example apps/mobile/.env
```

- The API and importer use the root `.env`. The loader resolves paths relative to its own file, so root and workspace commands agree. The default `.env.development` override switches to `.env.production` when the launching process sets `NODE_ENV=production`. Exported process values take precedence, including empty strings. Restart the backend after changes. For deployment, supply secrets through the host environment and keep local files out of the deployment.
- The API defaults to `127.0.0.1:3000`. Set `DATABASE_URL` to a PostgreSQL URL to use stored stories. Leave it empty for archive mode. Only the importer requires OpenAI settings, a request limit and approved sources. Put the sources JSON below inside single quotes in `NEWS_SOURCES`, replacing the empty array.
- Expo uses its own files in `apps/mobile`. Only set `EXPO_PUBLIC_API_URL` there. Leave it empty for offline samples. For physical-device testing on a trusted network, set backend `HOST` to the computer's LAN address and point Expo at that address and port. Restart Expo and reload the app after editing. Public values are visible in the bundle. Keep database credentials, tokens and OpenAI settings out of mobile files.
- Git ignores local environment files and includes the examples. The optional disposable database test still requires explicit `TEST_POSTGRES_PORT` and `TEST_POSTGRES_PASSWORD` in the test process.

## Supabase connection

In the [Supabase dashboard](https://supabase.com/dashboard), open the target project and choose **Connect → Session pooler**. Copy its PostgreSQL URI into `DATABASE_URL` in the root `.env`. Replace the password placeholder with the URL-encoded database password. Keep the URI out of Expo and Git.

Run `pnpm db:check` to read the stories table through the API’s database client. This check refuses archive mode and never writes data. A new database needs the SQL files in `apps/api/migrations/` in filename order applied once. Restart the API after changing the URI. The HTTP health check alone does not test the database.

## Phase 1 reader

Choose a language and at least one interest. Home shows matching archive samples. Explore covers all categories. Settings applies language and appearance immediately and saves interest changes when you press the confirmation button. SQLite stores preferences, saved IDs and snapshots of remote stories on the device.

The five historical samples in `shared/archive.ts` have hand-written summaries in English, German and Arabic. Each links to the original announcement. The app runs without credentials or a server.

To test refresh with an Android emulator, start `pnpm api` and run `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000 pnpm start` in another terminal. Use a development build that allows local HTTP. The app requests up to 30 full stories from `GET /feed?topics=science,world`. Omit topics for all stories. Feeds show the newest publication first. Ties use the latest import first (unknown import times last), then ascending story ID. The server uses archive samples unless `DATABASE_URL` is set. Home and Explore refresh on opening, on demand and every 15 minutes while active. Saved uses local content independently.

## Server imports

The API and importer are separate processes. Run the server as usual to read stored results. Only the importer contacts news and summary providers. No live provider is enabled by default.

1. Apply the SQL files in `apps/api/migrations/` in filename order once as the PostgreSQL table owner. The private schema uses row-level security. Use an owner connection for the server and importer with verified TLS. Keep `DATABASE_URL` and all provider credentials out of Expo.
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

### German RSS presets

The [source catalog](apps/api/src/news/german-feeds.ts) includes 15 inactive feeds. Use a preset in the root `.env` alongside any custom sources. For example, this entry stays inactive and will fail validation until permissions are confirmed.

```dotenv
NEWS_SOURCES='[{"feed":"destatis","rightsConfirmed":false}]'
```

After verifying permissions for an entire feed, change its flag to `true`. Known presets with `false` stay inactive alongside enabled feeds. Unknown IDs, malformed entries and unconfirmed custom sources stop the batch. At least one confirmed source is required. Presets accept only these two fields and exclude images.

### Automatic updates

Web and Android Home and Explore refresh their current selection every 15 minutes while active. Refreshing reads the API. Publishing new articles requires the separate importer.

On Linux, run `bash ops/install-import-timer.sh` from the checkout to install the user timer. It runs on the quarter hour while the user manager is active. It skips missed runs and never starts a second copy of the scheduled service while one is running. Reinstall after moving the checkout or changing the Node installation.

The timer reads the root environment on every run. When `NEWS_SCHEDULED_SUMMARY_LIMIT` is unset or zero, the timer fetches confirmed sources and saves up to 500 unique articles in the private local file `.news-cache/latest.json`. Up to three downloads run at once. A failed download retries once and keeps the previous result for that feed. Each feed has its own download timestamp. If every source fails, the previous snapshot remains available. Fetch-only mode does not call OpenAI or publish to Supabase. With a positive allowance, the timer also processes newly downloaded articles, newest first. Only validated English, German and Arabic summaries are published to Supabase. Cached articles from unavailable sources are excluded. Set a positive request allowance only after approving recurring costs and confirming source rights. It cannot exceed `NEWS_SUMMARY_LIMIT`. The scheduled importer reserves each request in `.news-cache/publication.sqlite` before calling OpenAI. Restarts share the same allowance within a UTC quarter hour. At a limit of 1, the timer can make up to 96 requests per UTC day. Keep this local file across restarts. Previously attempted article IDs, including rejected summaries, are skipped. A validated summary awaiting a database write can be retried without another paid call when the article reappears in a successful download. The limit counts requests, not currency. The separate manual and watch commands below use the original batch limit.

- Check the next run with `systemctl --user list-timers short-news-import.timer`.
- Inspect results with `journalctl --user -u short-news-import.service -n 20`.
- Disable future runs with `systemctl --user disable --now short-news-import.timer`.
- Keep the watch command off while the timer is enabled.

Run `pnpm --filter api ingest` for one batch. The optional `pnpm --filter api ingest:watch` starts a batch immediately, waits 15 minutes after completion and reloads the settings before the next batch. Stop it with Ctrl+C. Run only one importer at a time. Each batch can incur up to `NEWS_SUMMARY_LIMIT` paid requests. This limit resets each batch. Do not enable a whole feed based on review of individual articles.

The app labels imported stories as AI summaries and accepts 40–70 words per language. When no live stories match the selected topics, “See all stories” opens Explore without changing the saved interests.

| Topic | Feed IDs |
| --- | --- |
| Business | `destatis`, `tagesschau-business` |
| Politics | `bundesregierung`, `bundestag`, `tagesschau-politics`, `netzpolitik` |
| Science | `scinexx` |
| Technology | `basic-thinking`, `golem` |
| World | `tagesschau-world`, `tagesschau`, `deutschlandfunk` |
| Health | `tagesschau-health` |
| Environment | `tagesschau-environment` |
| Sports | `sportschau` |

General feeds use the World category. Destatis covers several statistical topics. Check topic fit before publication. Many feeds only supply short previews, so a successful fetch may yield zero eligible stories. Check [Destatis attribution and modification rules](https://www.destatis.de/DE/Service/Impressum/copyright-allgemein.html) and [Tagesschau publication restrictions](https://www.tagesschau.de/mehr/rss-feeds/index.html) before use.

## Device checks

On a disposable Android test install, run `maestro test apps/mobile/.maestro/reader.yaml`. This clears the app's local data. The flow checks English onboarding, scrolling and reopening a bookmark after restart. Also check German and Arabic with enlarged text, right-to-left navigation, native sharing and browser handoff on a device.

The Android package ID is provisional. Confirm it before publishing. See [PLAN.md](PLAN.md) for the roadmap and [SKILL.md](SKILL.md) for development conventions.
