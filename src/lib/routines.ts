import {
  zoneParts,
  gridMisses,
  judgeFixed,
  nextDue,
  rollingAfterGap,
  slotsInRange,
  type ScheduleMode,
} from "./schedule.ts"

export type RoutinePriority = "low" | "normal" | "high"
export type RoutineAlert = "standard" | "silent"

export type RoutineEvent = {
  id: string
  kind: "kept" | "snoozed" | "skipped" | "missed" | "pending"
  name: string
  at: number
}

export type Routine = {
  id: string
  name: string
  every: number
  mode: ScheduleMode
  dueAt: number
  paused: boolean
  pausedRemainingMs: number
  pauseFrom: number
  pausedUntil: number
  snoozedUntil: number
  snoozedSlot: number
  windowed: boolean
  windowStart: number
  windowEnd: number
  firstAfter: boolean
  monthDay?: number
  weekdays: number[]
  excludedDates: string[]
  graceMin: number
  snoozeMin: number
  priority: RoutinePriority
  countedFrom: number
  alert: RoutineAlert
  leadSec: number
}

export function makeRoutine(input: Partial<Routine> & { id: string; name: string }): Routine {
  return {
    id: input.id,
    name: input.name.slice(0, 80),
    every: Math.max(1, Math.round(input.every ?? 30)),
    mode: input.mode === "rolling" ? "rolling" : "fixed",
    dueAt: input.dueAt ?? 0,
    paused: input.paused === true,
    pausedRemainingMs: input.pausedRemainingMs ?? 0,
    pauseFrom: input.pauseFrom ?? 0,
    pausedUntil: input.pausedUntil ?? 0,
    snoozedUntil: input.snoozedUntil ?? 0,
    snoozedSlot: input.snoozedSlot ?? 0,
    windowed: input.windowed === true,
    windowStart: input.windowStart ?? 23 * 60,
    windowEnd: input.windowEnd ?? 11 * 60,
    firstAfter: input.firstAfter !== false,
    monthDay: input.monthDay && input.monthDay>=1 && input.monthDay<=31 ? Math.trunc(input.monthDay) : undefined,
    weekdays: input.weekdays ?? [],
    excludedDates: input.excludedDates ?? [],
    graceMin: input.graceMin ?? 5,
    snoozeMin: Math.max(1, input.snoozeMin ?? 5),
    priority: input.priority === "high" || input.priority === "low" ? input.priority : "normal",
    countedFrom: input.countedFrom ?? 0,
    alert: input.alert === "silent" ? "silent" : "standard",
    leadSec: input.leadSec ?? Math.max(1, Math.round(input.every ?? 30)) * 60,
  }
}

function addEvent(events: RoutineEvent[], event: RoutineEvent): RoutineEvent[] {
  if (events.some((item) => item.id === event.id)) return events
  return [event, ...events].slice(0, 10000)
}

function windowSlots(r: Routine, fromMs:number, toMs:number, timeZone:string) {
  return slotsInRange({activityId:r.id,timeZone,startMin:r.windowStart,endMin:r.windowEnd,everyMin:r.every,
    firstAfter:r.firstAfter,monthDay:r.monthDay,weekdays:r.weekdays,excluded:r.excludedDates,
    fromMs,toMs,pauseFrom:r.pauseFrom,pauseUntil:r.pausedUntil})
}

export function firstSlot(r: Routine, from:number, zone:string) {
  let start = Math.max(from,r.pausedUntil)
  for(const days of [2,8,32,64,90,90,90,90]){
    const end=start+days*86400000
    const slot=windowSlots(r,start,end,zone)[0]
    if(slot)return slot.at
    start=end+1
  }
  return 0
}

function nextSlot(routine: Routine, now: number, timeZone: string) {
  if (routine.mode === "rolling") {
    const candidate=now+routine.every*60000
    if(!routine.windowed)return candidate
    const last=windowSlots(routine,now-86400000,now,timeZone).at(-1)
    if(last){
      const duration=(routine.windowEnd-routine.windowStart+1440)%1440||1440
      const offset=(zoneParts(last.at,timeZone).hour*60+zoneParts(last.at,timeZone).minute-routine.windowStart+1440)%1440
      if(candidate<=last.at+(duration-offset)*60000)return candidate
    }
    return firstSlot(routine,candidate,timeZone)
  }
  if (!routine.windowed) return nextDue(routine.dueAt > 0 ? routine.dueAt : now, now, routine.every, "fixed")
  return firstSlot(routine,Math.max(routine.dueAt,now)+1,timeZone)
}

export function completeRoutine(routine: Routine, events: RoutineEvent[], now: number, timeZone: string) {
  if (routine.paused) {
    return {
      routine: { ...routine, paused: false, dueAt: now + Math.max(0, routine.pausedRemainingMs), pausedRemainingMs: 0 },
      events,
    }
  }
  const due = nextSlot(routine, now, timeZone)
  return {
    routine: { ...routine, paused: false, pausedUntil: 0, pauseFrom: 0, snoozedUntil: 0, snoozedSlot: 0, dueAt: due },
    events: addEvent(events, { id: `${routine.id}:${routine.dueAt}`, kind: "kept", name: routine.name, at: now }),
  }
}

export function snoozeRoutine(routine: Routine, events: RoutineEvent[], now: number) {
  const until = now + routine.snoozeMin * 60_000
  return {
    routine: { ...routine, paused: false, snoozedUntil: until, snoozedSlot: routine.dueAt },
    events: addEvent(events, { id: `snooze-${routine.id}-${now}`, kind: "snoozed", name: routine.name, at: now }),
  }
}

export function skipRoutine(routine: Routine, events: RoutineEvent[], now: number, timeZone: string) {
  const due = nextSlot({ ...routine, mode: routine.mode }, now, timeZone)
  return {
    routine: { ...routine, paused: false, dueAt: due, snoozedUntil: 0, snoozedSlot: 0 },
    events: addEvent(events, { id: `${routine.id}:${routine.dueAt}`, kind: "skipped", name: routine.name, at: now }),
  }
}

/** null means manual resume. A timestamp at or before now resumes immediately. */
export function setRoutinePause(r:Routine,until:number|null,now:number,zone:string):Routine {
 const base={...r,snoozedUntil:0,snoozedSlot:0,pausedRemainingMs:0}
 if(until===null)return {...base,paused:true,pauseFrom:now,pausedUntil:0,pausedRemainingMs:Math.max(0,r.dueAt-now)}
 const restart=Math.max(until,now)
 const next={...base,paused:false,pauseFrom:restart>now?now:0,pausedUntil:restart>now?restart:0,countedFrom:restart}
 const step=Math.max(1,r.every)*60000
 // Windowed reminders return to the first eligible slot, respecting weekdays and exclusions.
 if(r.windowed)next.dueAt=firstSlot(next,restart,zone)
 else if(r.mode==="rolling")next.dueAt=restart+step
 else {
   const anchor=r.dueAt||now
   next.dueAt=anchor+Math.ceil((restart-anchor)/step)*step
 }
 return next
}
export function pauseRoutineFor(routine:Routine,ms:number,now:number){
 return setRoutinePause(routine,now+ms,now,Intl.DateTimeFormat().resolvedOptions().timeZone)
}
export function toggleRoutinePause(routine:Routine,now:number){
 return setRoutinePause(routine,routine.paused||routine.pausedUntil>now?now:null,now,Intl.DateTimeFormat().resolvedOptions().timeZone)
}

export function reconcileRoutine(routine: Routine, events: RoutineEvent[], now: number, timeZone: string) {
  let next = routine.countedFrom > 0 ? routine : { ...routine, countedFrom: routine.dueAt > 0 ? routine.dueAt : now }
  if (next.paused) return { routine: next, events }
  if (next.pausedUntil > now && now >= next.pauseFrom) return { routine: next, events }
  if(next.pausedUntil>0&&now>=next.pausedUntil){
    next=setRoutinePause(next,next.pausedUntil,next.pausedUntil,timeZone)
  }
  if(next.windowed && !next.dueAt){
    next={...next,dueAt:firstSlot(next,Math.max(next.countedFrom,next.pausedUntil),timeZone)}
  }
  // A snooze changes when we prompt, while the underlying slot id stays fixed.
  if(next.snoozedUntil>0&&now<=next.snoozedUntil+Math.max(1500,next.graceMin*60000))return {routine:next,events}
  if(next.windowed && (!next.dueAt || next.dueAt>now))return {routine:next,events}
  const grace = Math.max(1500, next.graceMin * 60_000)
  if (next.mode === "rolling") {
    if (next.snoozedUntil > now) return { routine: next, events }
    const gap = rollingAfterGap(next.dueAt, now, next.every, grace)
    if (gap.missed.length && gap.missed[0] >= next.countedFrom) {
      events = addEvent(events, { id: `${next.id}:${gap.missed[0]}`, kind: "pending", name: next.name, at: gap.missed[0] })
      next = { ...next, dueAt: next.windowed ? nextSlot(next,now,timeZone) : gap.next, snoozedUntil: 0, snoozedSlot: 0 }
    }
    return { routine: next, events }
  }
  if (next.windowed) {
    if(now<=next.dueAt+grace)return {routine:next,events}
    const slots: ReturnType<typeof slotsInRange> = []
    for(let from=Math.max(next.countedFrom,next.dueAt);from<=now;){
      const end=Math.min(from+90*86400000,now)
      slots.push(...windowSlots(next,from,end,timeZone))
      from=end+1
    }
    const done = new Set(events.filter((event) => event.kind === "kept" || event.kind === "skipped").map((event) => event.id))
    const judged = judgeFixed(slots, done, new Set(), now, grace)
    for (const slot of judged.missed) {
      if (next.snoozedUntil > now && slot.at === next.snoozedSlot) continue
      events = addEvent(events, { id: slot.id, kind: "pending", name: next.name, at: slot.at })
    }
    next = { ...next, dueAt: judged.next?.at ?? firstSlot(next, now+1, timeZone), snoozedUntil:0, snoozedSlot:0 }
    return { routine: next, events }
  }
  const grid = gridMisses(next.dueAt, now, next.every, grace, next.countedFrom)
  for (const slot of grid.missed) {
    if (next.snoozedUntil > now && slot === next.snoozedSlot) continue
    events = addEvent(events, { id: `${next.id}:${slot}`, kind: "pending", name: next.name, at: slot })
  }
  if (grid.next !== next.dueAt) {
    next = { ...next, dueAt: grid.next, snoozedUntil: next.snoozedUntil > now ? next.snoozedUntil : 0 }
  }
  return { routine: next, events }
}

export function reconcileAll(routines: Routine[], events: RoutineEvent[], now: number, timeZone: string) {
  let nextEvents = events
  const next = routines.map((routine) => {
    const result = reconcileRoutine(routine, nextEvents, now, timeZone)
    nextEvents = result.events
    return result.routine
  })
  return { routines: next, events: nextEvents }
}

export function mapRoutine(routines: Routine[], id: string, update: (routine: Routine) => Routine) {
  return routines.map((routine) => (routine.id === id ? update(routine) : routine))
}

export function withoutRoutine(routines: Routine[], id: string) {
  return routines.filter((routine) => routine.id !== id)
}
