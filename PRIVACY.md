# Privacy

## Local mode

The default. Records live in `localStorage` on this device.

- Signed out, or auth disabled: key `pace.v2.anon`.
- Signed in: key `pace.v2.user.<id>`.
- Another account on the same browser uses a different key.
- An older `pace.v1` blob is copied into the anonymous key once. It is not uploaded.

Personal local data is not sent to the shared demo row.

## Account mode

`loadPrivatePace` and `savePrivatePace` require the signed-in user id from the auth middleware and read or write only `pace_private.user_id = that id`.

The old shared `pace_state` / `pace_events` tables are no longer read into the app and are no longer written by it. They are not assigned to the first person who signs in.

## What is not private yet

- There is no in-app account deletion screen. Deleting a row is a database operation on `pace_private` for that user id.
- Export is a JSON file the user downloads. Import replaces the pace on this device after the file is chosen. It does not merge.
- Browser notifications, if allowed, are delivered by this device. They are not a server log of someone else's day.
- Two signed-in users were not exercised against a live Neon database in this environment. Isolation is enforced by the `user_id` predicate in `src/lib/pace.functions.ts`.
