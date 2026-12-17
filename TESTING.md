# Testing

Automated, 17 December 2026:

```bash
node --experimental-strip-types src/lib/schedule.test.ts
npx tsc --noEmit
npm run build
```

All three passed.

## Missed slots

A fixed 11 PM–11 AM window, every 30 minutes, first reminder after the interval, produces 24 slots. Marking the first three kept and judging after the last slot produces 21 missed. Consistency is 12.5%, not a single missed event. Running the judge again with those ids recorded adds nothing.

A completion-based gap records one missed current slot, then the next interval from now.

Saturday is excluded when only weekdays are selected. A date in the exclude list drops that session. Five slots inside a pause are not counted. Grace of five minutes holds a slot that is only four minutes late.

January 30,000 attained, February 25,000 partial, and March 35,000 attained stay separate archives. February 2024 has 29 days.


| Case | Result |
| --- | --- |
| 11 PM–11 AM, every 30 min, first reminder after the interval | 24 times, first 11:30 PM, last 11:00 AM |
| Same window, first reminder at the start | 25 times |
| Fixed: complete 1:30 at 1:37 | next due 2:00 |
| From completion: complete at 1:37 | next due 2:07 |
| 12 tasks, 5 days | 3, 3, 2, 2, 2 |
| Behind on day 3 (8 expected, 5 done, 7 left) | recovery 4 then 3 |
| 6 tasks across 14 days | spread into the second week, not the first six days only |
| 12 hours of work, 8 hours available | 4 hours over capacity |
| Weekdays exclude Saturday; weekends include Sunday | pass |
| Quiet hours 10 PM–7 AM | 11 PM inside, 3 PM outside |
| Two user storage keys | different keys, stable for the same id |
| Consistency with nothing resolved | 0, not a fake score |

## Manual

The Today screen was opened in a 390px browser after the clock fix. Console was clean on the previous visual pass. This session did not re-screenshot every sheet.

## Not tested

- Two live accounts against Neon.
- Import of a corrupted file beyond the JSON parse guard.
- Phone lock, reboot, or an Android APK. No Android SDK is installed.
- Virtual keyboard overlap on every form at 320px.
- Service worker delivery. The host already serves a web manifest; it does not prove background alarms.
