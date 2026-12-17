# Pace

A private day instrument for routines, goals, and projects. The interface stays editorial: warm paper, a serif countdown, and a landscape that follows the clock.

## Stack

TanStack Start, React 19, Tailwind CSS 4, Postgres (Neon when `DATABASE_URL` is set, PGLite otherwise).

## Local development

```bash
npm install
npm run dev
```

The app listens on port 8080 in this workspace.

```bash
npm run build
npx tsc --noEmit
node --experimental-strip-types src/lib/schedule.test.ts
```

## Data

Without a signed-in account, Pace stores everything in this browser under a private localStorage key. It does not write that record into the old shared `pace_state` row.

Signed-in accounts use `pace_private`, one row per user id. See [PRIVACY.md](PRIVACY.md).

Migrations live in `migrations/` and run with `npm run db:migrate` when `DATABASE_URL` is set.

## Android

Not built here. This environment has Java and no Android SDK, so there is no debug APK. A native shell still has to schedule alarms outside the browser. See [FEATURES.md](FEATURES.md).
