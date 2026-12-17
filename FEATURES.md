# Features

Status words: implemented and verified, implemented but not fully verified, partial, blocked, not implemented.

## Private workspaces

- **Implemented and verified in code and unit tests.** Anonymous and per-user localStorage keys (`storageKey` in `src/lib/schedule.ts`, used by `src/lib/pace.ts`).
- **Implemented, not fully verified.** Signed-in sync to `pace_private` (`migrations/0003_pace_private.sql`, `src/lib/pace.functions.ts`). The shared `pace_state` writer is retired.
- **Not implemented.** A Google button on the You screen, and a tested two-account session. Deleting the signed-in row is described under Privacy. Auth itself is the platform Better Auth setup.

## Clock

- **Implemented, not fully verified on a device.** Greeting, date, and the live landscape use the selected timezone (`zoneMinutes`). Closing the landscape sheet calls `goLive()`. A stored preview no longer survives a reload, which was the evening-scene / afternoon-reminder bug.
- **Partial.** Other IANA zones work through `Intl` if the name is stored. The You screen only offers Device and Nairobi.

## Scheduling

- **Implemented and verified.** `src/lib/routines.ts` is the only reconciliation path. Each routine has its own fixed or completion-based mode, weekdays, overnight window, excluded dates, grace, snooze, pause, priority, and alert style. Two overnight routines in the test each record 24 slot ids, 48 in total. Pausing or editing one does not move the other. Deleting one leaves the other.
- **Implemented, not fully verified in the browser.** The form creates and edits a routine by id. The old water and book rows are sample routines in the document, not branches in the engine. A fresh start has a single routine.


## Goals, projects, one-time

- **Partial.** Savings still add in KSh. Closed months are archived separately, and carry-over is optional. A goal can be money, a count, or yes/no. There is no quarterly engine and no currency picker beyond the KSh label.
- **Partial.** Apply schedule still assigns days. Estimated hours, dependencies, and a capacity warning on screen are not built. `overCapacityHours` remains a tested function.
- **Partial.** One-time reminders, search, duplicate, and an agenda list exist. Rhythm has a sixteen-week heatmap, and Today opens a briefing counted from real routines. There is still no month grid.

## Privacy

- **Implemented, not fully verified against two live accounts.** `delete from pace_private where user_id = the signed-in id`. The button asks you to type delete, then clears this device. If you are not signed in, the server delete does not run and the device still clears. Two Neon accounts were not exercised here.


## Today, rhythm, settings

- **Kept.** Landscape, serif countdown, mark done, snooze, undo, four tabs, plus button.
- **Partial.** Quiet hours, 12/24-hour clock, export and import JSON, and a first-run choice (fresh or sample) when this browser has no saved pace.
- **Not implemented.** Year heatmap, morning briefing, evening review, insights, categories, templates, notification diagnostics, repeated alarms, custom sounds. Search lives on Targets.

## Installable app and Android

- **Partial.** The host already attaches a web manifest and icon. That is not a guarantee of locked-screen alarms.
- **Blocked.** No Android SDK in this environment. No Capacitor project and no APK were generated. Native alarms, channels, reboot rescheduling, and notification actions still need that project.
