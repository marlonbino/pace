export type ScheduleMode = "fixed" | "rolling"

/** Next due time. Fixed stays on the grid. Rolling starts from the moment you finish. */
export function nextDue(currentDue: number, completedAt: number, everyMin: number, mode: ScheduleMode) {
  const step = Math.max(1, everyMin) * 60_000
  if (mode === "rolling") return completedAt + step
  let next = currentDue + step
  if (next <= completedAt) {
    const jumps = Math.ceil((completedAt - currentDue) / step)
    next = currentDue + Math.max(1, jumps) * step
    if (next <= completedAt) next += step
  }
  return next
}

/** Minutes from midnight. End may be the next morning. */
export function windowMinutes(startMin: number, endMin: number) {
  const span = (endMin - startMin + 1440) % 1440
  return span === 0 ? 1440 : span
}

export function reminderCount(startMin: number, endMin: number, everyMin: number, firstAfterInterval: boolean) {
  const span = windowMinutes(startMin, endMin)
  const every = Math.max(1, everyMin)
  const first = firstAfterInterval ? every : 0
  if (first > span) return 0
  return Math.floor((span - first) / every) + 1
}

export function clockFromMinutes(mins: number) {
  const m = ((mins % 1440) + 1440) % 1440
  const h24 = Math.floor(m / 60)
  const h12 = h24 % 12 || 12
  const min = m % 60
  const padded = String(min).padStart(2, "0")
  return `${h12}:${padded} ${h24 < 12 ? "AM" : "PM"}`
}

export function scheduleSummary(startMin: number, endMin: number, everyMin: number, firstAfterInterval: boolean) {
  const count = reminderCount(startMin, endMin, everyMin, firstAfterInterval)
  const overnight = endMin <= startMin
  const first = (startMin + (firstAfterInterval ? everyMin : 0)) % 1440
  const last = endMin
  const day = overnight ? "every day, continuing into the next morning" : "every day"
  return `You'll receive ${count} reminders ${day}, starting at ${clockFromMinutes(first)} and ending at ${clockFromMinutes(last)}${overnight ? " the following morning" : ""}.`
}

/** Front-load the remainder so 12 tasks over 5 days is 3, 3, 2, 2, 2. */
export function distributeTasks(count: number, days: number) {
  const safeDays = Math.max(1, Math.round(days))
  const safeCount = Math.max(0, Math.round(count))
  const base = Math.floor(safeCount / safeDays)
  const extra = safeCount % safeDays
  return Array.from({ length: safeDays }, (_, i) => base + (i < extra ? 1 : 0))
}

export function expectedByDay(plan: number[], day: number) {
  return plan.slice(0, Math.max(0, day)).reduce((sum, n) => sum + n, 0)
}

export function recoveryPlan(remainingTasks: number, daysLeft: number) {
  return distributeTasks(remainingTasks, Math.max(1, daysLeft))
}

export function occurrenceMinutes(startMin: number, endMin: number, everyMin: number, firstAfterInterval: boolean) {
  const span = windowMinutes(startMin, endMin)
  const every = Math.max(1, everyMin)
  const first = firstAfterInterval ? every : 0
  const times: number[] = []
  for (let offset = first; offset <= span; offset += every) times.push((startMin + offset) % 1440)
  return times
}

/** 0 = Sunday. Overnight work belongs to the day it starts. */
export function occursOnWeekday(weekday: number, mode: "all" | "weekdays" | "weekends" | number[]) {
  if (mode === "all") return true
  if (mode === "weekdays") return weekday >= 1 && weekday <= 5
  if (mode === "weekends") return weekday === 0 || weekday === 6
  return mode.includes(weekday)
}

/** Spread work across the whole span. 6 tasks in 14 days are not all dumped on the first week. */
export function distributeSpread(count: number, days: number) {
  const safeDays = Math.max(1, Math.round(days))
  const safeCount = Math.max(0, Math.round(count))
  const out = Array.from({ length: safeDays }, () => 0)
  for (let i = 0; i < safeCount; i += 1) {
    const index = Math.min(safeDays - 1, Math.floor((i * safeDays) / safeCount))
    out[index] += 1
  }
  return out
}

export function overCapacityHours(remainingHours: number, availableHours: number) {
  return Math.max(0, remainingHours - availableHours)
}

export function duringPause(at: number, pauseUntil: number) {
  return pauseUntil > 0 && at < pauseUntil
}

export function inQuietHours(minutes: number, start: number, end: number) {
  if (start === end) return false
  const m = ((minutes % 1440) + 1440) % 1440
  if (start < end) return m >= start && m < end
  return m >= start || m < end
}

export function storageKey(userId: string | null) {
  if (!userId) return "pace.v2.anon"
  const safe = userId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80)
  return safe ? `pace.v2.user.${safe}` : "pace.v2.anon"
}

export function consistencyRate(kept: number, missed: number, skipped: number) {
  const resolved = kept + missed + skipped
  if (resolved <= 0) return 0
  return Math.round((kept / resolved) * 100)
}
