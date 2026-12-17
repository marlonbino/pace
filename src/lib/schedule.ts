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
  const last = first + Math.max(0,count-1)*everyMin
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

export function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export type Slot = { id: string; at: number }

const WEEKDAY: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }

const formatters = new Map<string,Intl.DateTimeFormat>()
export function zoneParts(ms: number, timeZone: string) {
  let fmt = formatters.get(timeZone)
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      weekday: "short",
      hourCycle: "h23",
    })
    formatters.set(timeZone,fmt)
  }
  const map = Object.fromEntries(fmt.formatToParts(new Date(ms))
      .map((part) => [part.type, part.value]),
  )
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour),
    minute: Number(map.minute),
    weekday: WEEKDAY[map.weekday] ?? 0,
  }
}

export function zonedToEpoch(year: number, month: number, day: number, hour: number, minute: number, timeZone: string) {
  let utc = Date.UTC(year, month - 1, day, hour, minute)
  for (let i = 0; i < 4; i += 1) {
    const got = zoneParts(utc, timeZone)
    const want = Date.UTC(year, month - 1, day, hour, minute)
    const have = Date.UTC(got.year, got.month - 1, got.day, got.hour, got.minute)
    if (have === want) return utc
    utc += want - have
  }
  return utc
}

function dateKey(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
}

export type WindowQuery = {
  monthDay?: number
  activityId: string
  timeZone: string
  startMin: number
  endMin: number
  everyMin: number
  firstAfter: boolean
  weekdays: number[] | null
  excluded: string[]
  fromMs: number
  toMs: number
  pauseFrom: number
  pauseUntil: number
}

/** Every eligible slot in a fixed window, including ones that cross midnight. */
export function slotsInRange(spec: WindowQuery): Slot[] {
  const seen = new Set<string>()
  const out: Slot[] = []
  const origin = zoneParts(spec.fromMs - 36 * 3_600_000, spec.timeZone)
  let day = zonedToEpoch(origin.year, origin.month, origin.day, 12, 0, spec.timeZone)
  const stop = spec.toMs + 36 * 3_600_000
  for (let guard = 0; guard < 120 && day < stop; guard += 1) {
    const part = zoneParts(day, spec.timeZone)
    const key = dateKey(part.year, part.month, part.day)
    const allowed = !spec.weekdays || spec.weekdays.length === 0 || spec.weekdays.includes(part.weekday)
    if (allowed && (!spec.monthDay || part.day === Math.min(spec.monthDay,new Date(Date.UTC(part.year,part.month,0)).getUTCDate())) && !spec.excluded.includes(key)) {
      const minutes = occurrenceMinutes(spec.startMin, spec.endMin, spec.everyMin, spec.firstAfter)
      const overnight = spec.endMin <= spec.startMin
      for (const minute of minutes) {
        const onNextMorning = overnight && minute < spec.startMin
        const when = onNextMorning
          ? zoneParts(zonedToEpoch(part.year, part.month, part.day, 12, 0, spec.timeZone) + 20 * 3_600_000, spec.timeZone)
          : part
        const at = zonedToEpoch(when.year, when.month, when.day, Math.floor(minute / 60), minute % 60, spec.timeZone)
        if (at < spec.fromMs || at > spec.toMs) continue
        if (spec.pauseUntil > spec.pauseFrom && at >= spec.pauseFrom && at < spec.pauseUntil) continue
        const id = `${spec.activityId}:${at}`
        if (seen.has(id)) continue
        seen.add(id)
        out.push({ id, at })
      }
    }
    day += 24 * 3_600_000
  }
  return out.sort((a, b) => a.at - b.at)
}

/** Each elapsed grid point is its own miss. The next value is the first slot still inside grace. */
export function gridMisses(dueAt: number, now: number, everyMin: number, graceMs: number, countedFrom: number) {
  const step = Math.max(1, everyMin) * 60_000
  const missed: number[] = []
  let slot = dueAt > 0 ? dueAt : now
  let guard = 0
  while (slot + graceMs < now && guard < 48 * 21) {
    if (slot >= countedFrom) missed.push(slot)
    slot += step
    guard += 1
  }
  return { missed, next: slot }
}

/** A completion-based gap is one missed current slot, then a new interval from now. */
export function rollingAfterGap(dueAt: number, now: number, everyMin: number, graceMs: number) {
  if (dueAt <= 0 || now <= dueAt + graceMs) return { missed: [] as number[], next: dueAt }
  return { missed: [dueAt], next: now + Math.max(1, everyMin) * 60_000 }
}

export function judgeFixed(slots: Slot[], kept: Set<string>, skipped: Set<string>, now: number, graceMs: number) {
  const missed: Slot[] = []
  let next: Slot | null = null
  for (const slot of slots) {
    if (kept.has(slot.id) || skipped.has(slot.id)) continue
    if (now > slot.at + graceMs) missed.push(slot)
    else if (!next) next = slot
  }
  return { missed, next, scheduled: slots.length }
}

export function consistencyExact(kept: number, missed: number, skipped: number) {
  const resolved = kept + missed + skipped
  if (resolved <= 0) return null
  return (kept / resolved) * 100
}

export type PeriodArchive = { period: string; amount: number; status: "attained" | "partial" | "missed" | "pending" }

export function closePeriod(amount: number, target: number, period: string, carry: boolean): { archive: PeriodArchive; nextAmount: number } {
  const status = amount >= target && target > 0 ? "attained" : amount > 0 ? "partial" : "missed"
  const nextAmount = carry ? Math.max(0, amount - target) : 0
  return { archive: { period, amount, status }, nextAmount }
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

/** Local dates are calendar labels. UTC arithmetic avoids DST-short days. */
export function pacePlan(total:number,done:number,start:string,end:string,today:string,baseline=0,cash=false){
 const days=(a:string,b:string)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)+1
 const span=days(start,end),left=days(today,end)
 if(!Number.isSafeInteger(span)||span<1||span>3660||!Number.isFinite(left)||!Number.isSafeInteger(total)||total<1||!Number.isSafeInteger(done))return null
 const base=Math.min(done,Math.max(0,baseline))
 const spread=(n:number,count:number)=>!cash&&n<count?distributeSpread(n,count):distributeTasks(n,count)
 const original=spread(total-base,span)
 const index=Math.min(span,Math.max(0,span-left+1))
 const expected=base+expectedByDay(original,index)
 const due=Math.max(0,expected-done)
 const remaining=Math.max(0,total-done)
 const recovery=left>0&&left<=span?spread(remaining,left):[]
 return {due,left,span,remaining,recovery,expected,original,index,behind:Math.max(0,base+expectedByDay(original,Math.max(0,index-1))-done)}
}
