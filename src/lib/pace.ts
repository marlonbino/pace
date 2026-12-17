import { duringPause, inQuietHours, nextDue, recoveryPlan, storageKey, type ScheduleMode } from "@/lib/schedule"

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
  amount?: number
  target?: number
  pausedUntil?: number
}

export type PaceEventKind = "kept" | "snoozed" | "skipped" | "missed"

export type PaceEvent = {
  id: string
  kind: PaceEventKind
  name: string
  at: number
}

export type PromiseId = "routine" | "water" | "book"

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
  theme: PaceTheme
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
  quietStart: number
  quietEnd: number
  savingsLog: MoneyEntry[]
}

const SAMPLE = [
  "Review client brief",
  "Map site structure",
  "Create wireframes",
  "Choose typography",
  "Design homepage",
  "Design product pages",
  "Build navigation",
  "Build contact form",
  "Test mobile layouts",
  "Review performance",
  "Client review",
  "Publish website",
]

export const sampleMilestones = SAMPLE.join("\n")

export const initialData: PaceData = {
  preview: 390,
  live: true,
  routineDueAt: 0,
  waterDueAt: 0,
  bookDueAt: 0,
  pausedRemainingMs: 0,
  interval: 30,
  activityName: "Routine check",
  paused: false,
  seconds: 12 * 60 + 46,
  water: 42 * 60 + 20,
  book: 87 * 60 + 50,
  doneCount: 0,
  missed: 0,
  saving: 22000,
  savingTarget: 30000,
  savingName: "Monthly savings",
  projectName: "Website redesign",
  projectDays: 5,
  tasks: SAMPLE.map((name, i) => ({ name, done: i < 5 })),
  extras: [],
  promptedKey: "",
  events: [],
  scheduleMode: "fixed",
  theme: "time",
  timeZone: "local",
  displayName: "Marlon",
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
}

export const PRESETS = [
  { id: "dawn", label: "Dawn", minutes: 390 },
  { id: "morning", label: "Morning", minutes: 540 },
  { id: "noon", label: "Noon", minutes: 750 },
  { id: "afternoon", label: "Afternoon", minutes: 960 },
  { id: "sunset", label: "Sunset", minutes: 1080 },
  { id: "night", label: "Night", minutes: 1290 },
] as const

export function weekBars(events: PaceEvent[], now = Date.now()) {
  const start = nairobiDayStart(now)
  return Array.from({ length: 7 }, (_, index) => {
    const at = start - (6 - index) * 86400000 + 3_600_000
    const key = nairobiDayKey(at)
    const letter = new Intl.DateTimeFormat("en-US", {
      timeZone: "Africa/Nairobi",
      weekday: "narrow",
    }).format(new Date(at))
    const kept = events.filter((event) => event.kind === "kept" && nairobiDayKey(event.at) === key).length
    return { id: key, d: letter, v: kept }
  })
}

export function nairobiDayKey(ms: number) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(ms))
}

function nairobiDayStart(now: number) {
  const key = nairobiDayKey(now)
  const [year, month, day] = key.split("-").map(Number)
  return Date.UTC(year, month - 1, day) - 3 * 3_600_000
}

export function remainingSec(dueAt: number, now = Date.now()) {
  return Math.max(0, Math.ceil((dueAt - now) / 1000))
}

export function withClock(d: PaceData, now = Date.now()): PaceData {
  const armed = d.routineDueAt > 0
  const seconds = !armed
    ? d.seconds
    : d.paused
      ? Math.max(0, Math.ceil(d.pausedRemainingMs / 1000))
      : remainingSec(d.routineDueAt, now)
  const water = d.waterDueAt > 0 ? remainingSec(d.waterDueAt, now) : d.water
  const book = d.bookDueAt > 0 ? remainingSec(d.bookDueAt, now) : d.book
  const day = nairobiDayKey(now)
  let doneCount = 0
  let missed = 0
  for (const event of d.events) {
    if (nairobiDayKey(event.at) !== day) continue
    if (event.kind === "kept") doneCount += 1
    else if (event.kind === "missed") missed += 1
  }
  return {
    ...d,
    seconds,
    water,
    book,
    doneCount,
    missed,
    preview: d.live ? zoneMinutes(new Date(now), d.timeZone) : d.preview,
  }
}

export function armPace(d: PaceData, now = Date.now()): PaceData {
  if (d.routineDueAt > 0 && d.waterDueAt > 0 && d.bookDueAt > 0) return withClock(d, now)
  return withClock(
    {
      ...d,
      routineDueAt: d.routineDueAt > 0 ? d.routineDueAt : now + Math.max(0, d.seconds) * 1000,
      waterDueAt: d.waterDueAt > 0 ? d.waterDueAt : now + Math.max(0, d.water) * 1000,
      bookDueAt: d.bookDueAt > 0 ? d.bookDueAt : now + Math.max(0, d.book) * 1000,
    },
    now,
  )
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
  const clock = d.routineDueAt > 0 ? withClock(d, now) : d
  const routinePaused = d.pausedUntil > now || duringPause(now, d.pausedUntil)
  const snoozed = d.snoozedUntil > now
  const items: PacePromise[] = [
    {
      id: "routine",
      name: clock.activityName,
      every: clock.interval,
      seconds: routinePaused
        ? Math.ceil((d.pausedUntil - now) / 1000)
        : snoozed
          ? remainingSec(d.snoozedUntil, now)
          : clock.seconds,
      dueAt: clock.routineDueAt,
    },
    {
      id: "water",
      name: "Drink water",
      every: 60,
      seconds: clock.water,
      dueAt: clock.waterDueAt,
    },
    {
      id: "book",
      name: "Read a book",
      every: 120,
      seconds: clock.book,
      dueAt: clock.bookDueAt,
    },
  ]
  for (const extra of d.extras) {
    if (extra.type !== "repeat" && extra.type !== "once") continue
    if (extra.type === "once" && extra.done) continue
    items.push({
      id: extra.id,
      name: extra.name,
      every: extra.every ?? 30,
      seconds: extraSeconds(extra, now),
      dueAt: extra.dueAt ?? now,
    })
  }
  return items.sort((a, b) => a.seconds - b.seconds || a.name.localeCompare(b.name))
}

function eventId(now: number) {
  return `e-${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function record(d: PaceData, kind: PaceEventKind, name: string, now: number): PaceData {
  const event: PaceEvent = { id: eventId(now), kind, name: name.slice(0, 80), at: now }
  return { ...d, events: [event, ...d.events].slice(0, 400), promptedKey: "" }
}

function advance(currentDue: number, now: number, every: number, mode: ScheduleMode) {
  return nextDue(currentDue > 0 ? currentDue : now, now, every, mode)
}

export function keepPromise(d: PaceData, id: string, now = Date.now()): PaceData {
  if (id === "routine" && d.paused) {
    return withClock(
      { ...d, paused: false, routineDueAt: now + Math.max(0, d.pausedRemainingMs), pausedRemainingMs: 0 },
      now,
    )
  }
  const item = promiseList(d, now).find((entry) => entry.id === id)
  if (!item) return d
  const extra = d.extras.find((item) => item.id === id)
  const due = advance(item.dueAt, now, item.every, extra?.mode ?? d.scheduleMode)
  const next = record(d, "kept", item.name, now)
  if (id === "routine") return withClock({ ...next, paused: false, pausedRemainingMs: 0, pausedUntil: 0, snoozedUntil: 0, routineDueAt: due }, now)
  if (id === "water") return withClock({ ...next, waterDueAt: due }, now)
  if (id === "book") return withClock({ ...next, bookDueAt: due }, now)
  return withClock(
    {
      ...next,
      extras: next.extras.map((extra) => (extra.id === id ? { ...extra, dueAt: due, done: true, pausedUntil: 0 } : extra)),
    },
    now,
  )
}

export function snoozePromise(d: PaceData, id: string, now = Date.now()): PaceData {
  const item = promiseList(d, now).find((entry) => entry.id === id)
  if (!item) return d
  const due = now + Math.max(1, d.snoozeMin) * 60_000
  const next = record(d, "snoozed", item.name, now)
  if (id === "routine") return withClock({ ...next, paused: false, snoozedUntil: due }, now)
  if (id === "water") return withClock({ ...next, waterDueAt: due }, now)
  if (id === "book") return withClock({ ...next, bookDueAt: due }, now)
  return withClock(
    { ...next, extras: next.extras.map((extra) => (extra.id === id ? { ...extra, dueAt: due } : extra)) },
    now,
  )
}

export function skipPromise(d: PaceData, id: string, now = Date.now()): PaceData {
  const item = promiseList(d, now).find((entry) => entry.id === id)
  if (!item) return d
  const extra = d.extras.find((item) => item.id === id)
  const due = advance(item.dueAt, now, item.every, extra?.mode ?? d.scheduleMode)
  const next = record(d, "skipped", item.name, now)
  if (id === "routine") return withClock({ ...next, paused: false, pausedRemainingMs: 0, routineDueAt: due }, now)
  if (id === "water") return withClock({ ...next, waterDueAt: due }, now)
  if (id === "book") return withClock({ ...next, bookDueAt: due }, now)
  return withClock(
    { ...next, extras: next.extras.map((extra) => (extra.id === id ? { ...extra, dueAt: due } : extra)) },
    now,
  )
}

export function pauseFor(d: PaceData, ms: number, now = Date.now()): PaceData {
  return withClock({ ...d, paused: false, pausedUntil: now + ms, pausedRemainingMs: 0 }, now)
}

export function pauseRoutine(d: PaceData, now = Date.now()): PaceData {
  if (d.paused) {
    return withClock(
      { ...d, paused: false, routineDueAt: now + Math.max(0, d.pausedRemainingMs), pausedRemainingMs: 0 },
      now,
    )
  }
  const remain = d.routineDueAt > 0 ? Math.max(0, d.routineDueAt - now) : d.seconds * 1000
  return withClock({ ...d, paused: true, pausedRemainingMs: remain }, now)
}

export function rescheduleRoutine(d: PaceData, name: string, interval: number, now = Date.now()): PaceData {
  return withClock(
    {
      ...d,
      activityName: name.slice(0, 80),
      interval,
      paused: false,
      pausedRemainingMs: 0,
      routineDueAt: now + interval * 60_000,
      promptedKey: "",
    },
    now,
  )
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

export function tick(d: PaceData, nowMs = Date.now()): PaceData {
  if (d.routineDueAt > 0 && d.pausedUntil <= nowMs && d.snoozedUntil <= nowMs && !d.paused) {
    const grace = Math.max(0, d.graceMin) * 60_000
    if (nowMs > d.routineDueAt + grace) {
      const due = advance(d.routineDueAt, nowMs, d.interval, d.scheduleMode)
      const next = record(d, "missed", d.activityName, d.routineDueAt)
      return withClock({ ...next, routineDueAt: due, snoozedUntil: 0 }, nowMs)
    }
  }
  return withClock(d, nowMs)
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
    (e.kind === "kept" || e.kind === "snoozed" || e.kind === "skipped" || e.kind === "missed") &&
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
    extras: Array.isArray(o.extras) ? o.extras.filter(isExtra).slice(0, 40) : initialData.extras,
    promptedKey: typeof o.promptedKey === "string" ? o.promptedKey : "",
    events: Array.isArray(o.events) ? o.events.filter(isEvent).slice(0, 400) : [],
    scheduleMode: o.scheduleMode === "rolling" ? "rolling" : "fixed",
    theme: o.theme === "light" || o.theme === "dark" || o.theme === "system" || o.theme === "time" ? o.theme : "time",
    timeZone: zone === "local" ? "local" : zone,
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

export function emptyPace(name = "there"): PaceData {
  return {
    ...initialData,
    displayName: name,
    activityName: "First routine",
    seconds: 30 * 60,
    water: 60 * 60,
    book: 120 * 60,
    saving: 0,
    savingName: "Savings",
    projectName: "Project",
    tasks: [],
    extras: [],
    events: [],
    savingsLog: [],
    onboarded: true,
    live: true,
    projectDay: 1,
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
