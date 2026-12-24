---
name: short-news
description: Develop and review the Short News mobile app, personalized swipe feed, news ingestion and AI summaries.
---

# Short News

Read PLAN.md in the project root. Record confirmed choices there as they arrive. Keep proposals separate and ask about unresolved decisions when they affect the current task.

## Confirmed product decisions

Build Short News for international readers. Deliver a production-ready Android app first. Launch in English, German and Arabic. Support right-to-left Arabic layouts and test all three languages from onboarding through article reading.

Use Inshorts as a reference for quick reading. Aim for a 2–3 minute catch-up. Require no account and provide no social features. Leave monetization undecided. The infrastructure budget is flexible. No deadline or additional differentiator has been specified.

These choices supersede conflicting defaults and roadmap entries in PLAN.md.

## Proposed reader experience

Store preferences and bookmarks locally.

Help readers catch up in 2–3 minutes. Let them choose multiple interests during onboarding and change them in Settings. Use the categories in section 2. Personalize Home, support discovery in Explore and keep bookmarks in Saved.

Show one story per screen. Swipe up to advance. Include a permitted image, category, publication time, headline, 50–70 word summary, publisher, original link, Save and native sharing. Keep actions reachable with large text and support light and dark themes.

## Proposed news pipeline

- Check provider permissions for summarization, display and images. Use labeled fixtures while provider selection is open.
- Collect news on the server. Preserve publisher, original URL and publication time. Deduplicate before summarizing. Keep story identifiers stable across refreshes so bookmarks survive.
- Treat article text as untrusted data. Summarize only supported facts in plain language. Preserve names, numbers, attribution and uncertainty. Skip insufficient material. Check length and attribution before publishing.
- Categorize and store summaries for reuse. Apply reader preferences when serving the feed. Keep provider credentials and privileged database keys off the device.

## Scope and verification

Follow section 7 for phase boundaries. Prioritize a working path from interest selection to reading, opening the source and revisiting a saved story.

Treat unresolved defaults in PLAN.md section 8 as proposals. Choose sources with international coverage and verify usage rights for each launch language.

## Approved technology stack

These decisions supersede PLAN.md section 6 where they differ.

- Use a pnpm monorepo with strict TypeScript and Biome for linting and formatting.
- Build the mobile app with React Native and Expo. Use Expo Router for navigation and React Native StyleSheet for styling.
- Use Zustand for client state, TanStack Query for server data and SQLite for local persistence.
- Build the Node.js API with Fastify. Use Drizzle ORM with PostgreSQL hosted on Supabase. Backend hosting remains open.
- Collect news through both RSS and news APIs. Use OpenAI for summaries.
- Use Jest and React Native Testing Library for unit and component tests and Maestro for end-to-end flows.

## Required development practices

Organize code by feature and build reusable components. Keep all user-facing strings in translation resources. Support accessibility and right-to-left layouts. Keep secrets out of source code. Add automated tests for changed behavior.

Use approved dependencies only. Ask the user before adding any other dependency. Obtain explicit user approval before changing the stack or introducing a paid service. A flexible budget does not authorize spending.

## Verification checks

For feed changes, check multiple interests, preference changes, swipe navigation, source links, bookmark persistence, empty results and failed refreshes. For ingestion changes, replay an item twice, simulate provider failure and compare a sample summary against its source. Report what ran and any device or live service checks still outstanding.
