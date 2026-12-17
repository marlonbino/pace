import assert from "node:assert/strict"
import {
  consistencyRate,
  distributeSpread,
  distributeTasks,
  duringPause,
  expectedByDay,
  inQuietHours,
  nextDue,
  occurrenceMinutes,
  occursOnWeekday,
  overCapacityHours,
  recoveryPlan,
  reminderCount,
  scheduleSummary,
  storageKey,
} from "./schedule.ts"

const step = 30 * 60_000
const due = Date.parse("2026-12-17T13:30:00+03:00")
const done = Date.parse("2026-12-17T13:37:00+03:00")
assert.equal(nextDue(due, done, 30, "fixed"), Date.parse("2026-12-17T14:00:00+03:00"))
assert.equal(nextDue(due, done, 30, "rolling"), done + step)

assert.equal(reminderCount(23 * 60, 11 * 60, 30, true), 24)
assert.equal(occurrenceMinutes(23 * 60, 11 * 60, 30, true).length, 24)
assert.equal(occurrenceMinutes(23 * 60, 11 * 60, 30, true)[0], 23 * 60 + 30)
assert.equal(occurrenceMinutes(23 * 60, 11 * 60, 30, true).at(-1), 11 * 60)
assert.equal(reminderCount(23 * 60, 11 * 60, 30, false), 25)
assert.equal(occurrenceMinutes(23 * 60, 11 * 60, 30, false).length, 25)
assert.match(scheduleSummary(23 * 60, 11 * 60, 30, true), /24 reminders/)

assert.equal(occursOnWeekday(6, "weekdays"), false)
assert.equal(occursOnWeekday(5, "weekdays"), true)
assert.equal(occursOnWeekday(0, "weekends"), true)

assert.deepEqual(distributeTasks(12, 5), [3, 3, 2, 2, 2])
const plan = distributeTasks(12, 5)
assert.equal(expectedByDay(plan, 3), 8)
assert.deepEqual(recoveryPlan(7, 2), [4, 3])
const spread = distributeSpread(6, 14)
assert.equal(spread.reduce((s, n) => s + n, 0), 6)
assert.ok(spread.slice(7).some((n) => n > 0), "later days get work")
assert.equal(overCapacityHours(12, 8), 4)
assert.equal(overCapacityHours(3, 8), 0)

assert.equal(duringPause(done, due), false)
assert.equal(duringPause(due, due + 86_400_000), true)
assert.equal(inQuietHours(23 * 60, 22 * 60, 7 * 60), true)
assert.equal(inQuietHours(15 * 60, 22 * 60, 7 * 60), false)

assert.equal(consistencyRate(12, 2, 1), 80)
assert.equal(consistencyRate(0, 0, 0), 0)

assert.notEqual(storageKey(null), storageKey("user-a"))
assert.notEqual(storageKey("user-a"), storageKey("user-b"))
assert.equal(storageKey("user-a"), storageKey("user-a"))

console.log("schedule ok")
