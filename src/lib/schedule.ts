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

export function consistencyRate(kept: number, missed: number, skipped: number) {
  const resolved = kept + missed + skipped
  if (resolved <= 0) return 0
  return Math.round((kept / resolved) * 100)
}
