Short News — Mobile App Plan

1. App concept
   Help readers catch up on the latest news in 2–3 minutes a day. Readers select multiple categories and can change them at any time. The app delivers short, easy-to-read summaries of recent stories in those categories.
2. News categories
   World
   Politics
   Business & Finance
   Technology
   Artificial Intelligence
   Sports
   Science
   Health
   Entertainment
   Gaming
   Automotive
   Environment
3. Main screens
   Onboarding — Choose language and interests
   Home — Read a personalized news feed
   Explore — Discover categories and trending stories
   Saved — Revisit bookmarked articles
   Settings — Manage preferences, notifications and appearance
4. News card design
   Show one story per screen. Swipe up for the next story. Each card includes an image, category, publication time, headline, 40–70 word summary, source, original article link, and controls to save and share.

   ```text
   ┌─────────────────────────────┐
   │  Technology       12 min ago│
   │                             │
   │       [ Article Image ]     │
   │                             │
   │  New generation of electric │
   │  cars announced             │
   │                             │
   │  A short summary explaining │
   │  the most important facts   │
   │  in approximately 40–70     │
   │  words.                     │
   │                             │
   │  Source: Example News       │
   │                             │
   │  Read full article ↗        │
   │                             │
   │  ♡ Save          ↗ Share    │
   │                             │
   │       ↑ Swipe for next      │
   ├─────────────────────────────┤
   │ Home   Explore  Saved   ⚙   │
   └─────────────────────────────┘
   ```
5. News system
   Collect the latest articles from news APIs and RSS feeds.
   Remove duplicate stories.
   Categorize articles.
   Generate AI summaries that preserve the original facts.
   Store summaries, source attribution and original article links in the database.
   Deliver a personalized mobile feed based on selected categories.
   Use sources that permit summarization and display. Include attribution and a link to the original article on every card.
6. Approved technology
   pnpm monorepo, strict TypeScript and Biome
   Web and installable PWA — Next.js with localized English, German and Arabic routes
   Shared API — Mobile and web use the same Fastify endpoints and Zod contracts
   Mobile app — React Native + Expo Router, StyleSheet, Zustand, TanStack Query and SQLite
   Language — TypeScript
   Backend — Node.js + Fastify
   Database — Drizzle ORM with PostgreSQL on Supabase
   AI summaries — OpenAI API
   Approved API dependencies — saxes for RSS and postgres for Drizzle
   News collection — News APIs + RSS
   Testing — Jest, React Native Testing Library and Maestro
7. Development roadmap
   Phase 1 — MVP
   Category selection
   Personalized news feed
   AI-generated summaries
   Vertical swipe navigation
   Original article links
   Bookmarks
   Dark and light modes
   Automatic news updates
   Phase 2 — Advanced features
   Additional languages
   Breaking news notifications
   Daily morning briefing
   Audio summaries
   Offline reading
   Search and filters
   Phase 3 — Personalization
   Smart recommendations
   Follow specific topics
   Block unwanted topics
   Compare coverage from multiple sources
   Premium subscription
8. Confirmed launch decisions
   International audience, production-ready Android first
   Separate Next.js web app and installable PWA in the existing monorepo. See the [web development plan](WEB_PWA_PLAN.md).
   English, German and Arabic with right-to-left layouts
   No account required and no social features
   Flexible infrastructure budget, no fixed deadline
9. Proposals and open decisions
   Worldwide news with optional country filters
   Refresh every 15 minutes, subject to provider limits
   Monetization, hosting, providers and notification implementation remain open.

## Phase 1 implementation status

- [x] Local reader with English, German and Arabic onboarding, multiple interests, Home, Explore, Saved and Settings
- [x] Labeled historical samples with publisher links, native sharing, vertical navigation and light/dark appearance
- [x] Local preference and bookmark storage, optional archive refresh and error recovery
- [ ] Verify device gestures, SQLite persistence, Arabic layout, large text and native actions on Android
- [x] Add 15 German RSS presets to the importer for individual review and opt-in
- [ ] Select sources and verify permissions for summarization, translation, display and imagery
- [x] Implement RSS and JSON ingestion, URL deduplication, structured summaries and PostgreSQL storage
- [x] Connect filtered API feeds, optional image URLs and saved story snapshots
- [x] Review five Destatis RSS stories in three languages and verify Supabase storage and filtered API responses
- [x] Add an optional importer that waits 15 minutes between batches
- [ ] Confirm ongoing provider permissions, summary quality controls and spending limits before enabling recurring imports
- [ ] Connect live personalized results and licensed images, then verify refresh and recovery on device
