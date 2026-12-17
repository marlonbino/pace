import {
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
  kind: "kept" | "snoozed" | "skipped" | "missed"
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
  return [event, ...events].slice(0, 2000)
}

function nextSlot(routine: Routine, now: number, timeZone: string) {
  if (routine.mode === "rolling") return now + routine.every * 60_000
  if (!routine.windowed) return nextDue(routine.dueAt > 0 ? routine.dueAt : now, now, routine.every, "fixed")
  const slots = slotsInRange({
    activityId: routine.id,
    timeZone,
    startMin: routine.windowStart,
    endMin: routine.windowEnd,
    everyMin: routine.every,
    firstAfter: routine.firstAfter,
    weekdays: routine.weekdays.length ? routine.weekdays : null,
    excluded: routine.excludedDates,
    fromMs: now - 60_000,
    toMs: now + 48 * 3_600_000,
    pauseFrom: routine.pauseFrom,
    pauseUntil: routine.pausedUntil,
  })
  return slots.find((slot) => slot.at > routine.dueAt)?.at ?? now + routine.every * 60_000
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

export function pauseRoutineFor(routine: Routine, ms: number, now: number) {
  return { ...routine, paused: false, pauseFrom: now, pausedUntil: now + ms, pausedRemainingMs: 0 }
}

export function toggleRoutinePause(routine: Routine, now: number) {
  if (routine.paused) {
    return { ...routine, paused: false, dueAt: now + Math.max(0, routine.pausedRemainingMs), pausedRemainingMs: 0 }
  }
  const remain = routine.dueAt > now ? routine.dueAt - now : 0
  return { ...routine, paused: true, pausedRemainingMs: remain }
}

export function reconcileRoutine(routine: Routine, events: RoutineEvent[], now: number, timeZone: string) {
  let next = routine.countedFrom > 0 ? routine : { ...routine, countedFrom: routine.dueAt > 0 ? routine.dueAt : now }
  if (next.paused) return { routine: next, events }
  if (next.pausedUntil > now && now >= next.pauseFrom) return { routine: next, events }
  const grace = Math.max(0, next.graceMin) * 60_000
  if (next.mode === "rolling") {
    if (next.snoozedUntil > now) return { routine: next, events }
    const gap = rollingAfterGap(next.dueAt, now, next.every, grace)
    if (gap.missed.length && gap.missed[0] >= next.countedFrom) {
      events = addEvent(events, { id: `${next.id}:${gap.missed[0]}`, kind: "missed", name: next.name, at: gap.missed[0] })
      next = { ...next, dueAt: gap.next, snoozedUntil: 0, snoozedSlot: 0 }
    }
    return { routine: next, events }
  }
  if (next.windowed) {
    const slots = slotsInRange({
      activityId: next.id,
      timeZone,
      startMin: next.windowStart,
      endMin: next.windowEnd,
      everyMin: next.every,
      firstAfter: next.firstAfter,
      weekdays: next.weekdays.length ? next.weekdays : null,
      excluded: next.excludedDates,
      fromMs: next.countedFrom,
      toMs: now + 36 * 3_600_000,
      pauseFrom: next.pauseFrom,
      pauseUntil: next.pausedUntil,
    })
    const done = new Set(events.filter((event) => event.kind === "kept" || event.kind === "skipped").map((event) => event.id))
    const judged = judgeFixed(slots, done, new Set(), now, grace)
    for (const slot of judged.missed) {
      if (next.snoozedUntil > now && slot.at === next.snoozedSlot) continue
      events = addEvent(events, { id: slot.id, kind: "missed", name: next.name, at: slot.at })
    }
    if (judged.next) next = { ...next, dueAt: judged.next.at }
    return { routine: next, events }
  }
  const grid = gridMisses(next.dueAt, now, next.every, grace, next.countedFrom)
  for (const slot of grid.missed) {
    if (next.snoozedUntil > now && slot === next.snoozedSlot) continue
    events = addEvent(events, { id: `${next.id}:${slot}`, kind: "missed", name: next.name, at: slot })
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
