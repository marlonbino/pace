import { createServerFn } from "@tanstack/react-start"
import { authMiddleware } from "@/lib/auth/middleware"
import { getSql } from "@/lib/db"
import type { Extra, PaceData, PaceEvent, PaceSnapshot, Task } from "@/lib/pace"

type StateRow = {
  activity_name: string
  interval_min: number
  routine_due_at: number
  water_due_at: number
  book_due_at: number
  paused: boolean
  paused_remaining_ms: number
  saving: number
  saving_target: number
  saving_name: string
  project_name: string
  project_days: number
  tasks: Task[] | string
  extras: Extra[] | string
  prompted_key: string
}

type EventRow = { client_id: string; kind: PaceEvent["kind"]; name: string; at_ms: number }

function asJson<T>(value: T[] | string, fallback: T[]): T[] {
  if (Array.isArray(value)) return value
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as T[]
      return Array.isArray(parsed) ? parsed : fallback
    } catch {
      return fallback
    }
  }
  return fallback
}

function rowToSnapshot(row: StateRow, events: EventRow[]): PaceSnapshot {
  return {
    activityName: row.activity_name,
    interval: row.interval_min,
    routineDueAt: Number(row.routine_due_at),
    waterDueAt: Number(row.water_due_at),
    bookDueAt: Number(row.book_due_at),
    paused: row.paused,
    pausedRemainingMs: Number(row.paused_remaining_ms),
    saving: row.saving,
    savingTarget: row.saving_target,
    savingName: row.saving_name,
    projectName: row.project_name,
    projectDays: row.project_days,
    tasks: asJson(row.tasks, []),
    extras: asJson(row.extras, []),
    promptedKey: row.prompted_key ?? "",
    events: events.map((event) => ({
      id: event.client_id,
      kind: event.kind,
      name: event.name,
      at: Number(event.at_ms),
    })),
  }
}

function cleanSnapshot(input: PaceSnapshot): PaceSnapshot {
  const text = (value: unknown, fallback: string) =>
    typeof value === "string" && value.trim() ? value.trim().slice(0, 80) : fallback
  const whole = (value: unknown, fallback: number, min = 0) => {
    const n = typeof value === "number" ? value : Number(value)
    return Number.isFinite(n) ? Math.max(min, Math.round(n)) : fallback
  }
  const tasks = Array.isArray(input.tasks)
    ? input.tasks
        .filter((task) => task && typeof task.name === "string" && typeof task.done === "boolean")
        .slice(0, 40)
        .map((task) => ({ name: task.name.slice(0, 80), done: task.done }))
    : []
  const extras = Array.isArray(input.extras)
    ? input.extras
        .filter(
          (extra) =>
            extra &&
            typeof extra.id === "string" &&
            typeof extra.name === "string" &&
            (extra.type === "repeat" || extra.type === "goal" || extra.type === "project") &&
            typeof extra.info === "string" &&
            typeof extra.done === "boolean",
        )
        .slice(0, 30)
        .map((extra) => ({
          id: extra.id.slice(0, 40),
          name: extra.name.slice(0, 80),
          type: extra.type,
          info: extra.info.slice(0, 120),
          done: extra.done,
          list: Array.isArray(extra.list)
            ? extra.list
                .filter((task) => task && typeof task.name === "string" && typeof task.done === "boolean")
                .slice(0, 40)
                .map((task) => ({ name: task.name.slice(0, 80), done: task.done }))
            : undefined,
        }))
    : []
  const events = Array.isArray(input.events)
    ? input.events
        .filter(
          (event) =>
            event &&
            typeof event.id === "string" &&
            (event.kind === "kept" || event.kind === "snoozed" || event.kind === "skipped") &&
            typeof event.name === "string" &&
            typeof event.at === "number",
        )
        .slice(0, 400)
        .map((event) => ({
          id: event.id.slice(0, 40),
          kind: event.kind,
          name: event.name.slice(0, 80),
          at: Math.round(event.at),
        }))
    : []
  return {
    activityName: text(input.activityName, "Routine check"),
    interval: Math.min(1440, whole(input.interval, 30, 1)),
    routineDueAt: whole(input.routineDueAt, Date.now(), 1),
    waterDueAt: whole(input.waterDueAt, Date.now(), 1),
    bookDueAt: whole(input.bookDueAt, Date.now(), 1),
    paused: !!input.paused,
    pausedRemainingMs: whole(input.pausedRemainingMs, 0),
    saving: whole(input.saving, 0),
    savingTarget: whole(input.savingTarget, 1, 1),
    savingName: text(input.savingName, "Monthly savings"),
    projectName: text(input.projectName, "Website redesign"),
    projectDays: Math.min(3650, whole(input.projectDays, 5, 1)),
    tasks,
    extras,
    promptedKey: text(input.promptedKey, "").slice(0, 80),
    events,
  }
}

async function readSnapshot(): Promise<PaceSnapshot | null> {
  const sql = await getSql()
  const rows = await sql<StateRow>`select activity_name, interval_min, routine_due_at, water_due_at, book_due_at, paused, paused_remaining_ms, saving, saving_target, saving_name, project_name, project_days, tasks, extras, prompted_key from pace_state where id = 1`
  if (!rows[0]) return null
  const events = await sql<EventRow>`select client_id, kind, name, at_ms from pace_events order by at_ms desc limit 400`
  return rowToSnapshot(rows[0], events)
}

/** Retired. The shared row is no longer read into a personal workspace. */
export const loadPaceState = createServerFn({ method: "GET" }).handler(async () => {
  return null
})

/** Retired. Personal records must not be written into the shared demo row. */
export const syncPaceState = createServerFn({ method: "POST" })
  .validator((input: unknown) => input)
  .handler(async () => {
    return null
  })

export const loadPrivatePace = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await getSql()
    const rows = await sql<{ payload: PaceData }>`select payload from pace_private where user_id = ${context.userId}`
    return rows[0]?.payload ?? null
  })

export const savePrivatePace = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => {
    if (!input || typeof input !== "object" || !("data" in input)) throw new Error("Missing pace")
    const data = (input as { data: unknown }).data
    if (!data || typeof data !== "object") throw new Error("Missing pace")
    const encoded = JSON.stringify(data)
    if (encoded.length > 500_000) throw new Error("Pace record is too large")
    return JSON.parse(encoded) as PaceData
  })
  .handler(async ({ data, context }) => {
    const sql = await getSql()
    const payload = JSON.stringify(data)
    await sql`
      insert into pace_private (user_id, payload)
      values (${context.userId}, ${payload}::jsonb)
      on conflict (user_id) do update set payload = excluded.payload, updated_at = now()
    `
    return { ok: true }
  })

export const deletePrivatePace = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await getSql()
    await sql`delete from pace_private where user_id = ${context.userId}`
    return { ok: true }
  })
