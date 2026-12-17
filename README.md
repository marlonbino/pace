# Pace

A private day instrument for routines, goals, and projects. Every recurring activity uses the same scheduler. The interface stays editorial: warm paper, a serif countdown, and a landscape that follows the clock.

## Requirements

- Node.js 22 or newer
- npm

No database is required to run locally. Postgres is used only when you set `DATABASE_URL`.

## Install and run

```bash
npm install
npm run dev
```

The dev server listens on port 8080 (`npm run dev` is `vite dev --host 0.0.0.0 --port 8080`).

## Checks

```bash
npm run typecheck
npm run build
node --experimental-strip-types src/lib/schedule.test.ts
node --experimental-strip-types src/lib/routines.test.ts
```

`npm run build` also runs `npm run db:migrate`. If `DATABASE_URL` is unset, the migration script skips.

## Environment

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string. Unset means the embedded PGLite database. |
| `VITE_AUTH_ENABLED` | Set to `false` to force signed-out local mode. Otherwise the platform auth client is used. |
| `BETTER_AUTH_URL` | Public origin for auth, injected when the app is deployed. |
| `GROK_AUTH_ISSUER`, `GROK_AUTH_CLIENT_ID`, `GROK_AUTH_CLIENT_SECRET` | Injected by the host for Google and other sign-in. Do not commit values. |

Personal records stay in this browser unless someone is signed in. A signed-in copy is one row in `pace_private`, keyed by user id. See [PRIVACY.md](PRIVACY.md) and [HANDOVER.md](HANDOVER.md).

## Android

[Download the Android beta](https://github.com/marlonbino/pace/releases/tag/android-beta-1). The first build uses a temporary debug signature. Export data before changing builds. Local data does not sync. Enabling Android notifications schedules up to 128 upcoming reminders over seven days. Reopen regularly to replenish them. Device power management can delay alerts.

The Android workflow builds a standalone Vite bundle using the Pace UI, creates a Capacitor project on the runner, runs both scheduler suites, assembles the APK and verifies the signature and SHA-256 before publishing a prerelease. For stable distribution configure durable release signing separately. The calendar was added on web after beta 1.
