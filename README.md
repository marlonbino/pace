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

## Pace Cloud

[Web](https://pace-sigma-ten.vercel.app) · [Android beta 2](https://github.com/marlonbino/pace/releases/tag/android-beta-2)

Beta 2 installs as Pace Cloud alongside the old Pace app. Export from the original app and check the JSON file before uninstalling. If the old Android WebView cannot save a file, keep the original installed. Android prevents a separate package from reading its private data.

To transfer existing data, use You → Import backup on a guest device first. Create an account on the device containing the data to keep. Sign in on the second device. An existing cloud account opens separately from the guest data. Importing inside an account replaces that workspace and syncs the change. Export a copy first.

Local use is supported without registration. Signed-in edits save locally, then sync online while the app is running, including on reconnect and foreground resume. An offline device must reconnect before its edits can appear elsewhere. Concurrent edits require choosing a copy under You. There is no automatic record merge. Sign-out returns to the local guest workspace. This beta retains local account caches. Use a trusted device.

The production API is src/routes/api.cloud.ts. Managed Neon Auth handles email and password independently of the legacy Grok OAuth flag, which stays off. Set DATABASE_URL to the project containing the managed neon_auth schema. Update the auth endpoint and trusted origin in src/lib/cloud.server.ts and the mobile production URL in src/components/pace/cloud.tsx for a different deployment. Only the server accesses Postgres. Migration 0004 adds the account-scoped revisioned backup table. Never ship DATABASE_URL in a client.

Android uses a temporary debug signing identity. Enable alerts under You and reopen regularly to refresh up to 128 notifications over the next seven days. Timing depends on Android power management. The Android workflow runs scheduler tests, a mobile layout and offline interaction check, builds the APK and verifies its signature and checksum before publishing.

Cloud integration tests create synthetic test accounts and check session isolation, conflict protection and offline transfer. Use a separate test Neon branch and test deployment for ongoing development.
