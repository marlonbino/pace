# Pace

[Open Pace](https://pace-sigma-ten.vercel.app) · [Android releases and checksums](https://github.com/marlonbino/pace/releases) · [Signing and transfer guide](release/README.md)

Pace is an offline-first planner for people balancing repeating commitments, savings goals and project deadlines. It answers two questions. What still needs my attention today? What changes if I fall behind?

## Three scenarios to try

- **An overnight routine.** Set 11 PM to 11 AM, every 30 minutes, with the first reminder after the interval. This produces 24 scheduled times. If you check off three and leave the others unanswered, 21 await review after their grace periods. Select the times you remember doing and confirm the result. Only if you confirm the remaining 21 as missed is your final result 3 of 24, or 12.5%.
- **A count goal.** Set a target of 57. Two +1 taps leave 55. Change the step for larger increments, subtract to correct progress or undo the last tap. Choose Never to preserve progress after the end date. Weekly, monthly and yearly goals archive the previous period before starting the next.
- **A monthly savings goal.** Create a KSh 30,000 goal with a start and end date. Add KSh 5,000 to reach 16.7%. Withdraw KSh 2,000 to return to 10%. A withdrawal cannot exceed the recorded balance. Pace tracks entries only and never moves funds.
- **A project at risk.** Give 12 milestones five days. The initial daily counts are 3, 3, 2, 2 and 2. Start day four with five complete and the original plan calls for five more that day. Preview **Spread the rest evenly** for four today and three tomorrow. Applying the new plan preserves the deadline and completed milestones. You can return to the original plan.

## How it works

| Area | Decisions and trade-offs |
| --- | --- |
| Today | Review overdue reminders and open the work needed to stay on schedule. The clock and greeting use the device time zone without collecting GPS coordinates. |
| Targets | Track routines, one-time reminders, multi-step projects and goals. Filter by state or type. A recurring task can have a completed check-in and another occurrence still to do. |
| Insights | Compare a period with the preceding period. Choose 5, 7, 14, 30 or 90 days, or enter exact start and end dates. Filter by reminder, result and custom hours. Both boundary minutes count. Overnight filters include the early and late hours of each selected calendar date. Lists page through five entries at a time. Totals include every matching entry. Follow-through is done divided by done, missed and skipped. Pending and snoozed records are excluded. Check the answer count before interpreting a percentage. |
| Profile | Edit identity, follow the system theme, manage notifications, choose whether to sign in, save a restore point or transfer a JSON file. |

### Reminders and deadlines

The scheduler in [routines.ts](src/lib/routines.ts) uses stable occurrence identifiers. Fixed routines keep their grid and account for elapsed eligible slots. Completion-based routines wait for a response or advance after a gap without inventing a backlog. An unanswered one-time reminder goes to review after five minutes. Replanning in [schedule.ts](src/lib/schedule.ts) uses calendar days and integer counts. A milestone is one unit of work regardless of effort. A suggested split is a planning aid, not a guarantee of capacity.

Android bundles the interface locally. Pace stores the next 40 days of eligible fixed reminders locally. Android arms one timestamp at a time and groups simultaneous reminders. Open Pace periodically to refresh this window. Profile → Alerts shows the next queued alert and links to precise alarm access when available. Completion-based routines schedule their next check-in only. Device power management, channel settings and Do Not Disturb can affect timing or sound. The browser needs an initial online visit to cache the shell. Browser alerts depend on an active app session.

### Data, recovery and account boundaries

In **Manage → Pause reminder**, enter any combination of whole days, hours and minutes, choose a local date and time, or pause until you resume manually. Review the next eligible reminder before confirming. You can change a pause or resume early from **Targets → Paused**. Paused times do not enter review or affect your score. An eligible reminder exactly at the end of a pause still runs.

Routines accept custom hours and minutes within a daily window. For example, 17 minutes from 11 AM to 1 PM gives seven reminders when the first waits for the interval. The device alert switch suppresses popups and cancels pending Android notifications, including test sounds. Scheduling and review continue. Android and browser permissions are separate from this setting.

Profile photos are center-cropped, re-encoded as 240-pixel JPEGs and included in sync and exports. Light and dark modes share a neutral primary action and use blue for progress and selection.

A fresh workspace is empty. Enter a name, skip that step or sign in to an existing account. Signing in is optional. Register from the workspace you want to use on other devices. Save your recovery code separately when enrolling your authenticator. Signing into an existing account opens that account’s separate workspace. Sign-out returns to the device workspace and retains a local account cache, so use a trusted device.

- **Sync** keeps the current account document in Neon. Changes made offline reconcile while Pace is open and online. Concurrent edits require choosing a copy. Export before resolving a conflict.
- **Save backup** creates a restore point of the synced revision. The history holds up to two distinct revisions. Ordinary sync no longer creates a history entry. Restoring a version updates the local copy and will sync to other devices.
- **File backups** are portable, unencrypted JSON. Store them securely. Review the counts before confirming a replacement. Version 4 files carry an export ID and integrity digest. Signed-in exports request an account stamp for the digest when online. A signed file needs connectivity and the original account for verification. Local, offline and legacy copies do not prove ownership. Treat only files you created as trusted. Keep the old installation until you verify the imported data.

## Development

React, TypeScript and Vite share the UI and scheduling logic across the web and Capacitor Android builds. The web deployment serves the [account API](src/routes/api.cloud.ts). The Android client calls that API over HTTPS.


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

### Deployment configuration

Use a separate Neon branch and test deployment for development. The server requires `DATABASE_URL` for the database with the managed Neon Auth schema and `PACE_MFA_KEY` for a persistent base64-encoded 32-byte encryption key. Keep both server-side. Configure the auth endpoint and trusted origin in [cloud.server.ts](src/lib/cloud.server.ts) and the Android API origin in [cloud.tsx](src/components/pace/cloud.tsx) for a different deployment. The production account flow is independent of legacy host OAuth.

### Quality checks

- [Scheduler](src/lib/schedule.test.ts) and [routine](src/lib/routines.test.ts) tests cover schedule math, overnight windows, independent reminders and recovery plans.
- [Mobile smoke tests](mobile/layout.mjs) run in Chromium against the bundled client. They cover offline check-ins, file round trips, editing, financial bounds and project progress. These are not Android hardware tests.
- [Browser interaction tests](scripts/ui-check/motion.mjs) exercise drag, swipe, keyboard-accessible actions, theme transitions and narrow screens.
- [Cloud checks](scripts/cloud-check.mjs) use synthetic accounts for owner isolation, recovery and conflict checks. [Offline transfer](scripts/ui-check/restore.mjs) verifies the result in a separate browser session.
- [Android release verification](.github/workflows/publish-pace.yml) checks the candidate digest, package, version order, certificate and published bytes.

Before distribution on a new Android device family, test the native file picker, alert channel, background delivery and in-place update with disposable data.
