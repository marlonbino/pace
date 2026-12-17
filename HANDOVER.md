# Handover

Pace is a TanStack Start app. Continue from the `main` branch of `https://github.com/marlonbino/pace`. Do not put secret values in this file or in git.

## Technology stack

- React 19 and TypeScript
- TanStack Start / TanStack Router
- Tailwind CSS 4
- Better Auth, used only when the host turns sign-in on
- Postgres through Neon when `DATABASE_URL` is set, otherwise PGLite
- Vite 8

## Project structure

- `src/routes` — the home route renders `PaceApp`
- `src/components/pace/pace-app.tsx` — screens, sheets, and forms
- `src/components/pace/use-pace.ts` — clock, local save, optional account sync
- `src/components/pace/landscape.tsx` — the illustrated sky
- `src/lib/routines.ts` — one scheduler for every recurring activity
- `src/lib/schedule.ts` — slot math, windows, distribution, quiet hours
- `src/lib/pace.ts` — the saved document, migration from the old single-routine shape, and the functions the UI calls
- `src/lib/pace.functions.ts` — server functions for the private row
- `migrations` — SQL applied in filename order
- `src/styles.css` — the visual tokens

## Application architecture

The UI is one client component with four tabs: Today, Targets, Rhythm, You. Sheets hold creation, editing, and detail. There is no separate data-fetching layer for the day itself.

`PaceData` is the document. Recurring work lives in `routines: Routine[]`. Goals, projects, and one-time tasks live in `extras` and the savings and milestone fields. `tick` calls `reconcileAll`, which runs `reconcileRoutine` on each routine and threads the event list forward so ids stay unique.

Creating, editing, pausing, or deleting a routine maps that id only. The tests in `src/lib/routines.test.ts` cover two overlapping routines.

Older saves had one hard-coded routine plus water and book fields. `parseRoutines` turns that shape into routines on load, and lifts any `repeat` extra into the same list. After that, water and book are ordinary routines if they were in the old document. A fresh workspace (`emptyPace`) starts with one routine and does not invent the sample pair.

## Database schema

`migrations/0002_pace.sql` created a single shared `pace_state` row and `pace_events`. The app no longer reads or writes those tables.

`migrations/0003_pace_private.sql` creates:

```sql
pace_private (
  user_id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
)
```

`loadPrivatePace` and `savePrivatePace` require the signed-in user and use `where user_id = that id`. `deletePrivatePace` deletes only that row.

Local mode uses `localStorage` keys from `storageKey` in `src/lib/schedule.ts`: `pace.v2.anon` or `pace.v2.user.<id>`.

## Authentication

Auth is the platform Better Auth setup in `src/lib/auth`. Pace does not implement its own password store. With auth off, or when nobody is signed in, nothing is uploaded. The dev fallback user is not treated as an account, so it does not sync.

## Scheduling engine

`src/lib/routines.ts`

Each routine has its own interval, fixed or completion-based mode, weekday list, overnight window, excluded dates, grace, snooze, priority, alert style, pause window, and due time.

Fixed mode records every elapsed slot. Slot ids are `<routineId>:<timestamp>`. A second pass does not duplicate them. Completion-based mode records one missed current slot, then starts the next interval from now. A pause suppresses misses for that routine only. Quiet hours are global and skip the alert unless that routine's priority is high. `alert: "silent"` skips the browser notification and still opens the in-app sheet.

## Notifications

The page asks for `Notification` permission from You. A due routine fires while the tab is open. If the document is hidden and permission is granted, it also calls the browser Notification API, unless the routine is silent or quiet hours apply. This is not a service-worker alarm and it does not ring after the browser has been closed. There is no custom sound file and no vibration API wired up.

## Environment variables

See the table in `README.md`. Never commit `DATABASE_URL` or auth client secrets. The deploy host injects them.

## External dependencies

Runtime dependencies are in `package.json`. The notable ones are TanStack Start, React, Tailwind, Better Auth, `pg`, and PGLite. There is no Capacitor or Android Gradle project.

## Automated tests

```bash
node --experimental-strip-types src/lib/schedule.test.ts
node --experimental-strip-types src/lib/routines.test.ts
npm run typecheck
```

`npm test` runs the template's auth and app-data tests. It does not yet include the Pace files, because those are plain scripts rather than `node:test` files.

The routine test checks two fixed grids (30 minutes vs 60 minutes), an edit that must not move the other due time, a pause that must not add misses to the paused routine, deletion of one routine, and two overnight windows that each record 24 distinct slot ids.

## Outstanding technical debt

- `PaceData` still mirrors the soonest routine onto `activityName`, `interval`, and `routineDueAt` so older fields stay filled. New code should read `routines`.
- Savings, the demonstration project, and one-time tasks are not yet first-class records with the same lifecycle as routines.
- Account sync sends the whole document. It does not merge field by field if two devices edit while offline.
- The client bundle still pulls server function modules. That is how TanStack Start is wired here. It makes the production bundle large.
- Heatmap days use the browser's local midnight, not the selected IANA zone.

## Known limitations

- Browser notifications stop when the page is closed.
- Two live accounts were not signed in against Neon in this environment. Isolation is the `user_id` predicate, not a recorded two-user session.
- No Android SDK, so no APK.
- Occurrences from before a routine's `countedFrom` are not backfilled.

## Remaining implementation tasks

- A real month calendar, not only the agenda list and the 16-week heatmap.
- Per-routine notification sounds, vibration, and repeated alarms.
- Goal periods beyond the savings archive (quarter, year, custom currency).
- Project effort, dependencies, and an on-screen capacity warning.
- Offline queue with conflict handling for account sync.
- Move `schedule.test.ts` and `routines.test.ts` into `npm test`.
- An Android shell only after the SDK is available. Do not invent Gradle output.

## Continuing outside Grok

```bash
git clone https://github.com/marlonbino/pace.git
cd pace
npm install
npm run dev
```

Open `http://127.0.0.1:8080`. Copy `.env` yourself if you have a database or auth credentials. Run the two Pace scripts above before changing `src/lib/routines.ts`. Keep visual changes inside `src/styles.css` and the existing sheet layout. Do not add a new primary navigation item for a feature that can live in a sheet.
