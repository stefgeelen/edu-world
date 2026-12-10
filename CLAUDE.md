# Leapio — Claude Code Context

## Stack
- **React 18.3** + **TypeScript 5.8** + **Vite 8** (SWC, Rolldown)
- **React Query 5.83** for server state
- **Supabase 2.101** for DB, auth, and edge functions
- **React Router 7.18** (declarative mode, `react-router-dom`) with lazy-loaded routes
- **React Hook Form 7.61** + **Zod 4.6** for forms
- **Framer Motion 12.38** for animations
- **Sonner 1.7** for toast notifications
- **Shadcn + Radix UI** for accessible components
- **Vitest 4.1** + **@testing-library/react 16** for tests

## Project Structure
```
src/
  screens/       # Full-page components (41 files, incl. 22 exercise types)
  components/    # Reusable UI (ui/, exercise/, feedback/, figma/)
  hooks/         # Custom hooks for data fetching and game logic
  context/       # AuthContext, GameContext, CelebrationContext
  routes/        # appRoutes, adminRoutes, parentRoutes, publicRoutes
  data/          # Static config (avatars, badges, buddyMessages, difficulty)
  lib/           # Utilities (errorMessages, confetti, speech, utils)
  types/         # game.ts, stage.ts
  integrations/  # Auto-generated Supabase types
  test/          # Vitest tests (98 files, see Running Tests)
```

## Auth Flow
1. `/toegang` (`LOGIN_PATH`; `?registreren` = `SIGNUP_PATH` opens the Registreren tab; `/auth` redirects to `/`) — sign up/login (email + password, or Google). **Open beta switch (since 18 Nov 2026):** `registration_settings.open`, set in Admin → Beta ("Registratie", `admin_set_registration_open`), read everywhere via `useRegistrationOpen` (also logged out). Open: anyone can register, and `/` and `/beta` show "Gratis starten" + "Inloggen" instead of the waiting-list form (`BetaSignupForm` renders a start card). Closed (the default): a new account only for an email an admin gave access (`beta_signups.access_granted_at`, set only by `admin_grant_beta_access`; being on the waiting list is not enough since 10 Dec 2026, `20261210160000_security_low_priority.sql`) and the site does not link the login. The trigger on `auth.users` (`enforce_beta_signup_list`) checks the switch first; see `20261118120000_open_registration_switch.sql`. Existing accounts are unaffected. **"De beta is open" mail:** Admin → Beta sends it once to every list address without an account (edge function `beta-open-announcement`, admins only, only while open, batches of 50, `beta_signups.open_mail_sent_at`; a Brevo refusal releases the rest and stops). The admin gives someone access in Admin → Beta ("Toegang geven" for a new email, source `admin · toegang`, or "Geef toegang" on a waiting-list row). A signup on the beta form gets one confirmation mail ("je staat op de wachtlijst", no invite): edge function `beta-signup-confirmation` via the Brevo API (secret `BREVO_API_KEY`), at most once per address (`beta_signups.confirmation_sent_at`), only within 15 min of signing up; admin-added rows get none.
2. `/auth/setup-pin` — set 4-digit parental PIN (stored via Supabase, verified via `useParentPin`)
3. `/app/add-child` — create child profile (inserts to `children` table)
4. `/app` — redirect only (`AppStart`): to `/app/add-child` if no child, to `/app/wie-speelt-er` if several children can play and the device doesn't know who, to `/app/kies-je-buddy` (`ChooseBuddy`) if the child never chose a Buddy or a new school year started, else `/app/home`
5. `/app/home` — the Buddy's room: the home screen of the app

## Child App Model (since Oct 2026)
Caring for the Buddy is the game; exercises are how you care for it. **Two tabs** (`TabBar`), hidden during onboarding and exercises; **no map**.
- Tab 1 `/app/home` (`BuddyRoom`, where the app opens) — the Buddy, Care Actions, Munten, Shop, growth countdown. Same dark night-sky look as tab 2 (stars only, no scene image); the Shop too.
- Tab 2 `/app/dashboard` (`Dashboard`, dark starry style, Buddy-centred since 24 Nov 2026) — a top bar with the child's Munten and the parent portal (lock; logging out lives only in the parent portal, behind the PIN), then the Buddy big with a speech bubble (greeting, how many **Wishes** are left, one star per wish), then **Snel starten** (open wishes first, then fresh types: `quickStarts`): the first one as the big orange "Speel!" button, the next three as tiles (a wish tile has a gold border and a star; no separate wish list), then "Alle oefeningen", the trophy room (a compact strip; on desktop a larger showcase; opens `/app/badges`) and parent rewards, in a column beside the Buddy on desktop.
- `/app/oefenen` (`Practice`, same dark style) — one tile per *type* of exercise (route family, e.g. `/exercises/clock`), grouped by subject (`SUBJECTS` in `src/data/exerciseTypes.ts`: Rekenen, Lezen, Schrijven, Meetkunde, Andere). The child always picks. Shared dark pieces: `src/components/dashboard/Vitrine.tsx`.
- Exercise screens share their look: `ExercisePrompt` (one task line under the header), `ExerciseActionBar` + `CheckButton` ("Controleer") + `ClearButton` ("Wis") at the bottom (`src/components/exercise/ExerciseParts.tsx`), and `SpeakerButton` in the reading exercises. An exercise that first lets the child pick what to practise (Helft en dubbel, Lijnen en hoeken) uses `ExerciseModePicker`; Tafels has its own table picker. No mascot or Buddy corner inside exercises.
- **Uitleg (Buddy explains):** the child's Buddy sits in the `ExerciseShell` header (`ExplainButton`). Only on a tap it says the explanation of the exercise and, in arithmetic, the current question (`explain` prop; texts in `src/data/exerciseExplanations.ts`, agreed in `docs/uitleg-oefeningen.md`). Tapping again, tapping anything else, or the next question stops it. Reading exercises never read aloud what the child must read; counting exercises don't say the count.
- Exercises return, when finished or closed, to the screen they were started from: the dashboard (Snel starten) or `/app/oefenen`. Dashboard if unknown (e.g. opened from a link).
- **Munten** are the only currency. Repeating a type on the same day pays less: 8, 8, 4, 2, 1, 1… (resets daily). **Wishes**: up to 3 types per day, +5 the first time today.
- **Buddy**: Nootje, Vosje, Prikkel or Loeka (`BUDDY_SPECIES` in `src/lib/buddy/species.ts`: fixed name, intro, one image per mood; lines in `src/data/buddyMessages.ts`). Stored as `buddy_states.species`. Chosen at the start and then once per school year (stay or swap; Munten, inventory and growth carry over) via the `buddy_choose` RPC, which enforces the once-per-school-year rule (`species_school_year`, school year = the year it starts in September). See `supabase/migrations/20261009150000_buddy_species_choice.sql`. Shown in the room, the dashboard header, the exercise speech bubble (`useGame().buddy`) and the parent portal. The old study-buddy avatars are gone.
- **Growth**: `buddy_states.growth_stage` −2..18 = (grade − 1) × 3 + calendar trimester (sep–dec, jan–mar, apr–aug); −2..0 = 3de kleuterklas. Never goes back within a grade. Care has no influence.
- **No XP** (since 25 Oct 2026, `20261025160000_remove_xp.sql`): `children.xp/level/pending_promotion`, `child_progress.total_xp`, `exercises.xp_reward` and the `trimester_progress` table are gone. The streak stays (badge `fire-streak`, parent list), invisible to the child. Parent rewards count every exercise fully, repeats included.
- **Parent portal, child detail** (`ParentChildDetail`): two tabs, kept in `?tab=`: **Hoe gaat het?** (Aandachtspunten, the last 7 days from `exercise_attempts`, per-subject progress, Tafels) and **Leerstof** (Leerjaar, Leesthema, Tafels, Trimester access).
- **Game-over pays nothing.** Losing all 3 hearts never calls `complete_exercise` (no Munten, parent-reward progress or badges), in every exercise; the screen just navigates back. Only a finished run (all questions right, 1–3 hearts left → 1–3 stars) goes through `complete_exercise`.
- **Aandachtspunten** (parent portal, `ParentChildDetail` via `useChildInsights`): per exercise row (type + grade + stage), over its last 10 tries. A try is a *struggle* when finished with 1 heart (stars 1), game-over, or closed with the X after at least one answer. Flagged when ≥2 tries and struggles ≥ half; red at ≥ 75%. Game-overs and abandons are saved by `ExerciseShell` into `exercise_incomplete_attempts` (`record_incomplete_exercise` RPC, pays nothing); `child_exercise_insights` RPC merges them with `exercise_attempts` — see `supabase/migrations/20261009120000_exercise_struggle_insights.sql`. Closing the browser mid-exercise is not caught. Before 9 Oct 2026, picture-word and sound-house stored game-overs as 1-star attempts.
- **Meetkunde** (since 14 Oct 2026, `subject_type` 'geometry'): first exercise Lijnen en hoeken (`/exercises/geometry-terms`, grade 2 only), after the class worksheet "Blok 2: Meetkunde": soorten lijnen; punt, rechte, lijnstuk and their names (punt A, rechte b, lijnstuk [CD]); hoekpunt, benen, hoek (tap in the drawing); evenwijdige and (loodrecht) snijdende lijnen, partly on drawn things. Figures are computed in `src/lib/geometryQuestions.ts` and drawn by `GeometryFigure`. **Since 1 Dec 2026 (in Test)**, after the worksheet "Blok 4: Meetkunde": **Dichtbij of ver** (`/exercises/near-far`): "photos" of the child's own Buddy in one flat SVG scene (goal, tree or house), a photo = a crop of that scene (`src/lib/nearFarQuestions.ts`, `NearFarPhoto`); and **Wat zie je?** (`/exercises/viewpoint`): a table from above with 4 numbered spots, the side view from each spot computed (left/right, near/far, hidden things) in `src/lib/viewpointQuestions.ts` and drawn by `ViewpointFigures` (`TablePlan`, `TableSideView`); every layout gives 4 different pictures (`viewsDiffer`). Both: 6 fixed questions, no mode picker and no config, loop in `useAnswerRun`, buttons in `ChoiceButtons`. See `supabase/migrations/20261201190000_geometry_near_far_viewpoint.sql`.
- **Lezen per thema** (since 25 Oct 2026, 1ste leerjaar only): 10 reading themes; a word or sentence only uses letters of the child's theme and earlier (`src/data/readingThemes.ts`, agreed in `docs/lezen-per-thema.md`). Theme = `children.reading_theme` (parent's pick in the portal, `ReadingThemeCard`) or else the calendar (`reading_theme_for_date`, same dates as `calendarReadingTheme`); `child_reading_theme` RPC, `useReadingTheme` in the screens. `exercises.from_reading_theme` hides an exercise until that theme (Prent & Woord 3, Zinnendokter 5) and keeps it out of trimester unlocking. New exercise Woordenmaker (`/exercises/word-maker`). Other grades and Herhalen get theme 10. Never name the reading method or its publisher in the app or repo. See `supabase/migrations/20261025120000_reading_themes.sql`.
- **Tafels per periode** (since 25 Oct 2026, 2de leerjaar): each maal- and deeltafel opens on a fixed school-year date (`times_table_schedule()`; from 1 Oct: 10, 2 … from 11 May: all). The parent can open a maal- and/or deeltafel earlier in Leerstof → Tafels (`TimesTablesAccessCard`, `children.extra_times_tables` / `extra_division_tables`). `child_times_table_access` RPC → `useTimesTableAccess`; `ExerciseTimesTables` offers only open tables (a deeltafel alone = only divisions) and falls back to `exercises.config` offline. Tafels is hidden while no table is open (September). Herhalen (grade 3+) gets all. See `supabase/migrations/20261025230000_times_table_calendar.sql`.
- **Test exercises** (since 14 Oct 2026, `exercises.admin_only`): an exercise in test exists only for admins — the SELECT policy hides the row, `_child_practice_options`/`_child_review_options` skip it (also when counting stage unlocks), and a trigger on `exercise_attempts` refuses tries by anyone else. The admin plays it with their own child under `/app/oefenen` (label "Test"); never a Wish or Snel starten. Switched per family in Admin → Oefeningen ("Test" / "Live"). Start a new exercise's migration with `admin_only = true`. See `supabase/migrations/20261014180000_admin_test_exercises.sql`.
- **3de kleuterklas** (since 25 Oct 2026, in Test; plan in `docs/kleuters-3de-kleuterklas.md`): `children.grade = 0`, label in `GRADE_LABELS`. Switch `kindergarten_settings.mode` ('admins' = Test, 'all' = Live) in Admin → Oefeningen, read via `useKindergarten`/`useKindergartenMode`; a trigger on `children` refuses grade 0 for non-admins while in Test. A kleuter sees only `exercises.grade = 0`: Hoeveel? (`/exercises/how-many`), Meer of minder (`/exercises/more-less`), Cijfer bij aantal (`/exercises/number-match`), all in Test; questions in `src/lib/kleuterRekenen.ts` (route :id = trimester: tot 5/7/10), shared loop `useTapRounds` (says every question by itself), groups drawn by `CountGroup`. Language: Rijmen (`/exercises/rhyme`), Beginklank (`/exercises/first-sound`), Klanken plakken (`/exercises/blend`), emoji pictures and sounds in `src/data/kleuterTaal.ts`, one screen `PictureChoiceExercise`; questions use the recorded sounds. Outside exercises: kleuter tiles show a picture (`exerciseTypePicture`), and `useKleuterSays` lets the Buddy say the dashboard greeting and the ChooseBuddy question to a kleuter (`useIsKleuter` = grade 0). Growth stages −2..0 are the kleuterklas; when Live the forms shift one grade (kleuter = Baby, 6de = Meester), see `growthForm(stage, name, kindergartenLive)`. See `supabase/migrations/20261025180000_kindergarten_grade.sql`.
- **Several children per account.** Packages (`subscriptions.plan`): Gratis 1, Basis 2, Familie 5, School onbeperkt (`plan_max_children`; only while `active`/`trialing`, else 1). Upgrades are requested by mail; the admin sets them in Admin → Gebruikers (`admin_set_subscription`). Extra children are **paused** (`children.paused`, only written by `sync_paused_children`: the parent's `keep_active` picks first, then the oldest). Paused children cannot finish exercises, earn or spend; their Buddy is frozen. The parent picks who plays in Mijn Kinderen (`set_active_children`). See `supabase/migrations/20261009200000_who_is_playing_and_paused_children.sql`.
- **Wie speelt er?** (`/app/wie-speelt-er`, `WhoIsPlaying`): `AppStart` sends there when more than one child can play and this device does not remember who (`src/lib/playingChild.ts`, localStorage per parent). `useCurrentChild` follows that pick, else the oldest non-paused child. The dashboard shows a "Wissel" button when there are several children. A child that never chose a Buddy goes to `ChooseBuddy` after being picked; the parent never picks the Buddy.
- All of this is decided server-side: `practice_menu` RPC (pickable exercises, payouts, wishes) and `complete_exercise` — see `supabase/migrations/20261001120000_buddy_centred_practice.sql`. The client only displays it.
- **One payout per run** (since 14 Oct 2026, `20261014210000_lock_down_child_functions.sql`): `complete_exercise` is a thin wrapper that takes `p_client_attempt_id` (one id per mounted exercise screen, sent by `useCompleteExercise`) and returns the first result again on a repeat. The game rules live in `_complete_exercise_core` — change them there, never by redefining `complete_exercise` with the old 7 arguments. `useCompleteExercise().mutate` runs once per mount.
- **Pushmeldingen voor ouders** (since 24 Oct 2026, Web Push only, no mail): two kinds — the Buddy misses the child (Buddy speaks: Need critical → ill → gone, the last pointing to revive in the parent portal) and a new red Aandachtspunt (Leapio speaks, with a tip; once per exercise per 60 days). At most 1 per parent per day and 3 per 7 days, Buddy first; only ma/di/do/vr 16:00–18:30, wo 13:00–18:30, za/zo 10:00–18:00 (Brussels). All rules in `push_claim_due` (`supabase/migrations/20261024120000_parent_push_notifications.sql`); pg_cron calls edge function `send-push-notifications` every 15 min inside the window (shared secret Vault `push_cron_secret`, made by the migration, read via `_push_cron_secret()`; VAPID keys as function secrets, public key also in `src/lib/pushConfig.ts`). Switch in Admin → Meldingen (`push_settings.mode`: off / admins / all) plus stats. Asked once after the PIN (`/auth/meldingen`, `SetupNotifications`), and in Mijn account → Meldingen (per-kind switches, test notification); `PushNudge` on Mijn Kinderen for parents who skipped. iPhone/iPad only from the home screen. `public/sw.js` handles push only (no fetch handler).
- Paths live in `src/routes/paths.ts` (`APP_PATHS`; `startExerciseFrom(origin)` before opening an exercise, `exerciseExitPath()` to leave it, kept in sessionStorage). Old URLs (`/app/map`, `/app/stage/*`, `/app/buddy-room`, `/app/progress`) redirect.

**Session:** Supabase handles localStorage persistence + auto token refresh.  
**PIN:** Verified and stored in `sessionStorage` via `useParentPin`. Cleared on auth state change. Since 10 Dec 2026 (`20261210120000_security_hardening.sql`) only the server functions touch `parent_pins`; 5 wrong tries lock it server-side (1 min, doubling, max 60); changing a PIN (`/auth/setup-pin?change=1`) needs the current one unless the parent logged in ≤ 10 min ago ("Code vergeten?" → `pinReset`, `afterLoginPath`). `?redirect=` values go through `safeInternalPath`. The paid edge functions count calls per account per day (`claim_api_call`: speech 600, digit 400; admins unlimited).  
**Server-only fields:** `exercise_attempts` and `child_badges` have no client write policies (only `complete_exercise` writes them); triggers keep `children.organization_id` and the progress fields of `rewards` (`current_progress`, `is_completed`, `completed_at`) away from direct client writes (`current_user` 'authenticated'/'anon'). Deleting an `auth.users` row also deletes that account's `feedback`, `rewards` and `beta_signups` row (`cleanup_deleted_user`).  
**CSP (since 10 Dec 2026):** `Content-Security-Policy` in `vercel.json` allows only our own origin plus Google Fonts, the Supabase project (https + wss), `images.unsplash.com` (Prent & Woord) and `data:`/`blob:` for images and audio; no inline scripts, no `eval`. A new outside script, image, font, API or embed stays blocked until its origin is added there; check the browser console for "Content Security Policy" after adding one.  
**Protected routes:** `<ProtectedRoute>` checks `user && !loading`. `<AdminRoute>` additionally checks `user_roles` table.
**Admin panel (`/admin`, `ADMIN_PATH`, since 1 Dec 2026):** linked nowhere in the app (no button in the dashboard or parent portal, no back arrow in the panel); the admin types the URL in the browser. `AdminRoute` always shows its own login window first, also when someone is already logged in (`AdminLogin` in `src/screens/admin/AdminLogin.tsx`: e-mail + password or Google, no registration, no PIN; a logged-in user's e-mail is filled in). That login unlocks the panel for that user in memory only (`src/lib/adminUnlock.ts`): a reload, a new tab or leaving `/admin` locks it again. Then an error ("Geen toegang", `AdminNoAccess`) for an account without the admin role. Google from the admin login comes back to `/admin` via `rememberAdminReturn`/`isAdminReturn` (sessionStorage) in `AuthCallback`, which unlocks. "Uitloggen" in the panel stays on `/admin`. The unlock only guards the screen; the data stays guarded server-side. Not meant for the home-screen app (no address bar).

## Design System
**No AI-looking imagery:** no painted or photo-like scene backgrounds (the forest image was removed on 24 Nov 2026 for this); the night sky stays flat colour + stars, decoration comes from the Buddy art, icons and colour. Three looks, never mixed: **child app** (dark night sky, Nunito, gold + green), **parent portal & admin** (light, slate/blue, indigo for admin), **website** (`lp-*` tokens, Outfit/Figtree). Read `docs/design-system.md` before building or restyling a screen; reuse `VITRINE`/`DARK_ROW`, `ExerciseParts`, `BuddyBubble`, `TabBar` instead of copying classes. The browsable version is the Leapio Design System artifact (link in that file); update both when the style changes.

## React Query Conventions
- Query keys: always arrays, scoped by resource + user/child ID, e.g. `['my-child', user?.id]`, `['game-badges', child?.id]`
- Every mutation **must** call `queryClient.invalidateQueries()` on success
- Mutations use `onError` for error toast, `onSuccess` for invalidation + navigation
- No global `staleTime` or `retry` config — React Query defaults apply

## Supabase Conventions
- All queries check `if (error) throw error` — never swallow silently
- Auth state managed in `AuthContext` via `onAuthStateChange` (with cleanup)
- DB types are auto-generated at `src/integrations/supabase/types.ts` — never hand-write DB types
- RPC calls used for complex operations: `supabase.rpc('complete_exercise', {...})`

## Error Handling
- `mapDbError(err)` — converts Supabase DB errors to Dutch user messages
- `mapAuthError(err)` — converts Supabase auth errors to Dutch user messages
- `isSubscriptionLimitError(err)` — detects limit errors (shows modal, not toast)
- Top-level `<ErrorBoundary>` catches render errors with forest-themed fallback
- `<ParentErrorBoundary>` wraps all parent portal routes
- No Sentry or external error reporting — errors only log to console

## Known Bug Patterns to Watch For

### React Query
- Mutation succeeds but never calls `invalidateQueries` → stale UI
- Navigate away before invalidation resolves → wrong screen data on return
- Query key missing a scope variable (e.g. `childId`) → data leaks between children
- Over-invalidation in admin mutations (invalidates all `admin-*`) — acceptable but wasteful

### Supabase / Auth
- `onAuthStateChange` fires before `getSession` resolves → brief logged-out flash
- PIN session (`sessionStorage`) not cleared on tab close → stale PIN access
- RLS policy denials are silent (Supabase returns empty data, not an error) — check for `data === null` unexpectedly
- Edge function calls (`supabase.functions.invoke`) have no timeout config

### React / State
- `useEffect` with `// eslint-disable-next-line react-hooks/exhaustive-deps` → intentional stale closure, verify it's correct
- Hard-coded `setTimeout` delays (1500–1800ms) in exercises — not cancelled on unmount, can fire after navigation
- Canvas exercises add many `document` event listeners — verify all are removed in cleanup

### Routing
- `AppStart` redirects to `/app/add-child` if there is no child — timing-sensitive, requires cache to be invalidated before navigation
- Lazy-loaded routes share a single `<Suspense>` fallback — one broken import silently shows spinner forever

### Forms
- Auth forms use manual validation (not Zod) — inconsistent with React Hook Form + Zod used elsewhere
- Form state not reset after failed submission in some screens

## Keeping the FSD and TSD current
After every commit, the git hook `.githooks/post-commit` starts `scripts/doc-sync.sh` in the background. It runs the `doc-sync` agent (`.claude/agents/doc-sync.md`, Sonnet, headless `claude -p`) over all commits since the last run (`.git/doc-sync/last-reviewed`). The agent updates the FSD (`../../Functional specs/`) and `docs/technical-spec.md` where needed. It never commits; its edits stay in the working tree. Docs-only commits are skipped, and so is anything during a rebase or merge. A macOS notification gives the one-line result; the log is in `.git/doc-sync/log.txt`.
- Turn on per clone: `git config core.hooksPath .githooks` (not versioned). The `claude` CLI must be logged in.
- Skip once: `LEAPIO_DOC_SYNC=0 git commit …`. Dry run: `DRY_RUN=1 scripts/doc-sync.sh`.

## Flowtests and the QA-flow agent
The same post-commit hook also starts `scripts/qa-flow.sh` in the background: it resets the **local** Supabase (Docker, `supabase start`; all migrations + `supabase/seed.sql`), runs the Playwright flowtests in `e2e/flows/` (mobile Chromium) and sends a macOS notification. When a flow breaks, gets more complex, or the commits touched screens/routes/migrations, the `qa-flow` agent (`.claude/agents/qa-flow.md`, Sonnet) explains the cause and writes `e2e/.results/rapport.md`; it only ever edits `e2e/`. Flow map and gaps: `e2e/FLOWS.md`; complexity budgets (taps, fields, screens per flow): `e2e/budgets.json`. CI runs the same set in `.github/workflows/flows.yml`.
- Tests never reach production: `e2e/support/localSupabase.ts` refuses any non-local Supabase URL and the browser blocks every non-local request.
- Manual: `npm run test:flows` (with reset) · `npx playwright test --ui` · `/qa-flow` · `/qa-flow verken <gebied>`. Script: `FORCE=1 scripts/qa-flow.sh`, `NO_AGENT=1`, `NO_RESET=1`. Skip once: `LEAPIO_QA_FLOW=0 git commit …`. Log: `.git/qa-flow/log.txt`. Docker not running → skipped locally, CI still runs.
- Write flowtests with `e2e/support/fixtures.ts` (`flow.start/open/tap/fill/type/end` count what the user does; `db` is a service-role client on the local DB) and the helpers in `e2e/support/helpers.ts`. New flow → add it to `budgets.json` and `FLOWS.md`.
- **Reference data that was missing from migrations:** `badges` (now in `seed.sql`) and 32 `exercises` rows incl. all of grade 1 (now in `20261122150000_exercise_catalogue_backfill.sql`, a no-op in production). Rows added to production by hand break the local DB and CI again: put new catalogue rows in a migration.

## Running Tests
```bash
npm test          # run all tests (Vitest)
npm run lint      # ESLint
```

**What has tests** (98 test files under `src/test/`, ~870 cases):
- All 14 exercise screens, plus `Exercise`, `ChooseBuddy`, `BuddyRoom` (incl. first-visit tour, growth), `Dashboard`, `TabBar`, `Practice`, `BuddyShop`, the Prijzenkast (badge screens), app-route redirects, and the admin + parent portals
- Auth flow (`Auth`, `AuthContext`, `ProtectedRoute`, `AdminRoute`, PIN session, password validation)
- Data hooks (`useCompleteExercise`, `usePracticeMenu`, `useChildInsights` (struggle rule), `ExerciseShell` (saving game-overs/abandons), `useDifficultyLevel`, `useExerciseId`, `useExerciseState`, `useAdminRole`)
- Buddy care system (`buddyState`, `buddyCatalog`, `useBuddy`) — decay/illness/death rules, shop economy, catalog integrity, RPC plumbing
- Pure logic (`generateMathQuestion`, `gradeFromAge`, `seededRandom`, `errorMessages`, `addChildLogic`, Buddy growth + payout copy)
- E2E: `e2e/flows/` (Playwright against a local Supabase) — onboarding, starting/finishing an exercise, game-over, parent portal + PIN, Wie speelt er (see `e2e/FLOWS.md`)

**What still has NO tests:** landing pages, `ResetPassword`, `AuthCallback` beyond its return to `/admin`, and `SetupParentPin` beyond its session guard; `GameContext` / `CelebrationContext`; the `useSpeech` hook itself beyond its audio cache, online-status, install-prompt and exercise-config hooks.

**Conventions:** shared helpers live in `src/test/testUtils.tsx` (`createTestQueryClient`, `queryWrapper`, `fakeSupabaseChain`). Mock Supabase/auth at the module boundary and assert on behaviour, not implementation. Anchor time-sensitive fixtures to `Date.now()` — hooks that tick against the real clock will decay a fixed past timestamp out from under the test.

## High-Risk Files
| File | Why |
|------|-----|
| `src/context/AuthContext.tsx` | Session state, auth gate for whole app |
| `src/hooks/useCompleteExercise.ts` | Persists progress, triggers 13 query invalidations |
| `supabase/migrations/20261001120000_buddy_centred_practice.sql` | `practice_menu` + `complete_exercise`: unlocking, payouts, wishes, growth — covered end-to-end by `e2e/flows/oefenen.spec.ts` against the local DB |
| `src/screens/ExerciseWriteNumber.tsx` | Canvas + edge function + complex state machine |
| `src/screens/ExerciseNumberLine.tsx` | 618 lines, drag interactions, pointer events |
| `src/screens/ExerciseClock.tsx` | Pointer drag, potential missing listener cleanup |
| `src/hooks/useParentPin.ts` | Security-critical PIN verification |
| `src/routes/appRoutes.tsx` | All game routes, lazy loading, Suspense |
| `src/screens/AddChild.tsx` | Onboarding step — must invalidate cache before nav |
| `src/screens/AppStart.tsx` | Timing-sensitive redirect logic |
