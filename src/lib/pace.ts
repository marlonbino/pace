export type Task = { name: string; done: boolean }

export type TargetType = "repeat" | "goal" | "project"

export type Extra = {
  id: string
  name: string
  type: TargetType
  info: string
  done: boolean
  list?: Task[]
}

export type PaceData = {
  preview: number
  live: boolean
  seconds: number
  water: number
  book: number
  interval: number
  activityName: string
  paused: boolean
  doneCount: number
  missed: number
  saving: number
  savingTarget: number
  savingName: string
  projectName: string
  projectDays: number
  tasks: Task[]
  extras: Extra[]
  prompted: boolean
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
  live: false,
  seconds: 12 * 60 + 46,
  water: 42 * 60 + 20,
  book: 87 * 60 + 50,
  interval: 30,
  activityName: "Routine check",
  paused: false,
  doneCount: 13,
  missed: 3,
  saving: 22000,
  savingTarget: 30000,
  savingName: "Monthly savings",
  projectName: "Website redesign",
  projectDays: 5,
  tasks: SAMPLE.map((name, i) => ({ name, done: i < 5 })),
  extras: [],
  prompted: false,
}

export const PRESETS = [
  { id: "dawn", label: "Dawn", minutes: 390 },
  { id: "morning", label: "Morning", minutes: 540 },
  { id: "noon", label: "Noon", minutes: 750 },
  { id: "sunset", label: "Sunset", minutes: 1080 },
  { id: "night", label: "Night", minutes: 1290 },
] as const

const WEEK = ["M", "T", "W", "T", "F", "S", "S"]
const WEEK_SAMPLE = [62, 75, 68, 89, 73, 92]

export function weekBars(today: number) {
  return [...WEEK_SAMPLE, today].map((v, i) => ({
    id: `${WEEK[i]}-${i}`,
    d: WEEK[i],
    v,
  }))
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

export function clockTime(mins: number) {
  const m = ((Math.floor(mins) % 1440) + 1440) % 1440
  const h24 = Math.floor(m / 60)
  const h12 = h24 % 12 || 12
  const min = m % 60
  return `${h12}:${pad(min)} ${h24 < 12 ? "AM" : "PM"}`
}

export function nairobiMinutes(date = new Date()) {
  return (date.getUTCHours() * 60 + date.getUTCMinutes() + 180) % 1440
}

export function nairobiDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date)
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

export function tick(d: PaceData, nowMinutes: number): PaceData {
  return {
    ...d,
    seconds: !d.paused && d.seconds > 0 ? d.seconds - 1 : d.seconds,
    water: Math.max(0, d.water - 1),
    book: Math.max(0, d.book - 1),
    preview: d.live ? nowMinutes : d.preview,
  }
}

const KEY = "pace.v1"

function isTask(v: unknown): v is Task {
  if (!v || typeof v !== "object") return false
  const t = v as Task
  return typeof t.name === "string" && typeof t.done === "boolean"
}

function isExtra(v: unknown): v is Extra {
  if (!v || typeof v !== "object") return false
  const t = v as Extra
  if (typeof t.id !== "string" || typeof t.name !== "string") return false
  if (t.type !== "repeat" && t.type !== "goal" && t.type !== "project") return false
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

export function loadPace(): PaceData | null {
  if (typeof localStorage === "undefined") return null
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const o = JSON.parse(raw) as Partial<PaceData>
    const seconds = num(o.seconds, initialData.seconds)
    return {
      ...initialData,
      preview: Math.min(1439, num(o.preview, initialData.preview)),
      live: !!o.live,
      seconds,
      water: num(o.water, initialData.water),
      book: num(o.book, initialData.book),
      interval: Math.max(1, Math.round(num(o.interval, initialData.interval))),
      activityName: str(o.activityName, initialData.activityName),
      paused: !!o.paused,
      doneCount: num(o.doneCount, initialData.doneCount),
      missed: num(o.missed, initialData.missed),
      saving: num(o.saving, initialData.saving),
      savingTarget: Math.max(1, num(o.savingTarget, initialData.savingTarget)),
      savingName: str(o.savingName, initialData.savingName),
      projectName: str(o.projectName, initialData.projectName),
      projectDays: Math.max(1, Math.round(num(o.projectDays, initialData.projectDays))),
      tasks: Array.isArray(o.tasks) ? o.tasks.filter(isTask) : initialData.tasks,
      extras: Array.isArray(o.extras) ? o.extras.filter(isExtra) : initialData.extras,
      prompted: seconds === 0 ? true : !!o.prompted,
    }
  } catch {
    return null
  }
}

export function savePace(data: PaceData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    /* private mode */
  }
}
