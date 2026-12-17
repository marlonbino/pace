import assert from "node:assert/strict"
import {
  closePeriod,
  consistencyExact,
  consistencyRate,
  daysInMonth,
  pacePlan,
  distributeSpread,
  distributeTasks,
  duringPause,
  expectedByDay,
  gridMisses,
  inQuietHours,
  judgeFixed,
  nextDue,
  occurrenceMinutes,
  occursOnWeekday,
  overCapacityHours,
  recoveryPlan,
  reminderCount,
  rollingAfterGap,
  scheduleSummary,
  slotsInRange,
  storageKey,
  zonedToEpoch,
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

const tz = "Africa/Nairobi"
const night = zonedToEpoch(2026, 12, 17, 22, 0, tz)
const morning = zonedToEpoch(2026, 12, 18, 12, 0, tz)
const slots = slotsInRange({
  activityId: "routine",
  timeZone: tz,
  startMin: 23 * 60,
  endMin: 11 * 60,
  everyMin: 30,
  firstAfter: true,
  weekdays: null,
  excluded: [],
  fromMs: night,
  toMs: morning,
  pauseFrom: 0,
  pauseUntil: 0,
})
assert.equal(slots.length, 24, `expected 24 slots, got ${slots.length}`)
const kept = new Set(slots.slice(0, 3).map((slot) => slot.id))
const judged = judgeFixed(slots, kept, new Set(), slots[slots.length - 1].at + 60_000, 0)
assert.equal(judged.missed.length, 21)
assert.equal(judged.scheduled, 24)
assert.equal(consistencyExact(3, 21, 0), 12.5)
const again = judgeFixed(slots, new Set([...kept, ...judged.missed.map((slot) => slot.id)]), new Set(), slots.at(-1)!.at + 60_000, 0)
assert.equal(again.missed.length, 0)

const friday = zonePartsFriday()
void friday
const weekdaySlots = slotsInRange({
  activityId: "routine",
  timeZone: tz,
  startMin: 23 * 60,
  endMin: 11 * 60,
  everyMin: 30,
  firstAfter: true,
  weekdays: [1, 2, 3, 4, 5],
  excluded: [],
  fromMs: zonedToEpoch(2026, 12, 19, 20, 0, tz),
  toMs: zonedToEpoch(2026, 12, 20, 12, 0, tz),
  pauseFrom: 0,
  pauseUntil: 0,
})
assert.equal(weekdaySlots.length, 0, "Saturday night is not a weekday session")

const excluded = slotsInRange({
  activityId: "routine",
  timeZone: tz,
  startMin: 23 * 60,
  endMin: 11 * 60,
  everyMin: 30,
  firstAfter: true,
  weekdays: null,
  excluded: ["2026-12-17"],
  fromMs: night,
  toMs: morning,
  pauseFrom: 0,
  pauseUntil: 0,
})
assert.equal(excluded.length, 0)

const pauseFrom = slots[0].at
const pauseUntil = slots[5].at
const paused = slotsInRange({
  activityId: "routine",
  timeZone: tz,
  startMin: 23 * 60,
  endMin: 11 * 60,
  everyMin: 30,
  firstAfter: true,
  weekdays: null,
  excluded: [],
  fromMs: night,
  toMs: morning,
  pauseFrom,
  pauseUntil,
})
assert.equal(paused.length, 24 - 5)

const firstAt = slots[0].at
const gap = gridMisses(firstAt, firstAt + 30 * 60_000 * 4, 30, 0, firstAt)
assert.equal(gap.missed.length, 4)
const held = gridMisses(firstAt, firstAt + 4 * 60_000, 30, 5 * 60_000, firstAt)
assert.equal(held.missed.length, 0)
const rolled = rollingAfterGap(firstAt, firstAt + 3 * 60 * 60_000, 30, 0)
assert.equal(rolled.missed.length, 1)
assert.equal(rolled.next, firstAt + 3 * 60 * 60_000 + 30 * 60_000)

assert.equal(daysInMonth(2024, 2), 29)
assert.equal(daysInMonth(2025, 2), 28)
const jan = closePeriod(30000, 30000, "2026-01", false)
const feb = closePeriod(25000, 30000, "2026-02", false)
const mar = closePeriod(35000, 30000, "2026-03", false)
assert.equal(jan.archive.status, "attained")
assert.equal(feb.archive.status, "partial")
assert.equal(mar.archive.status, "attained")
assert.equal(jan.archive.amount, 30000)
assert.equal(feb.archive.amount, 25000)
assert.notEqual(jan.archive.period, feb.archive.period)

console.log("schedule ok")

function zonePartsFriday() {
  return null
}

const week=(day:string,n:number)=>pacePlan(12,n,"2026-12-01","2026-12-05","2026-12-0"+day)!
assert.equal(week("1",0).due,3)
assert.equal(week("4",5).due,5)
assert.deepEqual(week("4",5).recovery,[4,3])
assert.equal(pacePlan(12,6,"2026-12-04","2026-12-05","2026-12-04",5)!.due,3)
assert.equal(week("6",5).recovery.length,0)
assert.equal(pacePlan(30000,5000,"2026-11-01","2026-11-30","2026-11-10",0,true)!.due,5000)
assert.equal(pacePlan(30000,30000,"2026-11-01","2026-11-30","2026-11-10",0,true)!.due,0)
