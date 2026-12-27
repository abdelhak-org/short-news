# Short News web and PWA development plan

Build a localized Next.js reader in `apps/web` with strict TypeScript. Keep the Expo Android app and Fastify API independently deployable in the existing pnpm monorepo. Both readers use the same endpoints, Zod schemas and story IDs. Installation is optional. Readers can catch up in 2–3 minutes without an account.

**First demonstration** — Open `/ar` in a browser, choose two topics, read a matching story, switch to German without losing position, open the publisher, save the story and find it after reloading. Compare the story ID and publisher URL with Android against the same staging feed.

**Phase 1 implemented** — The API and mobile reader use shared contracts, and the mobile reader uses the shared feed client. Saved-story restoration is covered with mocked SQLite. Device verification remains open.

**Phase 2 implemented** — The Next.js Explore preview uses shared translations and Fastify. Run the [web preview](README.md#nextjs-web-reader) against archive mode and use `pnpm --filter web smoke` to compare localized routes with the API. Live staging and device checks remain open.

**Phase 3 implemented** — Locale roots show onboarding or personalized Home. Saved, Settings, themes and sharing use the same localized reader as Explore. Browser storage retains story snapshots.

**Phase 4 implemented** — The production build includes install guidance, offline Home and Saved, and an update prompt. Chromium 153 on Linux passed simulated touch onboarding, cold offline launch, bookmark restoration and reconnection in English, German and Arabic using archive stories. Automated worker tests cover cache retention and navigation exclusions. A simulated worker update with two Chromium tabs preserved bookmarks through an offline reload. Installed-device checks and staging verification remain open.

## 1. Architecture and ownership

Next.js, TypeScript, localization, Zod, the monorepo and the shared API are confirmed. The package boundaries, routing, storage and release sequence below are recommendations.

| Workspace | Responsibility |
| --- | --- |
| `apps/web` | Next.js App Router, semantic HTML, CSS Modules, localized metadata, browser storage, install and offline experience |
| `apps/mobile` | Expo Router, native controls, gestures, sharing and SQLite. Preserve existing installs and the Android release track |
| `apps/api` | Fastify routes, filtering, sorting, PostgreSQL access and ingestion. Keep provider credentials and summarization here |
| `packages/contracts` | Zod schemas, inferred TypeScript types, locale and topic IDs, validation helpers. No React or platform imports |
| `packages/api-client` | Plain TypeScript fetch functions with injected base URL and abort signal, query serialization, response parsing and typed failures |
| `packages/i18n` | Typed common messages and topic labels for en, de and ar. Each app owns platform-specific instructions |

Add `packages/*` alongside `apps/*` in `pnpm-workspace.yaml`. Declare internal dependencies with `workspace:*`. Keep samples in `shared/archive.ts` during migration and re-export the moved types and validators temporarily. Keep fixtures out of the web production bundle. Share behavior where both clients need it and design the web interface around browser controls.

**Dependency direction** — Fastify imports contracts. Both readers import the client, contracts and translations. The client imports contracts. Packages never import apps. Start with pnpm scripts and the existing Biome setup. Verify the current hoisted React DOM override against Next.js and Expo before changing the lockfile. Test package exports with Node 24, Metro, Jest and the Next.js production build.

## 2. One API for every reader

| Consumer | Request path |
| --- | --- |
| Android | Existing `EXPO_PUBLIC_API_URL` plus `/feed` |
| Next.js server | Server-only `API_ORIGIN` plus `/feed`, using the same client |
| Browser and installed PWA | Same-origin `/api/feed` forwarded to Fastify `/feed` through a rewrite or reverse proxy |

Forward query strings, response bodies and status codes unchanged. Allow only the intended public routes. Keep all news logic in Fastify. The web server needs no database credentials. Retain `/health` for operations and `/archive` for existing consumers.

- Preserve `GET /feed` and `GET /feed?topics=world,science`. Return a JSON array of up to 30 unique stories, newest first, matching any selected topic. Preserve the existing ID tie-break, empty array, invalid topic (400) and unavailable feed (503) behavior.
- Derive `Topic`, `Language`, `Story` and `Feed` from schemas. Match existing ID, HTTPS, publisher, optional image, sample flag, date, topic and length checks. Require a headline and summary pair for each language. Keep the 40–70 word validator compatible with existing stories.
- Validate inputs at Fastify, stories before persistence and responses in the shared client. Validate local snapshots on read. Allow additive response fields. Keep native storage and localized error messages outside the client.
- Compare old and new validators on fixtures and malformed payloads before switching. Test the previous Android parser against the new API. Introduce a versioned endpoint only for a future incompatible change.

## 3. Web routes and localization

| Route | Rendering and behavior |
| --- | --- |
| `/` | Resolve saved language cookie, then browser language, then English. Redirect to a supported locale |
| `/[locale]` | Localized Home shell. Load local preferences before deciding between onboarding and personalized feed |
| `/[locale]/explore` | Server-render public discovery from Fastify. Use a short explicit freshness window and expose the last update |
| `/[locale]/explore/[topic]` | Validate the topic, render matching public stories and retain the URL on refresh |
| `/[locale]/saved` | Read local snapshots, including stories that left the feed |
| `/[locale]/settings` | Edit language, interests, theme and local data |

Use Server Components for layouts, metadata and public discovery. Use Client Components for preferences, TanStack Query, bookmarks, gestures and installation. Seed matching queries from server results to avoid duplicate initial requests. Keep personalized state out of shared caches. Use Zustand for UI state and IndexedDB for preferences and snapshots. No cross-device bookmark sync is implied.

**Language rules**

- An explicit URL wins. Validate locale segments, set HTML language and direction before first paint, use CSS logical properties and format dates with Intl. Use RTL for Arabic and isolate mixed-direction publisher names.
- Load only the active UI dictionary on the web. Start with typed dictionaries and Intl. Check key parity in CI. Select the existing `story.text[locale]` pair locally. Preserve route, topic, current story ID and bookmarks on language changes.
- Localize accessibility labels, offline messages, install guidance and metadata. Add canonical and alternate language links to public Explore pages. Keep personal routes out of search indexes. Share the original publisher URL at launch.

**Reading experience** — Use bottom navigation and vertical touch scrolling on phones. Provide a centered reading column, persistent navigation and visible previous and next controls on desktop. Support keyboard navigation, Back, focus restoration, reduced motion, both themes and 200% zoom. Allow long cards to scroll fully. Provide copy-link and selectable-text fallbacks for sharing.

## 4. Installation, offline reading and updates

1. Add `app/manifest.ts`, a stable app ID, standalone display, scoped start URL, 192 and 512 px icons, maskable artwork and an Apple touch icon. Serve over HTTPS. Offer install guidance appropriate to the browser.
2. Register a production service worker. Precache a small, self-contained offline reader with localized messages and essential assets. On failed document navigation, serve that reader for app routes, including a cold start at `/`. Read the locale from the path or stored preferences. Test without a running Next.js server.
3. Keep API data in IndexedDB. Store saved snapshots separately from the most recent validated feed, keyed by sorted interests and schema version. Retain timestamps and show stale status. Cache only content approved for offline reuse. Use image placeholders when disconnected.
4. Keep framework navigation payloads, API responses and publisher pages out of generic worker caches. For an offline in-app transition, offer a direct document link to the offline reader. Never substitute offline HTML for JSON or a React Server Component response.
5. On reconnect, refresh the active selection and retain bookmarks. Handle quota errors with a visible warning and in-memory reading. Migrate stored data before deleting old versions. Offer reload for updates and retain assets needed by open tabs.

## 5. Implementation order and acceptance criteria

| Phase | Deliverable | Required evidence before moving on |
| --- | --- | --- |
| 1. Baseline and contracts | Capture current responses, add workspaces, extract Zod schemas and client behind compatibility exports | Existing tests, invalid fixtures, Fastify contract tests and Android export pass. Existing saved stories reload |
| 2. Next.js foundation | Add web dev, build and start scripts, locale layouts, shared dictionaries, API proxy and a public Explore page | Production build starts. Direct en, de and ar URLs render correctly. Browser and Android agree on filtered story IDs |
| 3. Reader | Complete onboarding, Home, Explore, Saved, Settings, themes and sharing | Demonstrate the first reading flow in all languages on touch and keyboard. Verify empty feeds, rapid filter changes, 503 and recovery |
| 4. PWA | Add installation, offline reader, versioned storage and update handling | Install over HTTPS, save a story, close, reopen in airplane mode, reconnect and upgrade without losing data |
| 5. Release | Deploy preview, test real devices, verify content rights and rehearse rollback | Record browser versions, device results, Android regressions, feed freshness and release owner before publishing |

### Verification and operations

- Extend `pnpm check` to cover all workspaces. Add CI jobs for the web production build, Android export, translation parity and API compatibility. Keep existing Jest, Node tests and Maestro flows. Playwright is a proposed addition for browser coverage.
- Check Chrome on Android, Safari on iPhone, desktop Chrome, Firefox and Safari. Include installed modes where available, screen reader navigation, denied storage, stale data, worker failure and an upgrade with two tabs open.
- Deploy Fastify compatibility changes first, then the Next.js preview and web release. Android can upgrade independently. Verify known live records because a healthy server can still be serving samples. Keep production sample fallback disabled.
- Monitor API errors, feed age, web loading performance and worker update failures. Retain a previous web build and a recovery worker that clears incompatible caches without deleting bookmarks. Roll back each service independently.

**Decisions before launch** — Choose hosting and domain, confirm web and offline content rights, review privacy copy and agree on import spending limits. Review extra dependencies before installation. Defer push, accounts, audio and dedicated article pages. Dedicated story URLs would need a stable Fastify lookup beyond the latest 30 stories.

Implementation references include the Next.js guides for [localization](https://nextjs.org/docs/app/guides/internationalization), [PWA installation and service workers](https://nextjs.org/docs/app/guides/progressive-web-apps) and [workspace package transpilation](https://nextjs.org/docs/app/api-reference/config/next-config-js/transpilePackages).
