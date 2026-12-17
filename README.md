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

## Pace 0.3.1

[Web](https://pace-sigma-ten.vercel.app) · [Android builds and checksums](https://github.com/marlonbino/pace/releases)

A new installation starts empty. The Android bundle runs offline immediately. Open the web home page online first to cache it. Data stays on the device unless you choose an account or export it. The landscape and routines use the device time zone. Enable automatic time zone on your device to follow travel. Pace does not collect GPS coordinates.

Under You, create an account from the workspace you want to back up. Signing in to an existing account opens a separate workspace. Signed-in changes sync automatically when Pace is open and online, including on reconnect and foreground resume. Sync now triggers an immediate check. Concurrent edits require choosing a copy. Sign-out returns to the guest workspace and retains the account cache on this device. Use a trusted device.

Migration 0005 retains up to four previous revisions per account alongside the latest. You → Previous backups restores a revision locally and automatic sync saves it as a new revision. Export first to preserve unsynced changes. Local export format 3 accepts format 2 imports.

The production API is src/routes/api.cloud.ts. Managed Neon Auth handles email and password independently of the legacy Grok OAuth flag, which stays off. Set DATABASE_URL to the project containing the managed neon_auth schema. Update the auth endpoint and trusted origin in src/lib/cloud.server.ts and the mobile production URL in src/components/pace/cloud.tsx for a different deployment. Only the server accesses Postgres. Migration 0004 adds the account-scoped revisioned backup table. Never ship DATABASE_URL in a client.

Android uses a temporary debug signing identity. Keep the previous package installed until you have checked the transfer. These beta packages can install alongside older versions. Enable alerts under You and reopen regularly to refresh up to 128 notifications over the next 40 days. Timing depends on Android power management. The Android workflow runs scheduler tests, a mobile layout and offline interaction check, builds the APK and verifies its signature and checksum before publishing.

Cloud integration tests create synthetic test accounts and check session isolation, conflict protection and offline transfer. Use a separate test Neon branch and test deployment for ongoing development.
