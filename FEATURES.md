# Features

Status words: implemented and verified, implemented but not fully verified, partial, blocked, not implemented.

## Private workspaces

- **Implemented and verified in code and unit tests.** Anonymous and per-user localStorage keys (`storageKey` in `src/lib/schedule.ts`, used by `src/lib/pace.ts`).
- **Implemented, not fully verified.** Signed-in sync to `pace_private` (`migrations/0003_pace_private.sql`, `src/lib/pace.functions.ts`). The shared `pace_state` writer is retired.
- **Not implemented.** In-app account deletion, Google button on the You screen, and a tested two-account session. Auth itself is the platform Better Auth setup; Pace does not add a second login form.

## Clock

- **Implemented, not fully verified on a device.** Greeting, date, and the live landscape use the selected timezone (`zoneMinutes`). Closing the landscape sheet calls `goLive()`. A stored preview no longer survives a reload, which was the evening-scene / afternoon-reminder bug.
- **Partial.** Other IANA zones work through `Intl` if the name is stored. The You screen only offers Device and Nairobi.

## Scheduling

- **Implemented and verified.** Fixed and completion-based next due, 24- and 25-count overnight windows, weekday helper, quiet-hour helper, pause helper. `src/lib/schedule.ts`.
- **Implemented, not fully verified.** Snooze on the main routine sets `snoozedUntil` and leaves `routineDueAt` on the grid (`snoozePromise`). After the grace period, one missed event is recorded and the due time jumps forward. It does not mint one missed item per skipped interval.
- **Partial.** The create form still summarises an overnight window. It does not yet list every occurrence, pick weekdays, or exclude dates. Those helpers exist and are not wired through the form.

## Goals, projects, one-time

- **Partial.** Savings can be added (not only replaced), the percent can pass 100, and each add is logged. Yes/no periods, currencies other than the KSh label, and month rollover are not built.
- **Partial.** Project recovery text and Apply schedule assign a day to remaining milestones (`applyRecovery`). Dependencies, hours, and a capacity warning on the screen are not built. `overCapacityHours` is tested and unused in the UI.
- **Partial.** A one-time target can be created and completed. It is not a separate calendar.

## Today, rhythm, settings

- **Kept.** Landscape, serif countdown, mark done, snooze, undo, four tabs, plus button.
- **Partial.** Quiet hours, 12/24-hour clock, export and import JSON, and a first-run choice (fresh or sample) when this browser has no saved pace.
- **Not implemented.** Year heatmap, morning briefing, evening review, insights, search, categories, templates, notification diagnostics, repeated alarms, custom sounds.

## Installable app and Android

- **Partial.** The host already attaches a web manifest and icon. That is not a guarantee of locked-screen alarms.
- **Blocked.** No Android SDK in this environment. No Capacitor project and no APK were generated. Native alarms, channels, reboot rescheduling, and notification actions still need that project.
