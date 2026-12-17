import assert from "node:assert/strict"
import {
  consistencyRate,
  distributeTasks,
  expectedByDay,
  nextDue,
  recoveryPlan,
  reminderCount,
  scheduleSummary,
} from "./schedule.ts"

const step = 30 * 60_000
const due = Date.parse("2026-12-17T13:30:00+03:00")
const done = Date.parse("2026-12-17T13:37:00+03:00")
assert.equal(nextDue(due, done, 30, "fixed"), Date.parse("2026-12-17T14:00:00+03:00"))
assert.equal(nextDue(due, done, 30, "rolling"), done + step)

assert.equal(reminderCount(23 * 60, 11 * 60, 30, true), 24)
assert.match(scheduleSummary(23 * 60, 11 * 60, 30, true), /24 reminders/)

assert.deepEqual(distributeTasks(12, 5), [3, 3, 2, 2, 2])
const plan = distributeTasks(12, 5)
assert.equal(expectedByDay(plan, 3), 8)
assert.deepEqual(recoveryPlan(7, 2), [4, 3])

assert.equal(consistencyRate(12, 2, 1), 80)
assert.equal(consistencyRate(0, 0, 0), 0)

console.log("schedule ok")
