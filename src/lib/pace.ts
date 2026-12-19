import { closePeriod, inQuietHours, recoveryPlan, storageKey, zoneParts, type ScheduleMode } from "@/lib/schedule"
import {
  completeRoutine,
  makeRoutine,
  pauseRoutineFor,
  reconcileAll,
  skipRoutine,
  snoozeRoutine,
  firstSlot,
  toggleRoutinePause,
  type Routine,
  type RoutineEvent,
} from "@/lib/routines"

export type Task = { name: string; done: boolean; day?: number }

export type TargetType = "repeat" | "goal" | "project" | "once"

export type MoneyEntry = { id: string; delta: number; total: number; at: number }

export type Extra = {
  id: string
  name: string
  type: TargetType
  info: string
  done: boolean
  list?: Task[]
  every?: number
  dueAt?: number
  mode?: ScheduleMode
  step?: number
  amount?: number
  target?: number
  pausedUntil?: number
  windowStart?: number
  windowEnd?: number
  firstAfter?: boolean
  weekdays?: number[]
  transactions?: MoneyEntry[]
  periodKey?:string
  startDate?:string
  endDate?:string
  planStart?:string
  planBase?:number
  anchorDay?:number
  closed?:{end:string;amount:number;target:number}[]
  goalKind?: "money" | "count" | "yesno"
}

export type PaceEventKind = "kept" | "snoozed" | "skipped" | "missed" | "pending"

export type PaceEvent = {
  id: string
  kind: PaceEventKind
  reviewed?:boolean
  name: string
  at: number
}

export type PromiseId = string

export type { Routine }

export type PaceTheme = "light" | "dark" | "system" | "time"

export type PaceData = {
  preview: number
  live: boolean
  /** Epoch ms. 0 until the clock is armed on the client, so server and browser first paint match. */
  routineDueAt: number
  waterDueAt: number
  bookDueAt: number
  pausedRemainingMs: number
  interval: number
  activityName: string
  paused: boolean
  /** Derived from the due time. Not the source of truth. */
  seconds: number
  water: number
  book: number
  doneCount: number
  missed: number
  saving: number
  savingTarget: number
  savingName: string
  projectName: string
  projectDays: number
  tasks: Task[]
  extras: Extra[]
  promptedKey: string
  events: PaceEvent[]
  scheduleMode: ScheduleMode
  targetOrder?:string[]
  photo?:string
  avatar?:number
  theme: PaceTheme
  scheduleZone?: string
  timeZone: string
  displayName: string
  projectDay: number
  snoozeMin: number
  pausedUntil: number
  /** A snooze defers the current slot. It does not move the fixed grid. */
  snoozedUntil: number
  hour12: boolean
  onboarded: boolean
  graceMin: number
  soundSeconds?:number
  testDelay?:number
  muteHigh?:boolean
  quietStart: number
  quietEnd: number
  savingsLog: MoneyEntry[]
  windowed: boolean
  windowStart: number
  windowEnd: number
  firstAfter: boolean
  weekdays: number[]
  excludedDates: string[]
  pauseFrom: number
  countedFrom: number
  snoozedSlot: number
  goalPeriod: string
  goalPeriods: { period: string; amount: number; status: string }[]
  carrySavings: boolean
  priority: "low" | "normal" | "high"
  routines: Routine[]
}



export const initialData: PaceData = {
  preview: 390,
  live: true,
  routineDueAt: 0,
  waterDueAt: 0,
  bookDueAt: 0,
  pausedRemainingMs: 0,
  interval: 30,
  activityName: "",
  paused: false,
  seconds: 0,
  water: 0,
  book: 0,
  doneCount: 0,
  missed: 0,
  saving: 0,
  savingTarget: 30000,
  savingName: "",
  projectName: "",
  projectDays: 5,
  tasks: [],
  extras: [],
  promptedKey: "",
  events: [],
  scheduleMode: "fixed",
  theme: "system",
  timeZone: "local",
  displayName: "there",
  projectDay: 3,
  snoozeMin: 5,
  pausedUntil: 0,
  snoozedUntil: 0,
  hour12: true,
  onboarded: true,
  graceMin: 5,
  quietStart: 0,
  quietEnd: 0,
  savingsLog: [],
  windowed: false,
  windowStart: 23 * 60,
  windowEnd: 11 * 60,
  firstAfter: true,
  weekdays: [],
  excludedDates: [],
  pauseFrom: 0,
  countedFrom: 0,
  snoozedSlot: 0,
  goalPeriod: "",
  goalPeriods: [],
  carrySavings: false,
  priority: "normal",
  routines: [],
}

export const PRESETS = [
  { id: "dawn", label: "Dawn", minutes: 390 },
  { id: "morning", label: "Morning", minutes: 540 },
  { id: "noon", label: "Noon", minutes: 750 },
  { id: "afternoon", label: "Afternoon", minutes: 960 },
  { id: "sunset", label: "Sunset", minutes: 1080 },
  { id: "night", label: "Night", minutes: 1290 },
] as const

export function weekBars(events: PaceEvent[], now = Date.now(), zone="local", count=7) {
  const timeZone=zoneName(zone)
  const keys=new Intl.DateTimeFormat("sv-SE",{timeZone,year:"numeric",month:"2-digit",day:"2-digit"})
  const daily=new Map<string,number>()
  for(const e of events)if(e.kind==="kept"){
    const key=keys.format(e.at)
    daily.set(key,(daily.get(key)??0)+1)
  }
  const {year,month,day}=zoneParts(now,timeZone)
  const letters=new Intl.DateTimeFormat("en-US",{weekday:"narrow",timeZone:"UTC"})
  return Array.from({length:count},(_,i)=>{
    const date=new Date(Date.UTC(year,month-1,day-count+1+i))
    const id=date.toISOString().slice(0,10)
    return {id,d:letters.format(date),v:daily.get(id)??0}
  })
}

export function nairobiDayKey(ms:number){
  return new Intl.DateTimeFormat("sv-SE",{timeZone:"Africa/Nairobi"}).format(ms)
}

export function remainingSec(dueAt: number, now = Date.now()) {
  return Math.max(0, Math.ceil((dueAt - now) / 1000))
}

function zoneName(zone: string) {
  if (zone && zone !== "local") return zone
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  } catch {
    return "UTC"
  }
}

function applyMirror(d: PaceData): PaceData {
  if (!d.routines.length) return d
  const hero = d.routines.slice().sort((a, b) => a.dueAt - b.dueAt)[0]
  const water = d.routines.find((routine) => routine.id === "water")
  const book = d.routines.find((routine) => routine.id === "book")
  return {
    ...d,
    activityName: hero.name,
    interval: hero.every,
    routineDueAt: hero.dueAt,
    scheduleMode: hero.mode,
    paused: hero.paused,
    pausedUntil: hero.pausedUntil,
    pauseFrom: hero.pauseFrom,
    snoozedUntil: hero.snoozedUntil,
    snoozedSlot: hero.snoozedSlot,
    graceMin: hero.graceMin,
    snoozeMin: hero.snoozeMin,
    priority: hero.priority,
    windowed: hero.windowed,
    weekdays: hero.weekdays,
    excludedDates: hero.excludedDates,
    firstAfter: hero.firstAfter,
    windowStart: hero.windowStart,
    windowEnd: hero.windowEnd,
    waterDueAt: water?.dueAt ?? d.waterDueAt,
    bookDueAt: book?.dueAt ?? d.bookDueAt,
  }
}

function routineSeconds(routine: Routine, now: number) {
  if (routine.paused) return Math.max(0, Math.ceil(routine.pausedRemainingMs / 1000))
  if (routine.pausedUntil > now) return Math.ceil((routine.pausedUntil - now) / 1000)
  if (routine.snoozedUntil > 0) return remainingSec(routine.snoozedUntil, now)
  return routine.dueAt > 0 ? remainingSec(routine.dueAt, now) : routine.leadSec
}

export function withClock(d: PaceData, now = Date.now()): PaceData {
  const synced = applyMirror(d)
  const hero = synced.routines.slice().sort((a, b) => a.dueAt - b.dueAt)[0]
  const water = synced.routines.find((routine) => routine.id === "water")
  const book = synced.routines.find((routine) => routine.id === "book")
  const fmt = new Intl.DateTimeFormat("sv-SE",{timeZone:zoneName(synced.timeZone)})
  const day = fmt.format(now)
  let doneCount = 0
  let missed = 0
  for (const event of synced.events) {
    if (fmt.format(event.at) !== day) continue
    if (event.kind === "kept") doneCount += 1
    else if (event.kind === "missed") missed += 1
  }
  return {
    ...synced,
    seconds: hero ? routineSeconds(hero, now) : synced.seconds,
    water: water ? routineSeconds(water, now) : synced.water,
    book: book ? routineSeconds(book, now) : synced.book,
    doneCount,
    missed,
    preview: synced.live ? zoneMinutes(new Date(now), synced.timeZone) : synced.preview,
  }
}

export function armPace(d: PaceData, now = Date.now()): PaceData {
  const routines = (d.routines ?? legacyRoutines(d)).map((routine) =>
    routine.dueAt > 0 ? routine : { ...routine, dueAt: now + Math.max(0, routine.leadSec) * 1000, countedFrom: routine.countedFrom || now },
  )
  return withClock({ ...d, routines }, now)
}

function legacyRoutines(d: PaceData): Routine[] {
  return [
    makeRoutine({
      id: "routine",
      name: d.activityName,
      every: d.interval,
      mode: d.scheduleMode,
      dueAt: d.routineDueAt,
      paused: d.paused,
      pausedRemainingMs: d.pausedRemainingMs,
      pauseFrom: d.pauseFrom,
      pausedUntil: d.pausedUntil,
      snoozedUntil: d.snoozedUntil,
      snoozedSlot: d.snoozedSlot,
      windowed: d.windowed,
      windowStart: d.windowStart,
      windowEnd: d.windowEnd,
      firstAfter: d.firstAfter,
      weekdays: d.weekdays,
      excludedDates: d.excludedDates,
      graceMin: d.graceMin,
      snoozeMin: d.snoozeMin,
      priority: d.priority,
      countedFrom: d.countedFrom,
      leadSec: d.seconds,
    }),
    makeRoutine({ id: "water", name: "Drink water", every: 60, dueAt: d.waterDueAt, leadSec: d.water }),
    makeRoutine({ id: "book", name: "Read a book", every: 120, dueAt: d.bookDueAt, leadSec: d.book }),
  ]
}

export type PacePromise = {
  id: string
  name: string
  every: number
  seconds: number
  dueAt: number
}

function extraSeconds(extra: Extra, now: number) {
  if (extra.pausedUntil && extra.pausedUntil > now) return Math.ceil((extra.pausedUntil - now) / 1000)
  if (!extra.dueAt) return 86_400
  return remainingSec(extra.dueAt, now)
}

export function promiseList(d: PaceData, now = Date.now()): PacePromise[] {
  const items: PacePromise[] = d.routines.map((routine) => ({
    id: routine.id,
    name: routine.name,
    every: routine.every,
    seconds: routineSeconds(routine, now),
    dueAt: routine.dueAt,
  }))
  for (const extra of d.extras) {
    if (extra.type !== "once" || extra.done || (extra.dueAt&&now>extra.dueAt&&d.events.some(v=>v.id==="x:"+extra.id+":"+extra.dueAt))) continue
    items.push({
      id: extra.id,
      name: extra.name,
      every: extra.every ?? 30,
      seconds: extraSeconds(extra, now),
      dueAt: extra.dueAt ?? now,
    })
  }
  const paused=new Set(d.routines.filter(r=>r.paused||r.pausedUntil>now).map(r=>r.id))
  return items.sort((a, b) => Number(paused.has(a.id))-Number(paused.has(b.id))||a.seconds - b.seconds || a.name.localeCompare(b.name))
}

function eventId(now: number) {
  return `e-${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function remember(d: PaceData, kind: PaceEventKind, name: string, at: number, id: string): PaceData {
  if (d.events.some((event) => event.id === id)) return d
  const event: PaceEvent = { id, kind, name: name.slice(0, 80), at }
  return { ...d, events: [event, ...d.events].slice(0, 10000), promptedKey: "" }
}

function record(d: PaceData, kind: PaceEventKind, name: string, now: number): PaceData {
  return remember(d, kind, name, now, eventId(now))
}

function replaceRoutine(d: PaceData, id: string, routine: Routine, events: RoutineEvent[]): PaceData {
  return withClock(
    {
      ...d,
      events: events as PaceData["events"],
      routines: d.routines.map((item) => (item.id === id ? routine : item)),
    },
    Date.now(),
  )
}

export function keepPromise(d: PaceData, id: string, now = Date.now()): PaceData {
  const routine = d.routines.find((item) => item.id === id)
  if (routine) {
    const result = completeRoutine(routine, d.events, now, zoneName(d.timeZone))
    return replaceRoutine(d, id, result.routine, result.events)
  }
  const item = promiseList(d, now).find((entry) => entry.id === id)
  if (!item) return d
  const next = remember(d, "kept", item.name, now, `x:${id}:${item.dueAt}`)
  return withClock(
    {
      ...next,
      extras: next.extras.map((extra) => (extra.id === id ? { ...extra, done: true, pausedUntil: 0 } : extra)),
    },
    now,
  )
}

export function snoozePromise(d: PaceData, id: string, now = Date.now()): PaceData {
  const routine = d.routines.find((item) => item.id === id)
  if (routine) {
    const result = snoozeRoutine(routine, d.events, now)
    return replaceRoutine(d, id, result.routine, result.events)
  }
  const item = promiseList(d, now).find((entry) => entry.id === id)
  if (!item) return d
  const due = now + Math.max(1, d.snoozeMin) * 60_000
  const next = record(d, "snoozed", item.name, now)
  return withClock(
    { ...next, extras: next.extras.map((extra) => (extra.id === id ? { ...extra, dueAt: due } : extra)) },
    now,
  )
}

export function skipPromise(d: PaceData, id: string, now = Date.now()): PaceData {
  const routine = d.routines.find((item) => item.id === id)
  if (routine) {
    const result = skipRoutine(routine, d.events, now, zoneName(d.timeZone))
    return replaceRoutine(d, id, result.routine, result.events)
  }
  const item = promiseList(d, now).find((entry) => entry.id === id)
  if (!item) return d
  const next = remember(d, "skipped", item.name, now, `x:${id}:${item.dueAt}`)
  return withClock(
    { ...next, extras: next.extras.map((extra) => (extra.id === id ? { ...extra, done: true } : extra)) },
    now,
  )
}

export function pauseFor(d: PaceData, ms: number, now = Date.now(), id?: string): PaceData {
  const target = id ?? promiseList(d, now)[0]?.id
  return withClock(
    {
      ...d,
      routines: d.routines.map((routine) => (routine.id === target ? pauseRoutineFor(routine, ms, now) : routine)),
    },
    now,
  )
}

export function pauseRoutine(d: PaceData, now = Date.now(), id?: string): PaceData {
  const target = id ?? promiseList(d, now)[0]?.id
  return withClock(
    {
      ...d,
      routines: d.routines.map((routine) => (routine.id === target ? toggleRoutinePause(routine, now) : routine)),
    },
    now,
  )
}

export function rescheduleRoutine(d: PaceData, name: string, interval: number, now = Date.now(), id?: string): PaceData {
  const target = id ?? d.routines[0]?.id
  return withClock(
    {
      ...d,
      promptedKey: "",
      routines: d.routines.map((routine) =>
        routine.id === target
          ? { ...routine, name: name.slice(0, 80), every: interval, paused: false, dueAt: now + interval * 60_000 }
          : routine,
      ),
    },
    now,
  )
}

export function removeRoutine(d: PaceData, id: string, now = Date.now()): PaceData {
  return withClock({ ...d, routines: d.routines.filter((routine) => routine.id !== id) }, now)
}

export function pad(n: number) {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0")
}

export function parts(total: number) {
  const s = Math.max(0, Math.floor(total))
  return {
    h: pad(s / 3600),
    m: pad((s % 3600) / 60),
    s: pad(s % 60),
  }
}

export function formatDuration(total: number) {
  const p = parts(total)
  return total >= 3600 ? `${p.h}:${p.m}:${p.s}` : `${p.m}:${p.s}`
}

export function countdownLabel(total: number) {
  return total <= 0 ? "Due" : formatDuration(total)
}

export function clockTime(mins: number, hour12 = true) {
  const m = ((Math.floor(mins) % 1440) + 1440) % 1440
  const h24 = Math.floor(m / 60)
  const min = m % 60
  if (!hour12) return `${pad(h24)}:${pad(min)}`
  const h12 = h24 % 12 || 12
  return `${h12}:${pad(min)} ${h24 < 12 ? "AM" : "PM"}`
}

export function nairobiMinutes(date = new Date()) {
  return (date.getUTCHours() * 60 + date.getUTCMinutes() + 180) % 1440
}

export function zoneMinutes(date = new Date(), zone: string = "local") {
  if (!zone || zone === "local") return date.getHours() * 60 + date.getMinutes()
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(date)
    const h = Number(parts.find((part) => part.type === "hour")?.value ?? "0")
    const m = Number(parts.find((part) => part.type === "minute")?.value ?? "0")
    return (h % 24) * 60 + (m % 60)
  } catch {
    return date.getHours() * 60 + date.getMinutes()
  }
}

export function zoneDate(date = new Date(), zone: string = "local") {
  try {
    return new Intl.DateTimeFormat("en-GB", {
    timeZone: zone === "local" ? undefined : zone,
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(date)
  } catch {
    return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(date)
  }
}

export function quietNow(d: PaceData, minutes: number) {
  return inQuietHours(minutes, d.quietStart, d.quietEnd)
}

function hourOf(minutes: number) {
  return (((minutes % 1440) + 1440) % 1440) / 60
}

export function greetingFor(minutes: number) {
  const h = hourOf(minutes)
  if (h < 5) return "Still awake"
  if (h < 12) return "Good morning"
  if (h < 17) return "Good afternoon"
  if (h < 22) return "Good evening"
  return "Good night"
}

export function sceneName(minutes: number) {
  const h = hourOf(minutes)
  if (h < 5) return "Moonlit stillness"
  if (h < 6) return "Before sunrise"
  if (h < 7.5) return "First light"
  if (h < 11) return "Morning breeze"
  if (h < 15) return "High sun"
  if (h < 17) return "Afternoon light"
  if (h < 18.5) return "Golden hour"
  if (h < 19.5) return "Last light"
  if (h < 21) return "Blue hour"
  return "Moonlit stillness"
}

export function presetIndex(minutes: number) {
  const h = hourOf(minutes)
  if (h < 5 || h >= 19.5) return 4
  if (h < 7.5) return 0
  if (h < 11) return 1
  if (h < 17) return 2
  return 3
}

export function everyLabel(min: number) {
  if (min === 60) return "Every hour"
  if (min > 60 && min % 60 === 0) {
    const h = min / 60
    return `Every ${h} ${h === 1 ? "hour" : "hours"}`
  }
  if(min>60)return "Every "+Math.floor(min/60)+"h "+(min%60)+"m"
  return `Every ${min} min`
}

export function consistency(done: number, missed: number) {
  const total = done + missed
  if (total <= 0) return 0
  return Math.round((done / total) * 100)
}

export function money(n: number) {
  return `KSh ${Math.round(n).toLocaleString("en-KE")}`
}

export function projectStatus(done: number, total: number) {
  if (total > 0 && done >= total) return "Completed"
  if (done < Math.ceil(total * 0.6)) return "Behind"
  return "On track"
}

function monthKey(now: number, zone: string) {
  const part = zoneParts(now, zoneName(zone))
  return `${part.year}-${String(part.month).padStart(2, "0")}`
}

function rollSavings(d: PaceData, now: number): PaceData {
  if(!d.savingName)return d
  const key = monthKey(now, d.timeZone)
  if (!d.goalPeriod) return { ...d, goalPeriod: key }
  if (d.goalPeriod === key) return d
  const closed = closePeriod(d.saving, d.savingTarget, d.goalPeriod, d.carrySavings)
  return {
    ...d,
    saving: closed.nextAmount,
    goalPeriod: key,
    goalPeriods: [...d.goalPeriods, closed.archive].slice(-36),
  }
}

export function tick(d: PaceData, nowMs = Date.now()): PaceData {
  const zone=zoneName(d.timeZone)
  if(d.scheduleZone!==zone){
    const moved=!!d.scheduleZone
    d={...d,scheduleZone:zone,routines:d.routines.map(r=>r.windowed && moved ? {...r,countedFrom:nowMs,dueAt:firstSlot(r,nowMs,zone),snoozedSlot:0,snoozedUntil:0}:r)}
  }
  for(const e of d.extras){
    if(e.type==="once"&&!e.done&&e.dueAt&&nowMs>Math.max(e.dueAt,e.pausedUntil||0)+300000)
      d=remember(d,"pending",e.name,e.dueAt,"x:"+e.id+":"+e.dueAt)
  }
  const extras=d.extras.map(e=>rollGoal(e,nowMs))
  const rolled = rollSavings({...d,extras}, nowMs)
  const result = reconcileAll(rolled.routines, rolled.events, nowMs, zoneName(rolled.timeZone))
  return withClock({ ...rolled, routines: result.routines, events: result.events as PaceData["events"] }, nowMs)
}

function isTask(v: unknown): v is Task {
  if (!v || typeof v !== "object") return false
  const t = v as Task
  return typeof t.name === "string" && typeof t.done === "boolean"
}

function isExtra(v: unknown): v is Extra {
  if (!v || typeof v !== "object") return false
  const t = v as Extra
  if (typeof t.id !== "string" || typeof t.name !== "string") return false
  if (t.type !== "repeat" && t.type !== "goal" && t.type !== "project" && t.type !== "once") return false
  if (typeof t.info !== "string" || typeof t.done !== "boolean") return false
  if (t.list && !Array.isArray(t.list)) return false
  if (t.list && !t.list.every(isTask)) return false
  return true
}

function num(v: unknown, fallback: number) {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : fallback
}

function str(v: unknown, fallback: string) {
  return typeof v === "string" && v.trim() ? v : fallback
}

function isEvent(v: unknown): v is PaceEvent {
  if (!v || typeof v !== "object") return false
  const e = v as PaceEvent
  return (
    typeof e.id === "string" &&
    (e.kind === "kept" || e.kind === "snoozed" || e.kind === "skipped" || e.kind === "missed" || e.kind==="pending") &&
    typeof e.name === "string" &&
    typeof e.at === "number"
  )
}

export function loadPace(userId: string | null = null): PaceData | null {
  if (typeof localStorage === "undefined") return null
  try {
    const key = storageKey(userId)
    let raw = localStorage.getItem(key)
    if (!raw && !userId) {
      raw = localStorage.getItem("pace.v1")
      if (raw) localStorage.setItem(key, raw)
    }
    if (!raw) return null
    return parsePace(JSON.parse(raw) as Partial<PaceData>)
  } catch {
    return null
  }
}

export function parsePace(o: Partial<PaceData>): PaceData {
  const seconds = num(o.seconds, initialData.seconds)
  const zone = typeof o.timeZone === "string" && o.timeZone.trim() ? o.timeZone : "local"
  return {
    ...initialData,
    preview: Math.min(1439, num(o.preview, initialData.preview)),
    live: o.live !== false,
    routineDueAt: num(o.routineDueAt, 0),
    waterDueAt: num(o.waterDueAt, 0),
    bookDueAt: num(o.bookDueAt, 0),
    pausedRemainingMs: num(o.pausedRemainingMs, 0),
    seconds,
    water: num(o.water, initialData.water),
    book: num(o.book, initialData.book),
    interval: Math.max(1, Math.round(num(o.interval, initialData.interval))),
    activityName: str(o.activityName, initialData.activityName).slice(0, 80),
    paused: !!o.paused,
    saving: num(o.saving, initialData.saving),
    savingTarget: Math.max(1, num(o.savingTarget, initialData.savingTarget)),
    savingName: str(o.savingName, initialData.savingName).slice(0, 80),
    projectName: str(o.projectName, initialData.projectName).slice(0, 80),
    projectDays: Math.max(1, Math.round(num(o.projectDays, initialData.projectDays))),
    tasks: Array.isArray(o.tasks) ? o.tasks.filter(isTask).slice(0, 80) : initialData.tasks,
    extras: Array.isArray(o.extras)
      ? o.extras.filter(isExtra).filter((extra) => extra.type !== "repeat" || (Array.isArray(o.routines) && o.routines.length > 0)).slice(0, 40)
      : initialData.extras,
    promptedKey: typeof o.promptedKey === "string" ? o.promptedKey : "",
    events: Array.isArray(o.events) ? o.events.filter(isEvent).slice(0,10000).map(e=>e.kind==="missed"&&!e.reviewed?{...e,kind:"pending" as const}:e) : [],
    scheduleMode: o.scheduleMode === "rolling" ? "rolling" : "fixed",
    photo:typeof o.photo==="string"&&o.photo.length<=140000&&/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(o.photo)?o.photo:undefined,
    avatar:typeof o.avatar==="number"&&Number.isInteger(o.avatar)&&o.avatar>=0&&o.avatar<5?o.avatar:undefined,
    targetOrder:Array.isArray(o.targetOrder)?o.targetOrder.filter(id=>typeof id==="string").slice(0,100):undefined,
    theme: o.theme === "light" || o.theme === "dark" || o.theme === "system" ? o.theme : "system",
    soundSeconds:Math.max(1,Math.min(30,Math.round(num(o.soundSeconds,15)))),
    testDelay:Math.max(1,Math.min(120,Math.round(num(o.testDelay,5)))),
    muteHigh:o.muteHigh===true,
    scheduleZone: o.scheduleZone ?? (zone==="local"?undefined:zone),
    timeZone:"local",
    displayName: str(o.displayName, initialData.displayName).slice(0, 40),
    projectDay: Math.max(1, Math.round(num(o.projectDay, initialData.projectDay))),
    snoozeMin: Math.max(1, Math.round(num(o.snoozeMin, initialData.snoozeMin))),
    pausedUntil: num(o.pausedUntil, 0),
    snoozedUntil: num(o.snoozedUntil, 0),
    hour12: o.hour12 !== false,
    onboarded: o.onboarded !== false,
    graceMin: Math.max(0, Math.round(num(o.graceMin, initialData.graceMin))),
    quietStart: Math.min(1439, num(o.quietStart, 0)),
    quietEnd: Math.min(1439, num(o.quietEnd, 0)),
    savingsLog: Array.isArray(o.savingsLog) ? o.savingsLog.filter(isMoney).slice(0, 200) : [],
    windowed: o.windowed === true,
    windowStart: Math.min(1439, num(o.windowStart, initialData.windowStart)),
    windowEnd: Math.min(1439, num(o.windowEnd, initialData.windowEnd)),
    firstAfter: o.firstAfter !== false,
    weekdays: Array.isArray(o.weekdays) ? o.weekdays.filter((day) => typeof day === "number" && day >= 0 && day <= 6).slice(0, 7) : [],
    excludedDates: Array.isArray(o.excludedDates) ? o.excludedDates.filter((day) => typeof day === "string").slice(0, 60) : [],
    pauseFrom: num(o.pauseFrom, 0),
    countedFrom: num(o.countedFrom, 0),
    snoozedSlot: num(o.snoozedSlot, 0),
    goalPeriod: typeof o.goalPeriod === "string" ? o.goalPeriod.slice(0, 10) : "",
    goalPeriods: Array.isArray(o.goalPeriods)
      ? o.goalPeriods
          .filter((row) => row && typeof row === "object" && typeof (row as { period?: string }).period === "string")
          .slice(-36)
          .map((row) => {
            const item = row as { period: string; amount?: number; status?: string }
            return { period: item.period.slice(0, 10), amount: num(item.amount, 0), status: String(item.status ?? "pending").slice(0, 20) }
          })
      : [],
    carrySavings: o.carrySavings === true,
    priority: o.priority === "high" || o.priority === "low" ? o.priority : "normal",
    routines: parseRoutines(o),
  }
}

function isMoney(v: unknown): v is MoneyEntry {
  if (!v || typeof v !== "object") return false
  const e = v as MoneyEntry
  return typeof e.id === "string" && typeof e.delta === "number" && typeof e.total === "number" && typeof e.at === "number"
}

export function savePace(data: PaceData, userId: string | null = null) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(data))
  } catch {
    /* private mode */
  }
}

function parseRoutines(o: Partial<PaceData>): Routine[] {
  if (Array.isArray(o.routines)) {
    return o.routines
      .filter((routine) => routine && typeof routine.id === "string" && typeof routine.name === "string")
      .slice(0, 40)
      .map((routine) => makeRoutine(routine))
  }
  const legacy = legacyRoutines({ ...initialData, ...(o as PaceData), routines: [] })
  const repeats = Array.isArray(o.extras) ? o.extras.filter((extra) => extra && extra.type === "repeat" && typeof extra.id === "string") : []
  return [
    ...legacy,
    ...repeats.map((extra) =>
      makeRoutine({
        id: extra.id,
        name: extra.name,
        every: extra.every ?? 30,
        mode: extra.mode,
        dueAt: extra.dueAt ?? 0,
        windowed: typeof extra.windowStart === "number",
        windowStart: extra.windowStart,
        windowEnd: extra.windowEnd,
        firstAfter: extra.firstAfter,
        weekdays: extra.weekdays,
        pausedUntil: extra.pausedUntil ?? 0,
      }),
    ),
  ]
}

export function emptyPace(name = "there"): PaceData {
  return {
    ...initialData,
    displayName: name,
    activityName: "",
    seconds: 0,
    water: 0,
    book: 0,
    waterDueAt: 0,
    bookDueAt: 0,
    saving: 0,
    savingName: "",
    projectName: "",
    tasks: [],
    extras: [],
    events: [],
    savingsLog: [],
    onboarded: true,
    live: true,
    projectDay: 1,
    routines: [],
  }
}

export function applyRecovery(tasks: Task[], projectDay: number, projectDays: number): Task[] {
  const open = tasks.filter((task) => !task.done)
  const daysLeft = Math.max(1, projectDays - projectDay)
  const plan = recoveryPlan(open.length, daysLeft)
  const days: number[] = []
  plan.forEach((count, index) => {
    for (let i = 0; i < count; i += 1) days.push(Math.min(projectDays, projectDay + 1 + index))
  })
  let cursor = 0
  return tasks.map((task) => (task.done ? task : { ...task, day: days[cursor++] ?? projectDays }))
}

export type PaceSnapshot = {
  activityName: string
  interval: number
  routineDueAt: number
  waterDueAt: number
  bookDueAt: number
  paused: boolean
  pausedRemainingMs: number
  saving: number
  savingTarget: number
  savingName: string
  projectName: string
  projectDays: number
  tasks: Task[]
  extras: Extra[]
  promptedKey: string
  events: PaceEvent[]
}

export function toSnapshot(d: PaceData): PaceSnapshot {
  return {
    activityName: d.activityName,
    interval: d.interval,
    routineDueAt: d.routineDueAt,
    waterDueAt: d.waterDueAt,
    bookDueAt: d.bookDueAt,
    paused: d.paused,
    pausedRemainingMs: d.pausedRemainingMs,
    saving: d.saving,
    savingTarget: d.savingTarget,
    savingName: d.savingName,
    projectName: d.projectName,
    projectDays: d.projectDays,
    tasks: d.tasks,
    extras: d.extras,
    promptedKey: d.promptedKey,
    events: d.events,
  }
}

export function applySnapshot(base: PaceData, snap: PaceSnapshot): PaceData {
  return withClock({
    ...base,
    ...snap,
    live: true,
  })
}

export function dateInput(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-")
}
export function rollGoal(e:Extra,nowMs:number){
 if(e.type!=="goal"||!e.endDate||!e.startDate)return e
 const today=dateInput(new Date(nowMs))
 if(today<=e.endDate||!/(Weekly|Monthly|Yearly)$/.test(e.info))return e
 let end=e.endDate, start=e.startDate, amount=e.amount??0
 const anchor=e.anchorDay||Number(end.slice(-2))
 const closed=[...(e.closed??[])]
 while(end<today){
   const d=new Date(end+"T12:00:00")
   if(!Number.isFinite(+d))return e
   closed.push({end,amount,target:e.target??0})
   amount=0
   start=dateInput(new Date(d.getFullYear(),d.getMonth(),d.getDate()+1))
   if(e.info.endsWith("Weekly"))d.setDate(d.getDate()+7)
   else{
    d.setDate(1)
    d.setMonth(d.getMonth()+(e.info.endsWith("Yearly")?12:1))
    d.setDate(Math.min(anchor,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))
   }
   const next=dateInput(d)
   if(next<=end)return e
   end=next
 }
 return {...e,planStart:undefined,planBase:0,closed:closed.slice(-36),amount,done:false,startDate:start,endDate:end,anchorDay:anchor}
}
