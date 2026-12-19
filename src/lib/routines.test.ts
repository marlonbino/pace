import {setRoutinePause} from "./routines.ts"
import {planned} from "./planned.ts"
import assert from "node:assert/strict"
import { makeRoutine, mapRoutine, reconcileAll, withoutRoutine } from "./routines.ts"
import { slotsInRange } from "./schedule.ts"

const start = Date.parse("2026-12-17T10:00:00Z")
const zone = "Africa/Nairobi"

function pair() {
  return [
    makeRoutine({ id: "focus", name: "Focus", every: 30, mode: "fixed", dueAt: start, countedFrom: start, graceMin: 0 }),
    makeRoutine({ id: "water", name: "Water", every: 60, mode: "fixed", dueAt: start, countedFrom: start, graceMin: 0, priority: "low" }),
  ]
}

const later = start + 2 * 60 * 60_000
const first = reconcileAll(pair(), [], later, zone)
const focusMisses = first.events.filter((event) => event.name === "Focus" && event.kind === "pending")
const waterMisses = first.events.filter((event) => event.name === "Water" && event.kind === "pending")
assert.equal(focusMisses.length, 4)
assert.equal(waterMisses.length, 2)

const waterBefore = first.routines.find((routine) => routine.id === "water")!
const edited = mapRoutine(first.routines, "focus", (routine) => ({ ...routine, every: 15, weekdays: [1], name: "Focus edited" }))
assert.equal(edited.find((routine) => routine.id === "water")!.dueAt, waterBefore.dueAt)
assert.equal(edited.find((routine) => routine.id === "water")!.every, 60)
assert.equal(edited.find((routine) => routine.id === "focus")!.every, 15)

const hourLater = later + 60 * 60_000
const paused = reconcileAll(
  mapRoutine(first.routines, "focus", (routine) => ({ ...routine, pauseFrom: later, pausedUntil: later + 3 * 86_400_000 })),
  first.events,
  hourLater,
  zone,
)
const leftAlone = reconcileAll(first.routines, first.events, hourLater, zone)
assert.equal(
  paused.routines.find((routine) => routine.id === "water")!.dueAt,
  leftAlone.routines.find((routine) => routine.id === "water")!.dueAt,
)
assert.equal(paused.events.filter((event) => event.name === "Focus" && event.at > later).length, 0)

const removed = withoutRoutine(first.routines, "focus")
assert.deepEqual(removed.map((routine) => routine.id), ["water"])

const night = Date.parse("2026-12-17T20:00:00Z")
const morning = Date.parse("2026-12-18T09:00:00Z")
const windows = [
  makeRoutine({
    id: "desk",
    name: "Desk",
    every: 30,
    dueAt: night,
    countedFrom: night,
    graceMin: 0,
    windowed: true,
    windowStart: 23 * 60,
    windowEnd: 11 * 60,
    firstAfter: true,
  }),
  makeRoutine({
    id: "stretch",
    name: "Stretch",
    every: 30,
    dueAt: night,
    countedFrom: night,
    graceMin: 0,
    windowed: true,
    windowStart: 23 * 60,
    windowEnd: 11 * 60,
    firstAfter: true,
  }),
]
const both = reconcileAll(windows, [], morning, zone)
const desk = both.events.filter((event) => event.id.startsWith("desk:"))
const stretch = both.events.filter((event) => event.id.startsWith("stretch:"))
assert.equal(desk.length, 24)
assert.equal(stretch.length, 24)
assert.equal(new Set([...desk, ...stretch].map((event) => event.id)).size, 48)
const slots = slotsInRange({
  activityId: "desk",
  timeZone: zone,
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
assert.equal(slots.length, 24)

console.log("routines ok")

import {firstSlot,completeRoutine} from "./routines.ts"
const midday=makeRoutine({id:'noon',name:'Move',every:30,windowed:true,windowStart:660,windowEnd:780,firstAfter:true})
const at=(day:string,time:string)=>Date.parse(day+'T'+time+':00+03:00')
const day='2026-12-17'
let cursor=at(day,'09:00')
for(const t of ['11:30','12:00','12:30','13:00']){
 const due=firstSlot(midday,cursor,zone)
 assert.equal(due,at(day,t))
 cursor=due+1
}
assert.equal(firstSlot(midday,cursor,zone),at('2026-12-18','11:30'))
assert.equal(firstSlot({...midday,weekdays:[1]},cursor,zone),at('2026-12-21','11:30'))
assert.equal(firstSlot({...midday,monthDay:31},at('2027-02-01','09:00'),zone),at('2027-02-28','11:30'))
assert.equal(completeRoutine({...midday,mode:'rolling',dueAt:cursor-1},[],cursor,zone).routine.dueAt,at('2026-12-18','11:30'))

const minute=60000
const windowed=makeRoutine({...pair()[0],windowed:true,windowStart:11*60,windowEnd:16*60,firstAfter:true})
const timed=setRoutinePause(windowed,start+95*minute,start,zone)
assert.equal(timed.dueAt,start+120*minute)
assert.equal(reconcileAll([timed],[],start+95*minute,zone).events.length,0)
assert.deepEqual(reconcileAll([timed],[],start+122*minute,zone).events.map(e=>e.at),[start+120*minute])
assert.equal(setRoutinePause(timed,start+17*minute,start+17*minute,zone).dueAt,start+30*minute)
assert.equal(setRoutinePause(windowed,start+30*minute,start,zone).dueAt,start+30*minute)
const manual=setRoutinePause(windowed,null,start,zone)
assert.equal(reconcileAll([manual],[],start+10*86400000,zone).events.length,0)
const fixed=setRoutinePause(pair()[0],start+95*minute,start,zone)
assert.equal(fixed.dueAt,start+120*minute)
assert.equal(reconcileAll([fixed],[],start+96*minute,zone).events.length,0)
const rolling=setRoutinePause({...pair()[0],mode:"rolling"},start+17*minute,start,zone)
assert.equal(rolling.dueAt,start+47*minute)
assert.equal(reconcileAll([rolling],[],start+18*minute,zone).events.length,0)
const restored=makeRoutine(JSON.parse(JSON.stringify(timed)))
assert.equal(planned({routines:[restored],extras:[]} as any,start,start+130*minute,zone)[0].at,timed.dueAt)
assert.equal(planned({routines:[manual],extras:[]} as any,start,start+130*minute,zone).length,0)
console.log("Custom pause boundaries, resume, reload, scheduling and review exclusion passed")

const delayed={...pair()[0],graceMin:5,snoozedSlot:start,snoozedUntil:start+10*60000}
const duringSnoozeGrace=reconcileAll([delayed],[],start+11*60000,zone)
assert.equal(duringSnoozeGrace.events.length,0)
assert.equal(duringSnoozeGrace.routines[0].dueAt,start)
const afterGrace=reconcileAll([delayed],[],start+16*60000,zone)
assert.equal(afterGrace.events.filter(e=>e.kind==="pending").length,1)
console.log("Snooze grace preserves original slot and allows check-in")
