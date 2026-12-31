# Short News Android deployment plan

Proposed route using Expo SDK 58 and EAS Build. First deliver a standalone APK for private testing. Release through Google Play only after the live feed passes device checks. Hosting, paid services and publication remain open decisions.

## 1. Prepare a repeatable build

- [ ] Record the Git commit. From the repository root with Node 24 and pnpm 11.27.0, run the following checks.

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm --filter mobile exec expo install --check
pnpm --filter mobile exec expo export --platform android
```

- [ ] Resolve failures before cloud builds. Verify that EAS can install the pinned toolchain and access the workspace lockfile and shared code. Inspect the upload for local environment files, database files and credentials.
- [ ] Confirm the Expo account and project owner. In `apps/mobile`, run `eas login`, link the correct project with `eas init`, then run `eas build:configure --platform android`. Review the generated project ID and create these profiles in `apps/mobile/eas.json`.

| Profile | EAS environment | Android output | API |
| --- | --- | --- | --- |
| preview | preview | Internal distribution with android.buildType set to apk | Empty for offline samples, then staging HTTPS |
| production | production | Store app bundle with increasing versionCode | Production HTTPS |

## 2. Install a private APK

- [ ] From `apps/mobile`, run `eas build --platform android --profile preview`. Record the signing key owner and keep a secure backup. Install on a disposable Android device without Expo Go or Metro.
- [ ] In airplane mode verify onboarding, interests, swipe, themes and saved stories after restart. Check English, German, Arabic RTL and enlarged text. With connectivity verify links and native sharing. From the repo root run `maestro test apps/mobile/.maestro/reader.yaml` on a disposable install only. It clears app data.

## 3. Deploy the feed independently

- [ ] Choose a Node 24 host with HTTPS and a separate worker process. Deploy from the repo root with the frozen install above. Set `NODE_ENV=production`, `HOST=0.0.0.0`, the host's `PORT` and a server-only Supabase `DATABASE_URL` using verified TLS. Start with `pnpm api:live`. Allow at least 60 seconds for the initial health check. Live mode requires a database URL and reads the feed before opening the HTTP port. Configure the host to restart on failure.
- [ ] Check the target database first. For a new database apply the SQL files in `apps/api/migrations/` in filename order once. Run `pnpm db:check` against the deployed environment. Check `/health`, then verify `/feed` and `/feed?topics=science` against known records. Health alone cannot detect archive mode.
- [ ] Keep imports off until source permissions and spend limits are confirmed. Give only the importer the provider keys, `OPENAI_MODEL`, `NEWS_SOURCES`, `NEWS_SUMMARY_LIMIT` and required provider settings alongside database access. Run `pnpm --filter api ingest` once in staging. Review facts, links and attribution in all three languages. Repeat to verify deduplication. Enable one `pnpm --filter api ingest:watch` worker only after review. The request cap resets each batch. Monitor daily costs separately.
- [ ] Set `EXPO_PUBLIC_API_URL` to the staging HTTPS base URL in preview and rebuild. Verify fresh stories on cellular data, filtering, empty results, failed refresh, recovery and offline bookmarks. Keep every secret off the device.

## 4. Release through Google Play

- [ ] Confirm the provisional package ID `app.shortnews.mobile`, signing credentials, launch version and Play Console account. Prepare localized listings, screenshots, privacy policy, data safety answers and news declarations. Check current Play Console eligibility and testing requirements.
- [ ] Block production builds if the public API URL is empty, non-HTTPS or points to staging. From `apps/mobile` run `eas build --platform android --profile production`. Upload the signed AAB to Play Console internal testing. Verify the Play-installed build against production and test an upgrade with saved stories.
- [ ] Complete required testing and review before public release. Monitor crashes, API errors, feed age and importer costs. Pause expansion on regressions. Stop the worker for bad imports, revert the API to a compatible known-good deployment for backend failures, or rebuild the last working app with a higher versionCode for mobile failures.

Expo references cover [monorepos](https://docs.expo.dev/build-reference/build-with-monorepos/), [APK builds](https://docs.expo.dev/build-reference/apk/), [environments](https://docs.expo.dev/eas/environment-variables/usage/) and [Google Play submission](https://docs.expo.dev/submit/android/).

## Web and PWA release

- [ ] Build from the repository root with `pnpm web:build` using the intended API and site origins. Confirm display and bookmark rights. Keep automatic live downloads off unless separately approved.
- [ ] Ship the generated public directory and matching Next.js build together. Start with `pnpm web:start` behind HTTPS. Preserve the no-cache header on `/sw.js`. Keep previous hashed assets available for older tabs.
- [ ] Run the [production checks](README.md#installation-and-offline-reading) against a stable archive preview. Verify actual live story IDs, source links and publication dates separately in staging.
- [ ] Install on Android and iPhone. Check a cold offline launch, language and direction, Saved, reconnect and a two-tab upgrade. Accept the update in one tab and confirm the second remains usable.
- [ ] Rehearse restoring the previous web build and its worker together. Reload when prompted and confirm saved stories survive. Avoid clearing site storage during rollback.

## Hostinger API and Vercel web release

1. From the repository root with Node 24 and pnpm 11.27.0, run
   `pnpm install --frozen-lockfile`, `pnpm check` and `node ops/package-hostinger.mjs`.
   The timestamped ZIP in `dist/` contains API source, shared contracts, the
   archive dependency, a Node entry point and npm manifests. It reads tracked
   TypeScript files from the working tree. Review local edits before packaging.
   If your database URL references a local Supabase CA file, use
   `node ops/package-hostinger.mjs --supabase-ca` to include the public
   certificate from `.local-db/supabase.crt`. Set the hosted URL's
   `sslrootcert` parameter to `supabase.crt` and start the service from the
   extracted package root. Keep the rest of the connection URL in the
   hosting environment. Leave the local environment file unchanged.
2. On a Hostinger plan with Node.js support, create a dedicated API web app
   and upload that ZIP. Select Node 24, npm, entry file `server.js` and
   `npm start` if a start command is requested. No compilation is required.
   Use the platform port. Set `NODE_ENV=production` and the server-only
   Supabase `DATABASE_URL` in the hosting dashboard. Keep importer keys off
   this service. For a VPS, use the same release with `npm ci`, a supervised
   `npm start`, a loopback HOST and a TLS reverse proxy.
3. Before connecting Vercel, verify HTTPS on the API hostname. Test
   `/health`, `/feed` and `/feed?topics=science`. Confirm real story IDs,
   dates and sources. The API does not run scheduled imports.
4. Import the Git repository into Vercel with root `apps/web`, Next.js,
   Node 24, access to files outside the root, and the default output directory.
   Use Corepack with the root packageManager version. The build in
   `apps/web/vercel.json` includes the service worker generator.
   Set `API_ORIGIN` to the Hostinger HTTPS origin without a path,
   `SITE_ORIGIN` to the public web origin and `NEXT_PUBLIC_OFFLINE_FEED=false`.
   Set separate origins for Preview and Production. Rebuild after changes.
   When `VERCEL=1`, the build checks both HTTPS origins before generating
   the service worker. Include `apps/web/lib/deployment.ts` in the release.
5. Run `pnpm live:check` with both deployed origins exported in the shell.
   Check the localized pages, saved stories and offline assets before promoting
   the tested branch. Keep the prior API ZIP and web deployment for rollback.
