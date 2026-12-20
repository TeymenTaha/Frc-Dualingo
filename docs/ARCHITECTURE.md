# FRC Learning Platform – Architecture

Status: approved baseline (Phase 0). Update this document whenever an architectural decision changes.

## 1. Decisions log

| # | Topic | Decision |
|---|-------|----------|
| D1 | Languages | UI and learning content are bilingual (`tr`, `en`), user-selectable. No user-facing text is hardcoded in components: UI strings live in locale dictionaries, learning content lives in the content system with localized fields. |
| D2 | Backend | Node.js + TypeScript, Fastify. |
| D3 | Database | PostgreSQL + Prisma. |
| D4 | Auth | Email + password only in v1 (argon2 hashes, server-side sessions in an httpOnly cookie). No email verification / password reset in v1. |
| D5 | Identity | Public identity is the **username** only. Real names are never shown on leaderboards or public profiles. |
| D6 | Teams | No team creation flow. The user enters their FRC team number; a `Team` row is upserted by number. Everyone with the same number shares the team leaderboard. (Accepted risk: numbers are self-declared.) |
| D7 | Content authoring | Content is authored by Claude using the `frc-content-author` skill (`.claude/skills/frc-content-author/SKILL.md`), grounded in official FRC sources, stored as files in `content/` and imported into the DB. |
| D8 | Leaderboards | Weekly, resetting every Monday 00:00 UTC. Computed from the XP ledger for the current week window; all-time totals are kept on the profile. |
| D9 | Dependencies | Approved stack: React, TypeScript, Vite, React Router, TanStack Query, Fastify, Prisma, PostgreSQL, Zod, dnd-kit, Argon2, Vitest, CSS Modules. Each is added **only in the phase that needs it**. |
| D10 | Hosting | Provider-agnostic: one Docker image (D32) that any container host can run, with PostgreSQL and HTTPS in front. See `docs/DEPLOYMENT.md`. |
| D11 | i18n implementation | Small in-house typed i18n module (no i18n library). Dictionary keys are derived from the English dictionary; the Turkish dictionary must satisfy the same type, so a missing key is a compile error. |
| D12 | Sessions | Opaque random token in an httpOnly, SameSite=Lax cookie (`frc_session`); only its SHA-256 hash is stored in `sessions`. 30-day lifetime, extended once half has passed. State-changing requests from a foreign `Origin` are rejected. |
| D13 | User settings | Locale, time zone and daily goal live on `users` (no separate settings table). One team per user via `users.teamId`; the active track via `users.activeTrackId`. |
| D14 | Localized API payloads | Small content objects (tracks) are returned with both locales (`LocalizedText`) so the UI can switch language without refetching. Lesson attempts (Phase 3) also return both locales; payloads are small enough (one lesson). |
| D15 | Content system | Content is authored as JSON in `content/` (validated by shared zod schemas + cross-file checks) and imported with `npm run content:import`, upserting by globally unique slugs. Content removed from files is **archived** (`archivedAt`), never deleted, so user progress survives and is restored if the item comes back. |
| D16 | Path unlocking | A path declares `requires` (paths in any track); default is the previous path of its track. A path is open when all prerequisites are complete, or once the user has completed any lesson in it (content changes never re-lock started work). Inside a path lessons open strictly in order; completed lessons stay open for review. Computed only on the server (`apps/api/src/modules/learning/progress.ts`). |
| D17 | Learn screen | Track selector (switching also saves the active track) + path list with progress + the selected path's vertical stage/lesson map. URL: `/learn/:trackSlug/:pathSlug`. Learning endpoints only serve tracks the user selected. |
| D18 | Lesson flow | A lesson is played as one `LessonAttempt`. No hearts: a wrongly answered exercise is re-asked at the end of the lesson until answered correctly. Score = share of exercises answered correctly on the first try. The attempt completes on the server when every active exercise has a correct answer; the client never reports completion. |
| D19 | Exercise grading | Exercises (with solutions) stay on the server. The client receives a view without solutions, shuffled with a seed derived from the attempt id; matching and ordering items carry opaque ids. Each answer is graded server-side by the type's evaluator. |
| D20 | XP ledger | XP is granted only through `XpTransaction`, unique on (user, reason, source, dayKey). First completion +10, perfect run +5 (once per lesson), repeat completion +3 (once per lesson per day, in the user's time zone). Duplicate grants are skipped by the unique key, so XP cannot be farmed. Rules live in `packages/shared/src/gamification/xpRules.ts`. |
| D21 | Lesson readiness | A lesson is playable only once it has at least one active exercise. Outlined lessons without content show "in preparation" and block progression past them. |
| D22 | Diagrams | Exercise diagrams are authored declaratively in content JSON (`packages/shared/src/content/diagramSchema.ts`: rect, circle, line, path, text with semantic tones) and rendered by React as SVG. No raw SVG/HTML is ever injected, labels stay bilingual, colors follow the light/dark theme, and interactive parts (hotspot regions, wiring ports) are real HTML buttons laid over the picture for keyboard and screen-reader access. |
| D23 | Drag and drop | dnd-kit (`@dnd-kit/core`, `sortable`) is used for reordering lists, dragging bank tokens into blanks and drawing wires. Every drag interaction also has a tap/keyboard path (arrow buttons, tap-to-place, tap-to-connect), and dnd-kit announcements are localized. |
| D24 | Knowledge concepts | Concepts are shared, content-managed records (`content/concepts/<slug>.json`, `conceptSchema.ts`). Lessons link to them only from text blocks with `[[concept:slug|text]]`; the importer derives `LessonConcept` rows from those references, so the "introduced in" lesson is the first one in curriculum order. A concept is *learned* only when the user marks it (self-reported, no XP, reversible) and *seen* when the user completed a lesson that references it (derived, not stored). Cards open in a native modal `<dialog>` (side panel on wide screens, bottom sheet on phones); inside the lesson player they show no lesson links, so a card never abandons an attempt. The Learned Concepts list is filtered and searched on the client, since it is bounded by the user's own progress. |
| D25 | Streaks, daily goal, achievements | Activity is kept per local day (`UserDailyActivity`, keyed by the user's time zone like the XP ledger). A streak counts consecutive days with at least one completed lesson or practice session; it stays alive until the end of the day after the last active day. The daily goal is reached the first time that day's XP crosses the goal set at that moment, and the flag is never cleared. Achievements are configured in `packages/shared/src/gamification/achievements.ts` (key, category, target, progress from server-computed metrics); unlocks are stored in `UserAchievement`, never revoked, give no XP, and are re-checked after lesson completion, concept marks and when the list is read, so new achievements reach users who already qualify. |
| D26 | Friends and leaderboards | Friendship is mutual: a username search, a request and an acceptance. One `Friendship` row per pair (`pairKey` = sorted user ids) makes duplicate or crossing requests impossible; a request to someone who already asked you accepts theirs. Declining, cancelling and unfriending delete the row; at most 50 open outgoing requests. Leaderboards (friends, team, region, country, global) are computed in one SQL query from the XP ledger for the UTC week (`leaderboardWeek`), current or previous, with a unique place for everyone (on equal XP, whoever reached that total first this week ranks higher, then by username); the top 50 are returned plus the user's own row. Friends boards list every friend; team and global boards list only users with XP that week who did not turn off `showOnLeaderboards`. The user always sees their own row. Public profiles (`/u/:username`) show username, team, tracks, XP, streak, unlocked achievements and the friendship state, never real name or email. Regional boards (`region`, `country`) cover the user's team's region, or its top-level region, with all sub-regions (recursive query over the region tree); users without a team or whose team has no region see why (`unavailable`). |
| D27 | Notifications | In-app only (no e-mail or push). Event notifications are created where the event happens: friend request (to the addressee), acceptance (to the requester; the handled request notification is removed), achievement unlocked. State notifications are computed when the user opens the app (unread count or list): the streak reminder (streak > 0 and no lesson today; removed once today is done) and last week's friends/team rank (if the user earned XP that week and the board has at least two people). `dedupeKey` (unique per user) turns repeated events into one refreshed row. Muted types (`users.mutedNotifications`) are never created. The unread count is polled every 60 s and on window focus; opening the list marks everything read. |
| D28 | Account security settings | Password change and account deletion require the current password (field error `PASSWORD_INCORRECT`) and are rate limited per user (10 per 15 min) against guessing with a stolen session. A password change keeps the current session and ends all others. Account deletion removes the user row; every user-owned table cascades (sessions, progress, XP, friendships, notifications), shared content and teams stay. The time zone (IANA) is editable in settings and moves the day boundary of streaks and the daily goal from then on. |
| D29 | E2E and accessibility checks | Playwright (Chromium) runs the main flows (sign-up and onboarding, lesson with knowledge card, friends, leaderboard, notifications) against its own API on port 3100 and Vite on 5174, with a separate database (`<test db>_e2e`) holding the test fixture content, so real content edits do not break E2E. Every visited page is scanned with axe (WCAG 2.1 A/AA) in three projects: desktop, mobile (Pixel 7) and dark mode. Contrast rule: text on `--color-primary-subtle` uses `--color-primary-on-subtle`; track colours keep >= 4.5:1 against white. Visible button text must be part of the accessible name (WCAG 2.5.3). |
| D30 | Admin area | Roles are `user` and `admin` (`User.role`), checked from the database on every `/api/admin/*` request, so a role change applies at once. The first admin is appointed with `npm run admin:grant --workspace=@frc/api -- <username>` (also `admin:revoke`). Content stays file-based (D7, D15): the admin area only reads content and statistics. Admins can change roles, suspend users (sign-in blocked, sessions deleted, hidden from search and leaderboards, progress kept) and sign users out everywhere; they cannot change their own account there, and admins must be demoted before a suspension. Every change is written to `admin_audit_entries` in the same transaction, with the target's label stored as a snapshot. Regions form a tree (country > region, codes like `TR-34`); admins name teams and assign them a region, the basis for future regional leaderboards. |
| D31 | Security headers and API rate limits | A small in-house `onSend` hook (no dependency) sets a strict CSP (`'self'` only; the built app has no inline scripts or `<style>` tags, and React `style` props are set through the DOM), `nosniff`, `X-Frame-Options: DENY`, referrer, COOP/CORP and permissions policies, HSTS in production and `Cache-Control: no-store` on `/api`. Besides the auth limits, every API request counts against an in-memory per-IP (1200/min, high because a team may share a school network) and per-session (300/min, keyed by the cookie's hash) budget; `/api/health` is exempt. In-memory limits require a single instance. |
| D32 | Deployment | One Docker image (`node:26-slim`, non-root): the API serves `apps/web/dist` when `WEB_DIST_DIR` is set (`@fastify/static`), with client routes answered by `index.html`, hashed `/assets` cached for a year and everything else revalidated. The container migrates, imports content and starts. The Prisma CLI is a runtime dependency for `migrate deploy`. Production runs on one server with Docker Compose (`deploy/`): Caddy (the only public service, automatic HTTPS, trusted as the only proxy via a fixed internal address), the app, PostgreSQL and a nightly `pg_dump` service (14 days kept); `/api/health` checks the database so external monitors see outages. CI (GitHub Actions) runs typecheck, lint, unit, content check, integration tests, Playwright E2E and a rehearsal of the whole Compose stack (HTTPS, sign-in, backup and restore) on every push. |
| D33 | Content images | Images live in `content/media/` (SVG, PNG, JPG, WebP; at most 512 KiB) and are attached to text blocks with bilingual alt text, an optional caption and a credit. The importer rejects missing files and SVGs with scripts, event handlers, `foreignObject`, entities, embedded documents or external references, and stores each image as `/media/<file>?v=<content hash>`; the API serves `/media/` (all environments, Vite proxies it in development) with a one-year immutable cache. The web app shows them with `<img>` on a light panel in both themes. Drawings are made for the project (no vendor or FIRST artwork). |
| D34 | Practice (spaced repetition) | Every exercise a user has met has an `ExerciseReview` row (Leitner box 0–5). A completed lesson puts first-try mistakes in box 0, due at once (even if they were scheduled before), and first-try correct answers in box 2 unless they already have a schedule, so replaying a lesson never resets practice progress. In a practice session only the first answer to an exercise counts: right moves it one box up (due again after 1, 3, 7, 14, 30 days, a few hours early so a daily habit works), wrong sends it to box 0, due the next day (it was already retried in that session). A session holds at most 10 due exercises from active lessons of the user's selected tracks, mistakes first; scopes are all tracks, one track, or one lesson's due mistakes. A completed session counts for the streak and the daily goal and earns +5 XP for the first 3 sessions of a local day: the cap uses the XP ledger's unique key with three fixed source ids, so concurrent sessions cannot exceed it. Rules live in `packages/shared/src/practice/practiceRules.ts`. Lessons and practice share one player (`ExercisePlayer`) and result screen. |
| D35 | Password reset by e-mail | `POST /api/auth/password-reset` always answers 202 and sends without waiting, so neither the answer nor its timing reveals whether an address has an account (suspended accounts get no mail). The link carries 32 random bytes (base64url); only their SHA-256 is stored, it works once, for 30 minutes, and a new request replaces older links. Using it sets the password and deletes every session (no automatic sign-in). Requests are limited per IP and per address (5/hour each), link uses per IP. Mail goes through SMTP (`nodemailer`, TLS required); without SMTP the feature answers `PASSWORD_RESET_UNAVAILABLE`, and in development the mail is logged. |
| D36 | Lesson editor (admin) | Content stays file-based (D-series content decisions unchanged): `/admin/content/editor` edits one lesson file and hands it back as a download; it never writes the content folder or the database. Text blocks are forms, exercises are JSON from a per-type template (every type editable without its own form). The draft keeps the file's key order, so an unchanged lesson exports byte for byte. Checks are shared (`lessonDraftProblems` in `@frc/shared`): live in the browser, again on `POST /api/admin/content/editor/export`, and by `content:check`. The preview grades exercises in the browser with the shared evaluator and records nothing. |
| D37 | Prose in error detection | `error-detection` takes either `code` (one string, shown as Java in every language) or `text` (`{en, tr}` prose such as an email or a post). Grading is by line number, so both languages must have the same number of lines; the schema rejects a mismatch. Prose renders without syntax colors and wraps on narrow screens; each line button's accessible name includes the line's text. |
| D38 | Admins see all content unlocked | `loadLearningState` reads the user's role from the database and, for admins, opens every path and lesson (`computePathProgress(..., unlockAll)`), so content can be reviewed without playing through prerequisites. It is the same server-side check that `startAttempt` uses, so learners' locks are unchanged. Completions, XP and streaks still work as for any user; track selection still applies. |
| D39 | Blueprint look and bundled fonts | The page background is a light drafting grid (`--grid-line` tokens; a plain dark grey in dark mode) behind plain surface cards with neutral borders. Primary actions use safety yellow (`--color-accent`), secondary actions and active navigation solid navy (`--color-ink`). Lesson nodes are hexagons with their titles beside them (`labelLayout`) in an even zigzag (center, right, center, left) that restarts in every stage; the next lesson is the only yellow node. The dashboard gets the next lesson's stage position and per-track lesson progress from `getLearningOverview`, computed on the server from the same learning state as the Learn page. Checked answers are solid success/danger fills, never tints. Fonts (Inter, Space Grotesk for headings, JetBrains Mono for numbers and labels) come from `@fontsource-variable/*` (OFL-1.1) and are served by the app itself, so the CSP keeps `font-src 'self'` and no request goes to a font CDN. Track colours are unchanged so white text on them keeps >= 4.5:1. |

## 2. Repository layout

```
apps/web         React + TypeScript + Vite frontend
apps/api         Fastify + TypeScript backend
packages/shared  Code shared by web and api (types, zod schemas, exercise evaluators, XP rules)
content/         Learning content source files (tracks, paths, lessons, exercises, concepts)
docs/            Architecture and design documentation
e2e/             Playwright end-to-end tests (own API + web servers and database)
.claude/skills/  Project skills (content authoring)
```

npm workspaces; no build step for `packages/shared` (consumed as TypeScript source by Vite and by Node's native type stripping).

## 3. Frontend

- `src/app` – root component, router, providers.
- `src/styles` – design tokens (`tokens.css`) and global base styles. Radius 3–6px, no gradients, minimal shadows.
- `src/i18n` – locale dictionaries and `I18nProvider` / `useTranslation`.
- `src/components/ui` – design-system primitives.
- `src/components/layout` – `AppShell`, side navigation (desktop/tablet), bottom navigation (mobile).
- `src/features/<module>` – feature modules (auth, learn, lesson, exercises, concepts, gamification, leaderboard, friends, profile, settings). Each owns its API hooks and components.
- Server state via TanStack Query (added in Phase 1). Learning progress is never stored as permanent frontend state.
- Dev server proxies `/api` to the Fastify server, so cookies are same-origin.

## 4. Backend

- `src/app.ts` builds the Fastify instance (used by tests via `app.inject`), `src/server.ts` starts it.
- `src/config/env.ts` validates environment variables with zod; the process fails fast on invalid config.
- Feature modules under `src/modules/<module>` with `routes.ts` (HTTP), `service.ts` (business logic), and data access through Prisma.
- All lesson completion, answer evaluation and XP awarding happen on the server.

## 5. Localized content

Content tables store user-facing text as `LocalizedText` JSONB: `{ "tr": "...", "en": "..." }`, validated by zod on import and on read. Both locales are required for published content. See D14 for how it is returned to the client. The user's locale is stored on the account and applied to the UI after sign-in.

## 6. Exercise engine

Each exercise type is a self-contained unit:

```
packages/shared/src/exercises/types/<type>.ts   authored schema (with solution), client view, answer schema,
                                                toView(exercise, ctx) and evaluate(exercise, answer, ctx)
packages/shared/src/exercises/registry.ts       discriminated union + toExerciseView / evaluateExercise
apps/web/src/features/exercises/types/<Type>.tsx  renderer: interaction only, reports an answer or null
apps/web/src/features/exercises/ExerciseRenderer.tsx  type -> renderer switch
```

- Types in Phase 3: `multiple-choice`, `true-false`, `fill-blanks` (word bank or typed), `matching`, `code-completion`, `code-ordering`, `error-detection`, `output-prediction`.
- Types in Phase 4: `numeric` (absolute tolerance, unit, common-mistake feedback), `hotspot` (regions on a diagram, opaque ids), `sequence` (order steps/parts), `scenario` (acyclic decision graph; endings are only revealed by the graded result, and choices after which no success is reachable are reported as mistakes), `wiring` (connect component ports; one wire per port, direction-independent).
- `evaluateExercise` validates the untrusted answer with the type's answer schema; an invalid shape returns `null` (API: `INVALID_ANSWER`). The result is `{ correct, mistakes, feedback }`; `mistakes` are ids the UI marks as wrong.
- The solution and explanation are never in the view; the explanation is returned only with the answer result.
- Typed answers are compared after trimming, collapsing spaces and (unless `caseSensitive`) lower-casing, so accepted values must be language-neutral.
- Lesson player (`apps/web/src/features/lesson`): full-screen route `/lesson/:lessonSlug` outside the app shell; a reducer (`lessonSession.ts`) holds the queue and re-queues wrong answers.
- Running user Java code requires an isolated sandbox and is deferred to a later phase.

## 7. Data model (target)

```
User(teamId?, activeTrackId?, locale, timezone, dailyGoalXp), Session, Region, Team(frcNumber unique, regionId?)
Friendship(pairKey unique, requesterId, addresseeId, status PENDING|ACCEPTED, acceptedAt)
Track, Path, Stage, Lesson, LessonBlock, Exercise, Concept, ConceptRelation, LessonConcept
UserTrack, LessonAttempt, ExerciseAnswer, LessonCompletion, StageCompletion, UserConcept
XpTransaction(unique userId+reason+sourceId+dayKey), UserStats
Achievement(criteria JSONB), UserAchievement, Notification
```

- Lesson lock state is derived on the server from `LessonCompletion`, never stored.
- XP is an append-only ledger; `UserStats.totalXp` is a denormalized total. Weekly leaderboard = sum of `XpTransaction.amount` in the current week window.

### XP rules (initial, in `packages/shared/src/gamification`)

- First completion: +10; perfect run: +5 (once per lesson). Implemented in Phase 3.
- Repeat completion: +3 practice XP, at most once per lesson per day. Implemented in Phase 3.
- Completed practice session: +5, for the first 3 sessions of a day (D34). Implemented in Phase 12.
- Stage completion bonus: once per stage.
- Daily goal bonus: once per day. Streak days are computed in the user's timezone.

## 8. API conventions

- All routes are under `/api`. Errors always use `ApiErrorBody` (`packages/shared/src/api/types.ts`): a stable `code` plus optional per-field `ValidationCode`s, which the web app translates.
- Input is validated in the route with the shared zod schemas (`parseInput`); services receive validated data.
- Lessons: `POST /api/lessons/:lessonSlug/attempts` starts an attempt and returns the lesson blocks with exercise views (`LESSON_LOCKED`, `LESSON_NOT_READY`); `POST /api/attempts/:attemptId/answers` grades one answer (`ATTEMPT_CLOSED`, `ALREADY_ANSWERED`, `INVALID_ANSWER`) and returns the explanation, plus the lesson result with granted XP when the attempt completes.
- Practice: `GET /api/me/practice[?track=]` (due count, mistakes, next due time), `POST /api/practice/sessions` with `{ scope: 'all' | 'track' | 'lesson', ... }` (`NOTHING_TO_PRACTICE`; exercise keys in the returned views are exercise ids), `POST /api/practice/sessions/:id/answers` with `{ exerciseId, answer }` (same codes as lesson answers) returns the practice result when the session completes.
- Concepts: `GET /api/concepts/:conceptSlug` (knowledge card with the user's status, related concepts and the introducing lesson with its unlock status), `GET /api/me/concepts` (concepts the user learned or met in completed lessons), `PUT` / `DELETE /api/me/concepts/:conceptSlug` (mark or unmark as learned; idempotent).
- Gamification: `GET /api/me/dashboard` (today's XP and goal, streak, total XP, last 7 days, next playable lesson in the active track, recent and next achievements), `GET /api/me/achievements` (all achievements with progress and unlock date). The lesson result also carries the streak, daily goal state and newly unlocked achievements.
- Social: `GET /api/me/friends` (friends with weekly XP and streak, incoming and outgoing requests), `POST /api/me/friends/requests` (`CANNOT_FRIEND_SELF`, `ALREADY_FRIENDS`, `FRIEND_REQUEST_EXISTS`), `POST /api/me/friends/requests/:username/accept`, `DELETE /api/me/friends/:username` (unfriend, decline or cancel; idempotent), `GET /api/users?q=` (username prefix search), `GET /api/leaderboards?scope=friends|team|global&week=current|previous`, `GET /api/users/:username` (public profile).
- Account: `POST /api/me/password` (current + new password), `DELETE /api/me` (password confirmation; clears the session cookie).
- Admin (role `admin`): `GET /api/admin/users?q=&page=`, `GET /api/admin/users/:id`, `PUT /api/admin/users/:id/role`, `POST|DELETE /api/admin/users/:id/suspension`, `POST /api/admin/users/:id/sessions/revoke`, `GET /api/admin/overview` (UTC-day totals and a 14-day series), `GET /api/admin/content` (content tree with starters, completers and average best score per lesson), `GET /api/admin/content/lessons/:slug` (authored text in both locales with first-try accuracy per exercise), `GET /api/admin/teams` (search by number or name), `PUT /api/admin/teams/:id` (name, region), `GET|POST /api/admin/regions`, `PUT|DELETE /api/admin/regions/:id` (codes like `TR-34`, a parent may not be the region itself or one of its sub-regions, only unused regions can be deleted), `GET /api/admin/audit`.
- Notifications: `GET /api/me/notifications` (latest 50 + unread count), `GET /api/me/notifications/unread-count`, `POST /api/me/notifications/read` (mark all read). Muted types are set with `PATCH /api/me/settings` (`mutedNotifications`).
- Learning: `GET /api/learn/tracks/:trackSlug` (paths + status/progress + current path), `GET /api/learn/paths/:pathSlug` (stages and lesson nodes with `locked | available | completed`), `PUT /api/me/active-track`.
- Integration tests (`*.int.test.ts`) run against a real PostgreSQL database named by `TEST_DATABASE_URL`; unit tests (`*.test.ts`) need no database.

## 9. Phases

| Phase | Scope |
|-------|-------|
| 0 ✅ | Monorepo, TypeScript, ESLint, Vitest, Vite web shell (tokens, i18n, AppShell, routing), Fastify API with health check |
| 1 ✅ | Prisma + PostgreSQL, auth (register/login/logout/session), onboarding (tracks, team number, daily goal), basic profile, TanStack Query |
| 2 ✅ | Content schemas, importer, sample path per track, Track Selector, vertical path map, server-side unlock logic |
| 3 ✅ | Exercise engine core + lesson player + server-side grading, completion and XP (text and code exercise types) |
| 4 ✅ | Visual exercise types (dnd-kit, declarative diagrams): numeric, hotspot, sequence (assembly/process order), branching scenario, wiring; drag and drop for ordering and token blanks |
| 5 ✅ | Knowledge cards (side panel / bottom sheet), learned and seen concepts page with search and track filter, concepts for all lessons with content |
| 6 ✅ | Streaks, daily goal, achievements, dashboard (continue card, 7-day XP chart), achievements on the profile and the lesson result |
| 7 ✅ | Friends (search, requests), weekly leaderboards (friends, team, global; this and last week), public profiles, leaderboard privacy setting |
| 8 ✅ | In-app notifications, password change, time zone, account deletion, notification preferences, Playwright E2E with axe accessibility scans (desktop, mobile, dark) |
| 9 ✅ | Admin area: roles (CLI for the first admin), user suspension and sign-out, audit log, platform overview, content statistics and lesson review, team and region management |
| 10 ✅ | Production readiness: security headers, API-wide rate limits, single Docker image serving web and API, GitHub Actions CI, deployment and backup guide |
| 11 ✅ | Images in lesson content (`content/media/`), all 33 outlined lessons written (215 exercises, 89 concepts, 16 drawings); mentor checklist in `docs/CONTENT_REVIEW.md` |
| 12 ✅ | Practice: spaced repetition of exercises (D34), practice sessions from the dashboard, the Learn page and a lesson's result ("review your mistakes"), practice XP and streak days |
| 13 ✅ | Going live: Docker Compose stack for one server (Caddy HTTPS, PostgreSQL, nightly backups, update script), database-aware health check, CI rehearsal of the stack, step-by-step server guide |
| 14 ✅ | Regional and country leaderboards from team regions; streak texts mention practice |
| 15 ✅ | Four new paths: Software Autonomous Programming, Mechanical Drivetrains, Electronics Sensors and Wiring, PR Media and Documentation (20 lessons, 37 concepts) |
| 16 ✅ | Password reset by e-mail (D35): forgot / reset pages, SMTP settings in the Compose stack |
| 17 ✅ | Lesson editor in the admin panel (D36): block editor, live preview, shared checks, JSON download |
| 18 ✅ | Software track completed to the planned seven paths: Object-Oriented Programming, WPILib Essentials, Command-Based Programming, Robot Architecture (21 lessons, 34 concepts) |
| 19 ✅ | Mechanical track: Motors and Gearboxes, Mechanisms, CAD and Design, Manufacturing (21 lessons, 33 concepts) |
| 20 ✅ | Electronics track: Motor Controllers, Power Management, Pneumatics, Electrical Troubleshooting (20 lessons, 26 concepts) |
| 21 ✅ | PR track: Sponsor Relations, Events and Outreach Programs, Website and Digital Presence, Competition Presence (20 lessons, 20 concepts) |
| 22 ✅ | Bilingual error-detection drafts (D37) and ordered lists that keep their first number |
| 23 ✅ | Admins see every path and lesson unlocked (D38) |
| 24 ✅ | Blueprint redesign (D39): drafting-grid background, plain cards, yellow/navy buttons, hexagon lesson nodes with titles, solid answer verdicts |
| 25 ✅ | Dashboard to the blueprint design (greeting, telemetry stats, continue card with the stage's mini route, per-track progress), numbered side nav, even zigzag, blueprint styling on every other page, mobile overflow fix on Learn |
| Later | Java sandbox; editing paths and concepts in the panel |
