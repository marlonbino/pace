import * as Dialog from "@radix-ui/react-dialog"
import {
  Bell,
  BookOpen,
  ChartColumn,
  Check,
  ChevronRight,
  Clock as ClockIcon,
  Droplets,
  Ellipsis,
  Folder,
  House,
  Play,
  Plus,
  Target,
  UserRound,
  X,
} from "lucide-react"
import { useEffect, useId, useState, type ReactNode } from "react"
import { Bar, BarChart, Cell, ResponsiveContainer, XAxis } from "recharts"
import { Button } from "@/components/ui/button"
import { Landscape } from "@/components/pace/landscape"
import { usePace } from "@/components/pace/use-pace"
import { useCurrentUserState } from "@/lib/auth/use-current-user"
import { deletePrivatePace } from "@/lib/pace.functions"
import {
  applyRecovery,
  armPace,
  clockTime,
  consistency,
  countdownLabel,
  emptyPace,
  everyLabel,
  greetingFor,
  initialData,
  keepPromise,
  money,
  parts,
  parsePace,
  pauseFor,
  pauseRoutine,
  PRESETS,
  promiseList,
  quietNow,
  removeRoutine,
  sampleMilestones,
  sceneName,
  skipPromise,
  snoozePromise,
  weekBars,
  type Extra,
  type PaceData,
  type PaceTheme,
  type TargetType,
  type Task,
} from "@/lib/pace"
import { consistencyExact, distributeTasks, expectedByDay, recoveryPlan, scheduleSummary } from "@/lib/schedule"
import { makeRoutine } from "@/lib/routines"
import { cn } from "@/lib/utils"

type Tab = "today" | "targets" | "rhythm" | "you"

type Sheet =
  | { kind: "options" }
  | { kind: "routine"; id: string }
  | { kind: "project" }
  | { kind: "goal" }
  | { kind: "choose" }
  | { kind: "create"; type: TargetType; edit?: boolean; id?: string }
  | { kind: "extra"; id: string }
  | { kind: "reminder" }
  | { kind: "daylight" }
  | { kind: "welcome" }
  | { kind: "agenda" }
  | { kind: "briefing" }

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 24 24" aria-hidden>
      <path d="M3 17 10 5h5L8 17z" fill="currentColor" />
      <path d="M10 19 17 7h4l-7 12z" fill="currentColor" opacity="0.45" />
    </svg>
  )
}

function Meter({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <div className="meter mt-3" role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${v}%` }} />
    </div>
  )
}

function Clock({ seconds, compact }: { seconds: number; compact?: boolean }) {
  const p = parts(seconds)
  return (
    <p className={cn("display clock", compact && "clock-compact")} aria-label={`${p.h} hours ${p.m} minutes ${p.s} seconds`}>
      <span>{p.h}</span>
      <span data-colon>:</span>
      <span>{p.m}</span>
      <span data-colon>:</span>
      <span data-sec>{p.s}</span>
    </p>
  )
}

function projectPlan(data: PaceData) {
  const done = data.tasks.filter((task) => task.done).length
  const plan = distributeTasks(data.tasks.length, data.projectDays)
  const expected = expectedByDay(plan, Math.min(data.projectDay, plan.length))
  const behind = Math.max(0, expected - done)
  const left = data.tasks.length - done
  const daysLeft = Math.max(1, data.projectDays - data.projectDay)
  if (left === 0) return "Every milestone is done."
  if (behind === 0) return `The plan for ${data.projectDays} days is ${plan.join(", ")}.`
  const next = recoveryPlan(left, daysLeft)
  return `${behind} milestones behind. ${left} remain across ${daysLeft} working days. Suggested: ${next.join(" then ")}.`
}

function minutesOf(value: string) {
  const [h, m] = value.split(":").map(Number)
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0
  return h * 60 + m
}

function windowCopy(start: string, end: string, every: number, firstAfter = true) {
  return scheduleSummary(minutesOf(start), minutesOf(end), Math.max(1, every), firstAfter)
}

function downloadPace(data: PaceData) {
  const file = {
    schema: 2,
    exportedAt: new Date().toISOString(),
    data,
  }
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = "pace-backup.json"
  link.click()
  URL.revokeObjectURL(url)
}

function projectMeta(data: PaceData) {
  const done = data.tasks.filter((task) => task.done).length
  const plan = distributeTasks(data.tasks.length, data.projectDays)
  const expected = expectedByDay(plan, Math.min(data.projectDay, plan.length))
  const behind = expected - done
  if (behind > 0) return `${behind} behind schedule · ${done} of ${data.tasks.length}`
  return `${done} of ${data.tasks.length} · day ${data.projectDay}`
}

function RhythmStrip({ data, onOpen }: { data: PaceData; onOpen: () => void }) {
  const label = new Intl.DateTimeFormat("en-GB", {
    timeZone: data.timeZone === "local" ? undefined : "Africa/Nairobi",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date())
  const today = data.events.filter(
    (event) =>
      new Intl.DateTimeFormat("en-GB", {
        timeZone: data.timeZone === "local" ? undefined : "Africa/Nairobi",
        weekday: "long",
        day: "numeric",
        month: "long",
      }).format(new Date(event.at)) === label,
  )
  const kept = today.filter((event) => event.kind === "kept").length
  const skipped = today.filter((event) => event.kind === "skipped").length
  const missed = today.filter((event) => event.kind === "missed").length
  const exact = consistencyExact(kept, missed, skipped)
  const pieces = [
    { k: "kept", n: kept },
    { k: "missed", n: missed },
    { k: "skipped", n: skipped },
    { k: "pending", n: promiseList(data).filter((item) => item.seconds > 0).length },
  ].filter((part) => part.n > 0)
  const sum = pieces.reduce((total, part) => total + part.n, 0) || 1
  return (
    <button type="button" className="mt-6 w-full text-left" onClick={onOpen}>
      <span className="block text-sm font-medium">Today's rhythm</span>
      <span className="mt-1 block text-sm text-muted-foreground">
        {kept} kept{missed ? ` · ${missed} missed` : ""}{skipped ? ` · ${skipped} skipped` : ""} · {exact == null ? "nothing resolved" : `${Number.isInteger(exact) ? exact : exact.toFixed(1)}% of what's resolved`}
      </span>
      <span className="segment" aria-hidden>
        {pieces.map((part) => (
          <i key={part.k} data-k={part.k} style={{ width: `${(part.n / sum) * 100}%` }} />
        ))}
      </span>
    </button>
  )
}

export function PaceApp() {
  const { user, isPending } = useCurrentUserState()
  const userId = user && !user.isDevFallback ? user.id : null
  const pace = usePace(userId, !isPending)
  const { data, now, dateLabel, markPrompted } = pace
  const [node, setNode] = useState<HTMLDivElement | null>(null)
  const [tab, setTab] = useState<Tab>("today")
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [undo, setUndo] = useState<PaceData | null>(null)
  const [systemDark, setSystemDark] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)")
    const apply = () => setSystemDark(mq.matches)
    apply()
    mq.addEventListener("change", apply)
    return () => mq.removeEventListener("change", apply)
  }, [])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => {
      setToast(null)
      setUndo(null)
    }, 4200)
    return () => window.clearTimeout(id)
  }, [toast])

  const hero = promiseList(data)[0] ?? { id: "", name: "Nothing due", every: 30, seconds: 0, dueAt: 0 }
  const dueKey = `${hero.id}:${hero.dueAt}`

  useEffect(() => {
    const heroRoutine = data.routines.find((routine) => routine.id === hero.id)
    if (!hero.id || data.routines.length === 0 || hero.seconds > 0 || data.promptedKey === dueKey) return
    if (heroRoutine?.paused || (heroRoutine && heroRoutine.pausedUntil > Date.now())) return
    if (now != null && quietNow(data, now) && heroRoutine?.priority !== "high") return
    markPrompted(dueKey)
    if (heroRoutine?.alert === "silent") {
      if (sheet) setToast(`${hero.name} is due.`)
      else setSheet({ kind: "reminder" })
      return
    }
    if (typeof document !== "undefined" && document.hidden && typeof Notification !== "undefined" && Notification.permission === "granted") {
      try {
        new Notification(hero.name, { body: "This one is due.", tag: hero.id })
      } catch {
        /* the in-app reminder still opens */
      }
    }
    if (sheet) setToast(`${hero.name} is due.`)
    else setSheet({ kind: "reminder" })
  }, [data.routines, data.promptedKey, data.quietStart, data.quietEnd, dueKey, hero.seconds, hero.id, hero.name, now, sheet, markPrompted])

  const rate = consistency(data.doneCount, data.missed)

  function notify(message: string) {
    setToast(message)
  }

  useEffect(() => {
    if (!data.onboarded) setSheet((current) => current ?? { kind: "welcome" })
  }, [data.onboarded])

  function close() {
    if (sheet?.kind === "daylight") pace.goLive()
    setSheet(null)
  }

  const planKey = JSON.stringify([data.routines,data.extras,data.quietStart,data.quietEnd,data.timeZone,data.onboarded])
  useEffect(()=>{
    if (!import.meta.env.VITE_PACE_ANDROID || !data.onboarded) return
    const refresh = ()=>window.dispatchEvent(new CustomEvent("pace-plan",{detail:data}))
    refresh()
    window.addEventListener("focus",refresh)
    return ()=>window.removeEventListener("focus",refresh)
  },[planKey])
  function enableAlerts() {
    if(import.meta.env.VITE_PACE_ANDROID){window.dispatchEvent(new Event("pace-permission"));return}
    if (typeof Notification === "undefined") {
      notify("This browser can't send alerts.")
      return
    }
    if (Notification.permission === "granted") {
      notify("Alerts are on.")
      return
    }
    void Notification.requestPermission().then((result) => {
      notify(result === "granted" ? "Alerts are on." : "Alerts stay off.")
    })
  }

  function finishActive() {
    const current = promiseList(data)[0]
    const routine = data.routines.find((item) => item.id === current.id)
    if (routine?.paused) {
      pace.commit(pauseRoutine(data, Date.now(), current.id))
      notify("Resumed.")
      return
    }
    setUndo(data)
    const next = keepPromise(data, current.id)
    const following = promiseList(next)[0]
    pace.commit(next)
    close()
    notify(`${current.name} completed. Next is ${following.name}.`)
  }

  function snooze(id?: string) {
    const target = id ?? promiseList(data)[0].id
    const routine = data.routines.find((item) => item.id === target)
    pace.commit(snoozePromise(data, target))
    close()
    notify(`Snoozed for ${routine?.snoozeMin ?? data.snoozeMin} minutes.`)
  }

  function skipActive() {
    pace.commit(skipPromise(data, promiseList(data)[0].id))
    close()
    notify("Skipped this one.")
  }

  function togglePause() {
    const id = promiseList(data)[0]?.id
    const next = pauseRoutine(data, Date.now(), id)
    const routine = next.routines.find((item) => item.id === id)
    pace.commit(next)
    close()
    notify(routine?.paused ? "Paused." : "Resumed.")
  }

  const page =
    tab === "today" ? (
      <Today
        data={data}
        now={now}
        dateLabel={dateLabel}
        onDone={finishActive}
        onSnooze={() => snooze()}
        onMore={() => setSheet({ kind: "options" })}
        onRoutine={(id) => setSheet({ kind: "routine", id })}
        onProject={() => setSheet({ kind: "project" })}
        onGoal={() => setSheet({ kind: "goal" })}
        onExtra={(id) => setSheet({ kind: "extra", id })}
        onRhythm={() => setTab("rhythm")}
        onAgenda={() => setSheet({ kind: "agenda" })}
        onBriefing={() => setSheet({ kind: "briefing" })}
      />
    ) : tab === "targets" ? (
      <Targets
        data={data}
        onNew={() => setSheet({ kind: "choose" })}
        onActive={() => setSheet({ kind: "options" })}
        onRoutine={(id) => setSheet({ kind: "routine", id })}
        onProject={() => setSheet({ kind: "project" })}
        onGoal={() => setSheet({ kind: "goal" })}
        onExtra={(id) => setSheet({ kind: "extra", id })}
      />
    ) : tab === "rhythm" ? (
      <Rhythm data={data} rate={rate} />
    ) : (
      <You
        data={data}
        commit={pace.commit}
        onReminder={() => setSheet({ kind: "reminder" })}
        onAlerts={enableAlerts}
        notify={notify}
      />
    )

  const look =
    data.theme === "dark" ||
    (data.theme === "system" && systemDark) ||
    (data.theme === "time" && now != null && (now >= 19 * 60 || now < 6 * 60))
      ? "dark"
      : "light"

  return (
    <div className="stage">
      <div className="device" data-theme={look} ref={setNode}>
        <section className="sky">
          <button type="button" className="sky-hit" aria-label="Preview the day" onClick={() => setSheet({ kind: "daylight" })}>
            <Landscape minutes={data.live ? (now ?? data.preview) : data.preview} />
          </button>
        </section>

        <div className="paper">
          <div className="scroller">{page}</div>
          <nav className="nav" aria-label="Primary">
            <NavButton tab="today" current={tab} onSelect={setTab} icon={<House strokeWidth={1.75} className="size-5" />} label="Today" />
            <NavButton tab="targets" current={tab} onSelect={setTab} icon={<Target strokeWidth={1.75} className="size-5" />} label="Targets" />
            <button type="button" className="nav-plus" aria-label="New target" onClick={() => setSheet({ kind: "choose" })}>
              <Plus className="size-5" strokeWidth={1.75} />
            </button>
            <NavButton tab="rhythm" current={tab} onSelect={setTab} icon={<ChartColumn strokeWidth={1.75} className="size-5" />} label="Rhythm" />
            <NavButton tab="you" current={tab} onSelect={setTab} icon={<UserRound strokeWidth={1.75} className="size-5" />} label="You" />
          </nav>
        </div>

        {node && (
          <PaceSheet
            container={node}
            sheet={sheet}
            data={data}
            onClose={close}
            onDone={finishActive}
            onSnooze={snooze}
            onSkip={skipActive}
            onPause={togglePause}
            onEdit={() => setSheet({ kind: "create", type: "repeat", edit: true, id: promiseList(data)[0]?.id })}
            onChoose={(type) => setSheet({ kind: "create", type })}
            onBack={() => setSheet({ kind: "choose" })}
            notify={notify}
            commit={pace.commit}
            onScrub={pace.scrub}
            onPreset={pace.setPreset}
            onPlay={pace.togglePlay}
            onLive={pace.goLive}
            playing={pace.playing}
          />
        )}

        {toast && (
          <div className="toast" role="status">
            <div className="toast-row">
              <span>{toast}</span>
              {undo && (
                <button
                  type="button"
                  onClick={() => {
                    pace.commit(undo)
                    setUndo(null)
                    setToast(null)
                  }}
                >
                  Undo
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function NavButton({
  tab,
  current,
  onSelect,
  icon,
  label,
}: {
  tab: Tab
  current: Tab
  onSelect: (tab: Tab) => void
  icon: ReactNode
  label: string
}) {
  const on = tab === current
  return (
    <button type="button" className={on ? "on" : undefined} aria-current={on ? "page" : undefined} onClick={() => onSelect(tab)}>
      {icon}
      {label}
    </button>
  )
}

function Today({
  data,
  now,
  dateLabel,
  onDone,
  onSnooze,
  onMore,
  onRoutine,
  onProject,
  onGoal,
  onExtra,
  onRhythm,
  onAgenda,
  onBriefing,
}: {
  data: PaceData
  now: number | null
  dateLabel: string
  onDone: () => void
  onSnooze: () => void
  onMore: () => void
  onRoutine: (which: string) => void
  onProject: () => void
  onGoal: () => void
  onExtra: (id: string) => void
  onRhythm: () => void
  onAgenda: () => void
  onBriefing: () => void
}) {
  const list = promiseList(data)
  const hero = list[0] ?? { id: "", name: "Nothing waiting", every: 30, seconds: 0, dueAt: 0 }
  const rest = list.slice(1)
  const heroRoutine = data.routines.find((routine) => routine.id === hero.id)
  const due = !hero.id
    ? "Add a routine when you want one."
    : heroRoutine?.paused
      ? "Paused"
      : hero.seconds === 0
        ? "Due now"
        : now == null
          ? everyLabel(hero.every)
          : `${everyLabel(hero.every)} · due ${clockTime(now + hero.seconds / 60, data.hour12)}`
  const tasksDone = data.tasks.filter((t) => t.done).length
  const projectPct = data.tasks.length ? Math.round((tasksDone / data.tasks.length) * 100) : 0
  const goalPct = Math.min(100, Math.round((data.saving / data.savingTarget) * 100))
  const resume = !!heroRoutine?.paused

  return (
    <div className="px-6 pt-4 pb-6">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-xl font-medium tracking-tight">
          {now == null ? "Hello" : greetingFor(now)}, {data.displayName}
        </h1>
        <button type="button" className="shrink-0 text-sm font-medium text-muted-foreground" onClick={onRhythm}>
          {data.doneCount} kept
        </button>
      </div>
      <p className="mt-0.5 text-sm text-muted-foreground">
        {dateLabel || "Today"}
        <button type="button" className="ml-3 font-medium text-foreground" onClick={onAgenda}>
          Agenda
        </button>
        <button type="button" className="ml-3 font-medium text-foreground" onClick={onBriefing}>
          Briefing
        </button>
      </p>

      <div className="mt-4">
        <h2 className="truncate text-base font-medium">{hero.name}</h2>
        <Clock seconds={hero.seconds} compact />
        <p className="mt-1 text-sm text-muted-foreground">{due}</p>
        <div className="mt-3 flex gap-2">
          <Button className="flex-1" onClick={onDone}>
            {resume ? <Play className="size-4 translate-x-px" strokeWidth={1.75} /> : <Check className="size-4" strokeWidth={2} />}
            {resume ? "Resume" : "Mark done"}
          </Button>
          <Button variant="secondary" onClick={onSnooze}>
            Snooze
          </Button>
          <Button variant="secondary" aria-label="Snooze, pause, or edit" onClick={onMore}>
            <Ellipsis className="size-4" strokeWidth={1.75} />
          </Button>
        </div>
      </div>

      <RhythmStrip data={data} onOpen={onRhythm} />

      <section className="mt-6">
        <h2 className="text-sm font-medium">Next</h2>
        <div className="mt-1">
          {rest.map((item) => (
            <ScheduleRow
              key={item.id}
              time={now == null ? "" : clockTime(now + item.seconds / 60, data.hour12)}
              title={item.name}
              meta={everyLabel(item.every)}
              remain={countdownLabel(item.seconds)}
              onClick={() => (data.routines.some((routine) => routine.id === item.id) ? onRoutine(item.id) : onExtra(item.id))}
            />
          ))}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-medium">Underway</h2>
        <div className="mt-1">
          {data.tasks.length > 0 && (
            <ProgressRow
              title={data.projectName}
              meta={projectMeta(data)}
              value={projectPct}
              onClick={onProject}
            />
          )}
          <ProgressRow
            title={data.savingName}
            meta={`${money(data.saving)} of ${money(data.savingTarget)}`}
            value={goalPct}
            onClick={onGoal}
          />
          {data.extras.map((extra) => (
            <ProgressRow
              key={extra.id}
              title={extra.name}
              meta={extra.info}
              value={extra.list ? listPct(extra.list) : extra.done ? 100 : 0}
              onClick={() => onExtra(extra.id)}
            />
          ))}
        </div>
      </section>
    </div>
  )
}

function ScheduleRow({
  time,
  title,
  meta,
  remain,
  onClick,
}: {
  time: string
  title: string
  meta: string
  remain: string
  onClick: () => void
}) {
  return (
    <button type="button" className="row-line" onClick={onClick}>
      <span className="text-sm tabular-nums text-muted-foreground">{time}</span>
      <span className="min-w-0">
        <span className="block font-medium">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{meta}</span>
      </span>
      <span className="text-sm font-medium tabular-nums">{remain}</span>
    </button>
  )
}

function ProgressRow({
  title,
  meta,
  value,
  onClick,
}: {
  title: string
  meta: string
  value: number
  onClick: () => void
}) {
  return (
    <button type="button" className="block w-full border-t border-border py-3 text-left first:border-t-0" onClick={onClick}>
      <span className="flex items-baseline justify-between gap-3">
        <span className="font-medium">{title}</span>
        <span className="text-sm tabular-nums text-muted-foreground">{Math.round(value)}%</span>
      </span>
      <span className="mt-1 block text-sm text-muted-foreground">{meta}</span>
      <Meter value={value} />
    </button>
  )
}

function listPct(list: Task[]) {
  if (!list.length) return 0
  return Math.round((list.filter((t) => t.done).length / list.length) * 100)
}

function Targets({
  data,
  onNew,
  onActive,
  onRoutine,
  onProject,
  onGoal,
  onExtra,
}: {
  data: PaceData
  onNew: () => void
  onActive: () => void
  onRoutine: (id: string) => void
  onProject: () => void
  onGoal: () => void
  onExtra: (id: string) => void
}) {
  const [query, setQuery] = useState("")
  const done = data.tasks.filter((t) => t.done).length
  const q = query.trim().toLowerCase()
  const extras = data.extras.filter((extra) => !q || extra.name.toLowerCase().includes(q))
  const show = (label: string) => !q || label.toLowerCase().includes(q)
  return (
    <div className="px-6 pt-7 pb-10">
      <h1 className="text-2xl font-medium tracking-tight">Targets</h1>
      <p className="mt-1 text-sm text-muted-foreground">Routines, goals, and projects in one list.</p>
      <input className="field mt-4" value={query} placeholder="Search" aria-label="Search targets" onChange={(e) => setQuery(e.target.value)} />
      <Button className="mt-4 w-full" onClick={onNew}>
        <Plus className="size-4" strokeWidth={1.75} />
        New target
      </Button>
      <div className="mt-4">
        {data.routines
          .filter((routine) => show(routine.name))
          .map((routine) => (
            <TargetRow
              key={routine.id}
              icon={<ClockIcon className="size-4" strokeWidth={1.75} />}
              title={routine.name}
              meta={everyLabel(routine.every)}
              onClick={() => onRoutine(routine.id)}
            />
          ))}
        {show(data.projectName) && <TargetRow icon={<Folder className="size-4" strokeWidth={1.75} />} title={data.projectName} meta={`${done} of ${data.tasks.length} milestones`} onClick={onProject} />}
        {show(data.savingName) && <TargetRow icon={<Target className="size-4" strokeWidth={1.75} />} title={data.savingName} meta={money(data.saving)} onClick={onGoal} />}
        {extras.map((extra) => (
          <TargetRow
            key={extra.id}
            icon={extra.type === "project" ? <Folder className="size-4" strokeWidth={1.75} /> : extra.type === "goal" ? <Target className="size-4" strokeWidth={1.75} /> : <ClockIcon className="size-4" strokeWidth={1.75} />}
            title={extra.name}
            meta={extra.info}
            onClick={() => onExtra(extra.id)}
          />
        ))}
      </div>
    </div>
  )
}

function TargetRow({ icon, title, meta, onClick }: { icon: ReactNode; title: string; meta: string; onClick: () => void }) {
  return (
    <button type="button" className="flex w-full items-center gap-3 border-t border-border py-4 text-left first:border-t-0" onClick={onClick}>
      <span className="text-muted-foreground">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        <span className="mt-0.5 block truncate text-sm text-muted-foreground">{meta}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
    </button>
  )
}

function Rhythm({ data, rate }: { data: PaceData; rate: number }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const rows = weekBars(data.events)
  return (
    <div className="px-6 pt-7 pb-10">
      <h1 className="text-2xl font-medium tracking-tight">Rhythm</h1>
      <p className="mt-1 text-sm text-muted-foreground">What you actually kept, by day.</p>
      <p className="display mt-8 text-6xl">{rate}%</p>
      <p className="mt-3 text-sm text-muted-foreground">
        {data.doneCount} kept · {data.missed} missed or skipped
      </p>
      <h2 className="mt-10 text-base font-medium">Last seven days</h2>
      <div className="mt-4 h-40">
        {mounted && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
              <XAxis dataKey="d" axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <Bar dataKey="v" radius={[4, 4, 0, 0]} maxBarSize={22}>
                {rows.map((row, i) => (
                  <Cell key={row.id} fill="var(--foreground)" fillOpacity={i === rows.length - 1 ? 1 : 0.28} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Each bar is a real day. Nothing here is filled in for show.</p>
      <h2 className="mt-10 text-base font-medium">Last sixteen weeks</h2>
      <div className="mt-4 grid grid-cols-7 gap-1" aria-label="Consistency heatmap">
        {heatCells(data.events).map((cell) => (
          <span
            key={cell.key}
            title={`${cell.key}: ${cell.kept} kept`}
            className="aspect-square rounded-sm bg-foreground"
            style={{ opacity: cell.kept === 0 ? 0.08 : Math.min(1, 0.25 + cell.kept * 0.2) }}
          />
        ))}
      </div>
    </div>
  )
}

function heatCells(events: PaceData["events"]) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Array.from({ length: 16 * 7 }, (_, index) => {
    const day = new Date(today.getTime() - (16 * 7 - 1 - index) * 86_400_000)
    const kept = events.filter((event) => event.kind === "kept" && new Date(event.at).toDateString() === day.toDateString()).length
    return { key: day.toISOString().slice(0, 10), kept }
  })
}

function You({
  data,
  commit,
  onReminder,
  onAlerts,
  notify,
}: {
  data: PaceData
  commit: (next: PaceData, save?: boolean) => void
  onReminder: () => void
  onAlerts: () => void
  notify: (message: string) => void
}) {
  const themes: { id: PaceTheme; label: string }[] = [
    { id: "light", label: "Light" },
    { id: "dark", label: "Dark" },
    { id: "system", label: "Device" },
    { id: "time", label: "With the day" },
  ]
  return (
    <div className="px-6 pt-7 pb-10">
      <h1 className="text-2xl font-medium tracking-tight">{data.displayName}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {data.timeZone === "local" ? "This device's time" : "Nairobi time"}
      </p>
      <label className="mt-8 block">
        <span className="mb-2 block text-sm font-medium">Name</span>
        <input
          className="field"
          value={data.displayName}
          maxLength={40}
          onChange={(e) => commit({ ...data, displayName: e.target.value || "Marlon" }, false)}
          onBlur={() => commit(data)}
        />
      </label>
      <h2 className="mt-8 text-base font-medium">Appearance</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {themes.map((theme) => (
          <button key={theme.id} type="button" className={cn("chip", data.theme === theme.id && "chip-on")} onClick={() => commit({ ...data, theme: theme.id })}>
            {theme.label}
          </button>
        ))}
      </div>
      <h2 className="mt-8 text-base font-medium">Time</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={cn("chip", data.timeZone === "local" && "chip-on")} onClick={() => commit({ ...data, timeZone: "local", live: true })}>
          Device
        </button>
        <button
          type="button"
          className={cn("chip", data.timeZone === "Africa/Nairobi" && "chip-on")}
          onClick={() => commit({ ...data, timeZone: "Africa/Nairobi", live: true })}
        >
          Nairobi
        </button>
      </div>
      <p className="mt-3 text-sm text-pretty text-muted-foreground">
        The landscape follows the clock you choose. Previewing a time of day does not move your reminders.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={cn("chip", data.hour12 && "chip-on")} onClick={() => commit({ ...data, hour12: true })}>
          12-hour
        </button>
        <button type="button" className={cn("chip", !data.hour12 && "chip-on")} onClick={() => commit({ ...data, hour12: false })}>
          24-hour
        </button>
      </div>
      <h2 className="mt-8 text-base font-medium">Quiet hours</h2>
      <p className="mt-2 text-sm text-pretty text-muted-foreground">
        {data.quietStart === data.quietEnd ? "Off. Reminders can arrive at any hour." : "Ordinary reminders wait during these hours."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={cn("chip", data.quietStart === data.quietEnd && "chip-on")} onClick={() => commit({ ...data, quietStart: 0, quietEnd: 0 })}>
          Off
        </button>
        <button type="button" className={cn("chip", data.quietStart === 22 * 60 && data.quietEnd === 7 * 60 && "chip-on")} onClick={() => commit({ ...data, quietStart: 22 * 60, quietEnd: 7 * 60 })}>
          10 PM – 7 AM
        </button>
      </div>
      <h2 className="mt-8 text-base font-medium">This device</h2>
      <p className="mt-2 text-sm text-pretty text-muted-foreground">
        Your pace stays on this device. A signed-in account keeps a private copy. It is never written into the shared demo.
      </p>
      <Button variant="secondary" className="mt-4 w-full" onClick={() => downloadPace(data)}>
        Export backup
      </Button>
      <label className="mt-2 flex h-12 cursor-pointer items-center justify-center rounded-xl border border-border text-sm font-medium">
        Import backup
        <input
          type="file"
          accept="application/json"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ""
            if (!file) return
            void file.text().then((text) => {
              try {
                const parsed = JSON.parse(text) as { schema?: number; data?: PaceData }
                const body = parsed && parsed.schema === 2 && parsed.data ? parsed.data : (parsed as unknown as PaceData)
                if (!body || typeof body !== "object" || typeof body.activityName !== "string") {
                  notify("That file is not a Pace backup.")
                  return
                }
                commit(armPace({ ...parsePace(body), onboarded: true, live: true }))
                notify("Backup restored on this device.")
              } catch {
                notify("That file could not be read.")
              }
            })
          }}
        />
      </label>
      <h2 className="mt-8 text-base font-medium">Alerts</h2>
      <p className="mt-2 text-sm text-pretty text-muted-foreground">
        {import.meta.env.VITE_PACE_ANDROID ? "Android beta · On-device data. Enable notifications for up to 128 upcoming reminders. Reopen regularly to refresh. Delivery may be delayed." : "Browser alerts depend on Pace staying active. Background delivery can be delayed."}
      </p>
      <Button className="mt-4 w-full" onClick={onAlerts}>
        Turn on alerts
      </Button>
      <Button variant="secondary" className="mt-2 w-full" onClick={onReminder}>
        Preview a reminder
      </Button>
      <Button
        variant="ghost"
        className="mt-6 w-full text-muted-foreground"
        onClick={() => {
          const typed = window.prompt("Type delete to remove the signed-in copy and clear this device.")
          if (typed !== "delete") return
          void deletePrivatePace()
            .catch(() => undefined)
            .finally(() => {
              commit(armPace(emptyPace(data.displayName)))
              notify("This device was cleared.")
            })
        }}
      >
        Delete pace on this device
      </Button>
      <Button
        variant="ghost"
        className="mt-2 w-full text-muted-foreground"
        onClick={() => {
          commit(armPace({ ...initialData }))
          notify("Started clean. Demo targets are back.")
        }}
      >
        Reset demo data
      </Button>
    </div>
  )
}

function PaceSheet({
  container,
  sheet,
  data,
  onClose,
  onDone,
  onSnooze,
  onSkip,
  onPause,
  onEdit,
  onChoose,
  onBack,
  notify,
  commit,
  onScrub,
  onPreset,
  onPlay,
  onLive,
  playing,
}: {
  container: HTMLElement
  sheet: Sheet | null
  data: PaceData
  onClose: () => void
  onDone: () => void
  onSnooze: (id?: string) => void
  onSkip: () => void
  onPause: () => void
  onEdit: () => void
  onChoose: (type: TargetType) => void
  onBack: () => void
  notify: (message: string) => void
  commit: (next: PaceData, save?: boolean) => void
  onScrub: (minutes: number) => void
  onPreset: (minutes: number) => void
  onPlay: () => void
  onLive: () => void
  playing: boolean
}) {
  const titleId = useId()
  return (
    <Dialog.Root open={sheet !== null} onOpenChange={(open) => { if (!open) onClose() }}>
      <Dialog.Portal container={container}>
        <Dialog.Overlay className="sheet-overlay" />
        <Dialog.Content className="sheet-content" aria-labelledby={titleId}>
          {sheet && (
            <SheetBody
              sheet={sheet}
              data={data}
              titleId={titleId}
              onClose={onClose}
              onDone={onDone}
              onSnooze={onSnooze}
              onSkip={onSkip}
              onPause={onPause}
              onEdit={onEdit}
              onChoose={onChoose}
              onBack={onBack}
              notify={notify}
              commit={commit}
              onScrub={onScrub}
              onPreset={onPreset}
              onPlay={onPlay}
              onLive={onLive}
              playing={playing}
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function SheetFrame({
  titleId,
  title,
  description,
  children,
}: {
  titleId: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div className="px-6 pt-3 pb-8">
      <div className="mx-auto h-1 w-8 rounded-full bg-border" />
      <div className="mt-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Dialog.Title id={titleId} className="display text-3xl text-balance">
            {title}
          </Dialog.Title>
          <Dialog.Description className="mt-2 text-sm text-pretty text-muted-foreground">{description}</Dialog.Description>
        </div>
        <Dialog.Close className="press grid size-11 shrink-0 place-items-center rounded-full bg-muted" aria-label="Close">
          <X className="size-4" strokeWidth={1.75} />
        </Dialog.Close>
      </div>
      <div className="mt-5">{children}</div>
    </div>
  )
}

function SheetBody(props: {
  sheet: Sheet
  data: PaceData
  titleId: string
  onClose: () => void
  onDone: () => void
  onSnooze: (id?: string) => void
  onSkip: () => void
  onPause: () => void
  onEdit: () => void
  onChoose: (type: TargetType) => void
  onBack: () => void
  notify: (message: string) => void
  commit: (next: PaceData, save?: boolean) => void
  onScrub: (minutes: number) => void
  onPreset: (minutes: number) => void
  onPlay: () => void
  onLive: () => void
  playing: boolean
}) {
  const { sheet, data } = props
  const hero = promiseList(data)[0]
  if (sheet.kind === "briefing") {
    const waiting = promiseList(data)
    const next = waiting[0]
    const behind = data.tasks.filter((task) => !task.done).length
    return (
      <SheetFrame titleId={props.titleId} title={`Briefing for ${data.displayName}`} description="Counted from this pace. Nothing here is guessed.">
        <p className="text-sm text-muted-foreground">{data.routines.length} routines. {data.doneCount} kept today. {data.missed} missed today.</p>
        <p className="mt-3 text-sm">{next ? `Next is ${next.name}.` : "Nothing is waiting."}</p>
        <p className="mt-3 text-sm text-muted-foreground">{behind} milestones are still open on {data.projectName}.</p>
      </SheetFrame>
    )
  }
  if (sheet.kind === "agenda") {
    return (
      <SheetFrame titleId={props.titleId} title="Agenda" description="Each routine keeps its own next time.">
        {data.routines.map((routine) => (
          <p key={routine.id} className="border-t border-border py-3 text-sm first:border-t-0">
            {routine.name} · {routine.dueAt ? new Date(routine.dueAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "Not armed"}
          </p>
        ))}
        {data.routines.length === 0 && <p className="text-sm text-muted-foreground">No routines yet.</p>}
      </SheetFrame>
    )
  }
  if (sheet.kind === "welcome") {
    return (
      <SheetFrame titleId={props.titleId} title="This pace is yours" description="Nothing here is shared with another person unless you sign in later.">
        <div className="flex flex-col gap-2">
          <Button
            className="w-full"
            onClick={() => {
              props.commit(armPace(emptyPace(data.displayName)))
              props.onClose()
            }}
          >
            Start fresh
          </Button>
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              props.commit({ ...data, onboarded: true })
              props.onClose()
            }}
          >
            Keep the sample
          </Button>
        </div>
      </SheetFrame>
    )
  }
  if (sheet.kind === "daylight") {
    return (
      <SheetFrame titleId={props.titleId} title="The day" description="This only changes the landscape.">
        <p className="text-sm text-muted-foreground">{sceneName(data.preview)} · {clockTime(data.preview, data.hour12)}. Reminders stay on the real clock.</p>
        <input
          className="ruler mt-4"
          type="range"
          min={0}
          max={1439}
          value={Math.round(data.preview)}
          aria-label="Time of day"
          onChange={(e) => props.onScrub(Number(e.target.value))}
        />
        <div className="flex justify-between">
          {PRESETS.map((preset) => (
            <button key={preset.id} type="button" className={cn("preset", Math.abs(data.preview - preset.minutes) < 20 && "on")} onClick={() => props.onPreset(preset.minutes)}>
              {preset.label}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-col gap-2">
          <Button variant="secondary" className="w-full" onClick={props.onPlay}>
            {props.playing ? "Pause the day" : "Play the day"}
          </Button>
          <Button className="w-full" onClick={() => { props.onLive(); props.onClose() }}>
            Back to now
          </Button>
        </div>
      </SheetFrame>
    )
  }
  if (sheet.kind === "options") {
    return (
      <SheetFrame titleId={props.titleId} title={hero.name} description={everyLabel(hero.every)}>
        <div className="flex flex-col gap-2">
          <Button variant="secondary" className="w-full" onClick={() => props.onSnooze()}>
            Snooze 5 min
          </Button>
          {data.routines.some((routine) => routine.id === hero.id) && (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => {
                props.commit(pauseFor(data, 3 * 24 * 60 * 60 * 1000, Date.now(), hero.id))
                props.onClose()
                props.notify("Paused for 3 days. Those slots are not missed.")
              }}
            >
              Pause 3 days
            </Button>
          )}
          {data.routines.some((routine) => routine.id === hero.id) && (
            <Button variant="secondary" className="w-full" onClick={props.onEdit}>
              Edit activity
            </Button>
          )}
          <Button variant="destructive" className="w-full" onClick={props.onSkip}>
            Skip this reminder
          </Button>
        </div>
      </SheetFrame>
    )
  }
  if (sheet.kind === "routine") {
    const routine = data.routines.find((item) => item.id === sheet.id)
    if (!routine) return null
    const item = promiseList(data).find((entry) => entry.id === routine.id)
    return (
      <SheetFrame titleId={props.titleId} title={routine.name} description={everyLabel(routine.every)}>
        <p className="display text-5xl">{countdownLabel(item?.seconds ?? 0)}</p>
        <div className="mt-6 flex flex-col gap-2">
          <Button
            className="w-full"
            onClick={() => {
              props.commit(keepPromise(data, routine.id))
              props.onClose()
              props.notify("Kept.")
            }}
          >
            <Check className="size-4" strokeWidth={2} />
            Mark done
          </Button>
          <Button variant="secondary" className="w-full" onClick={() => props.onSnooze(routine.id)}>
            Snooze {routine.snoozeMin} min
          </Button>
          <Button
            variant="ghost"
            className="w-full text-muted-foreground"
            onClick={() => {
              props.commit(removeRoutine(data, routine.id))
              props.onClose()
              props.notify("Removed. The others are unchanged.")
            }}
          >
            Remove
          </Button>
        </div>
      </SheetFrame>
    )
  }
  if (sheet.kind === "project") {
    const done = data.tasks.filter((t) => t.done).length
    return (
      <SheetFrame titleId={props.titleId} title={data.projectName} description={`${done} of ${data.tasks.length} milestones`}>
        <p className="mt-3 text-sm text-pretty text-muted-foreground">{projectPlan(data)}</p>
        {data.tasks.some((task) => !task.done) && (
          <Button
            variant="secondary"
            className="mt-4 w-full"
            onClick={() => {
              props.commit({ ...data, tasks: applyRecovery(data.tasks, data.projectDay, data.projectDays) })
              props.notify("Schedule applied. Finished work stayed put.")
            }}
          >
            Apply schedule
          </Button>
        )}
        <div className="mt-4">
          {data.tasks.map((task, i) => (
            <button
              key={task.name}
              type="button"
              className="flex w-full items-center gap-3 border-t border-border py-3.5 text-left first:border-t-0"
              onClick={() => {
                const tasks = data.tasks.map((t, j) => (j === i ? { ...t, done: !t.done } : t))
                props.commit({ ...data, tasks })
                if (tasks.every((t) => t.done)) props.notify("Project complete.")
                else if (tasks[i].done) props.notify("Milestone kept.")
              }}
            >
              <span className={cn("check", task.done && "on")}>{task.done && <Check className="size-3.5" strokeWidth={2.5} />}</span>
              <span className={cn("min-w-0 flex-1", task.done && "text-muted-foreground line-through")}>{task.name}</span>
              {task.day ? <span className="text-sm text-muted-foreground">Day {task.day}</span> : null}
            </button>
          ))}
        </div>
      </SheetFrame>
    )
  }
  if (sheet.kind === "goal") {
    return <GoalSheet {...props} />
  }
  if (sheet.kind === "choose") {
    return (
      <SheetFrame titleId={props.titleId} title="New target" description="Choose what you want to track.">
        <Choice title="Recurring" meta="A reminder on a rhythm." onClick={() => props.onChoose("repeat")} />
        <Choice title="Goal" meta="A number to reach." onClick={() => props.onChoose("goal")} />
        <Choice title="One time" meta="A single reminder, not a rhythm." onClick={() => props.onChoose("once")} />
      </SheetFrame>
    )
  }
  if (sheet.kind === "create") {
    return (
      <CreateForm
        key={`${sheet.type}-${sheet.id ?? "new"}-${sheet.edit ? "edit" : "new"}`}
        type={sheet.type}
        edit={!!sheet.edit}
        routineId={sheet.id}
        data={data}
        titleId={props.titleId}
        onBack={sheet.edit ? undefined : props.onBack}
        notify={props.notify}
        commit={props.commit}
        onClose={props.onClose}
      />
    )
  }
  if (sheet.kind === "extra") {
    const extra = data.extras.find((item) => item.id === sheet.id)
    if (!extra) return null
    return <ExtraSheet extra={extra} data={data} titleId={props.titleId} commit={props.commit} notify={props.notify} onClose={props.onClose} />
  }
  return (
    <SheetFrame titleId={props.titleId} title={hero.name} description="This one is due.">
      <Clock seconds={hero.seconds} />
      <div className="mt-6 flex flex-col gap-2">
        <Button className="w-full" onClick={props.onDone}>
          <Check className="size-4" strokeWidth={2} />
          Mark done
        </Button>
        <Button variant="secondary" className="w-full" onClick={() => props.onSnooze()}>
          Snooze 5 min
        </Button>
        <Button variant="destructive" className="w-full" onClick={props.onSkip}>
          Skip this time
        </Button>
      </div>
    </SheetFrame>
  )
}

function Choice({ title, meta, onClick }: { title: string; meta: string; onClick: () => void }) {
  return (
    <button type="button" className="flex w-full items-center gap-3 border-t border-border py-4 text-left first:border-t-0" onClick={onClick}>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{meta}</span>
      </span>
      <ChevronRight className="size-4 text-muted-foreground" strokeWidth={1.75} />
    </button>
  )
}

function GoalSheet({
  data,
  titleId,
  commit,
  notify,
  onClose,
}: {
  data: PaceData
  titleId: string
  commit: (next: PaceData, save?: boolean) => void
  notify: (message: string) => void
  onClose: () => void
}) {
  const [amount, setAmount] = useState("")
  const pct = data.savingTarget > 0 ? (data.saving / data.savingTarget) * 100 : 0
  return (
    <SheetFrame titleId={titleId} title={data.savingName} description="Adding an amount is not the same as replacing the total.">
      <p className="display text-4xl">{money(data.saving)}</p>
      <p className="mt-2 text-sm text-muted-foreground">
        of {money(data.savingTarget)} · {Math.round(pct)}%
        {data.saving < data.savingTarget ? ` · ${money(data.savingTarget - data.saving)} remaining` : ""}
      </p>
      <Meter value={pct} />
      {data.goalPeriods.length > 0 && (
        <div className="mt-4">
          {data.goalPeriods.map((row) => (
            <p key={row.period} className="text-sm text-muted-foreground">
              {row.period} · {money(row.amount)} · {row.status}
            </p>
          ))}
        </div>
      )}
      <button type="button" className={cn("chip mt-4", data.carrySavings && "chip-on")} onClick={() => commit({ ...data, carrySavings: !data.carrySavings })}>
        {data.carrySavings ? "Carry extra into the next month" : "Each month stands alone"}
      </button>
      <label className="mt-6 block">
        <span className="mb-2 block text-sm font-medium">Add an amount</span>
        <input className="field" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </label>
      <div className="mt-4 flex flex-col gap-2">
        <Button
          className="w-full"
          onClick={() => {
            const n = Number(amount)
            if (!Number.isFinite(n) || n <= 0) {
              notify("Enter an amount to add.")
              return
            }
            const saving = data.saving + n
            commit({
              ...data,
              saving,
              savingsLog: [{ id: `m-${Date.now().toString(36)}`, delta: n, total: saving, at: Date.now() }, ...data.savingsLog].slice(0, 200),
            })
            setAmount("")
            if (saving >= data.savingTarget) notify("Goal attained.")
            else notify(`${money(n)} added.`)
          }}
        >
          Add progress
        </Button>
        <Button
          className="w-full"
          onClick={() => {
            commit({ ...data, saving: Math.max(data.saving, data.savingTarget) })
            onClose()
            notify("Target reached.")
          }}
        >
          Attained
        </Button>
        <Button
          variant="destructive"
          className="w-full"
          onClick={() => {
            onClose()
            notify("Noted. Still in progress.")
          }}
        >
          Not yet
        </Button>
      </div>
    </SheetFrame>
  )
}

function CreateForm({
  type,
  edit,
  routineId,
  data,
  titleId,
  onBack,
  notify,
  commit,
  onClose,
}: {
  type: TargetType
  edit: boolean
  routineId?: string
  data: PaceData
  titleId: string
  onBack?: () => void
  notify: (message: string) => void
  commit: (next: PaceData, save?: boolean) => void
  onClose: () => void
}) {
  const current = data.routines.find((routine) => routine.id === routineId)
  const [name, setName] = useState(edit && current ? current.name : "")
  const [interval, setInterval] = useState(String(edit && current ? current.every : 30))
  const [mode, setMode] = useState(current?.mode ?? "fixed")
  const [startAt, setStartAt] = useState("23:00")
  const [endAt, setEndAt] = useState("11:00")
  const [firstAfter, setFirstAfter] = useState(current?.firstAfter ?? true)
  const [weekdays, setWeekdays] = useState<number[]>(current?.weekdays ?? [])
  const [grace, setGrace] = useState(String(current?.graceMin ?? 5))
  const [snoozeFor, setSnoozeFor] = useState(String(current?.snoozeMin ?? 5))
  const [priority, setPriority] = useState(current?.priority ?? "normal")
  const [alert, setAlert] = useState(current?.alert ?? "standard")
  const [excluded, setExcluded] = useState((current?.excludedDates ?? []).join(", "))
  const [amount, setAmount] = useState("30000")
  const [period, setPeriod] = useState("Monthly")
  const [goalKind, setGoalKind] = useState<"money" | "count" | "yesno">("money")
  const [days, setDays] = useState("5")
  const [milestones, setMilestones] = useState("")

  function save() {
    const label = name.trim()
    if (!label) {
      notify("Enter a name.")
      return
    }
    if (type === "repeat") {
      const n = Number(interval)
      if (!Number.isInteger(n) || n < 1) {
        notify("Choose a whole number of minutes.")
        return
      }
      if (edit && current) {
        const start = minutesOf(startAt)
        const end = minutesOf(endAt)
        commit({
          ...data,
          routines: data.routines.map((routine) =>
            routine.id === current.id
              ? {
                  ...routine,
                  name: label,
                  every: n,
                  mode,
                  windowed: true,
                  windowStart: start,
                  windowEnd: end,
                  firstAfter,
                  weekdays,
                  excludedDates: excluded.split(",").map((day) => day.trim()).filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day)),
                  graceMin: Math.max(0, Math.round(Number(grace) || 0)),
                  snoozeMin: Math.max(1, Math.round(Number(snoozeFor) || routine.snoozeMin)),
                  priority,
                  alert,
                  countedFrom: Date.now(),
                }
              : routine,
          ),
        })
        onClose()
        notify("Changes saved. Other routines were left as they are.")
        return
      }
      const routine = makeRoutine({
        id: `r-${Date.now().toString(36)}`,
        name: label,
        every: n,
        mode,
        dueAt: Date.now() + n * 60_000,
        leadSec: n * 60,
        windowed: true,
        windowStart: minutesOf(startAt),
        windowEnd: minutesOf(endAt),
        firstAfter,
        weekdays,
        excludedDates: excluded.split(",").map((day) => day.trim()).filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day)),
        graceMin: Math.max(0, Math.round(Number(grace) || 0)),
        snoozeMin: Math.max(1, Math.round(Number(snoozeFor) || 5)),
        priority,
        alert,
        countedFrom: Date.now(),
      })
      commit({ ...data, routines: [...data.routines, routine] })
      onClose()
      notify("Routine added.")
      return
    }
    if (type === "goal") {
      const yesno = goalKind === "yesno"
      const n = Number(amount)
      if (!yesno && (!Number.isFinite(n) || n <= 0)) {
        notify("Choose a positive amount.")
        return
      }
      const extra: Extra = {
        id: `g-${Date.now().toString(36)}`,
        name: label,
        type,
        info: yesno ? `Yes or no · ${period}` : `${goalKind === "count" ? n : money(n)} · ${period}`,
        done: false,
        goalKind,
        target: yesno ? 1 : n,
        amount: 0,
      }
      commit({ ...data, extras: [extra, ...data.extras] })
      onClose()
      notify("Target added.")
      return
    }
    if (type === "once") {
      const extra: Extra = {
        id: `o-${Date.now().toString(36)}`,
        name: label,
        type,
        info: "Once",
        done: false,
        dueAt: Date.now() + 60 * 60_000,
      }
      commit({ ...data, extras: [extra, ...data.extras] })
      onClose()
      notify("Reminder added.")
      return
    }
    const dayCount = Number(days)
    const list = milestones.split("\n").map((line) => line.trim()).filter(Boolean)
    if (!list.length || !Number.isFinite(dayCount) || dayCount < 1) {
      notify("Add milestones and a duration.")
      return
    }
    const extra: Extra = {
      id: `p-${Date.now().toString(36)}`,
      name: label,
      type,
      info: `${list.length} milestones · ${Math.round(dayCount)} days`,
      done: false,
      list: list.map((item) => ({ name: item, done: false })),
    }
    commit({ ...data, extras: [extra, ...data.extras] })
    onClose()
    notify("Target added.")
  }

  const description = edit
    ? "Name and rhythm for the activity on the clock."
    : type === "repeat"
      ? "It shows up under Underway and can be marked done."
      : type === "goal"
        ? "Track an amount. You can mark it attained later."
        : type === "once"
          ? "One reminder. It leaves the clock when you finish it."
          : "One milestone per line."

  return (
    <SheetFrame titleId={titleId} title={edit ? "Edit activity" : "New target"} description={description}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <label className="block">
          <span className="mb-2 block text-sm font-medium">Name</span>
          <input className="field" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder={type === "goal" ? "Monthly savings" : type === "project" ? "Website redesign" : type === "once" ? "Call the client" : "Routine check"} />
        </label>
        {type === "repeat" && (
          <>
            <div className="mt-4 flex flex-wrap gap-2">
              {[15, 30, 45, 60, 120].map((minutes) => (
                <button key={minutes} type="button" className={cn("chip", interval === String(minutes) && "chip-on")} onClick={() => setInterval(String(minutes))}>
                  {minutes >= 60 ? `${minutes / 60}h` : `${minutes}m`}
                </button>
              ))}
            </div>
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-medium">Every (minutes)</span>
              <input className="field" inputMode="numeric" value={interval} onChange={(e) => setInterval(e.target.value)} />
            </label>
            <div className="mt-4 flex gap-2">
              <button type="button" className={cn("chip", mode === "fixed" && "chip-on")} onClick={() => setMode("fixed")}>
                Fixed times
              </button>
              <button type="button" className={cn("chip", mode === "rolling" && "chip-on")} onClick={() => setMode("rolling")}>
                From completion
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <label>
                <span className="mb-2 block text-sm font-medium">From</span>
                <input className="field" type="time" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
              </label>
              <label>
                <span className="mb-2 block text-sm font-medium">Until</span>
                <input className="field" type="time" value={endAt} onChange={(e) => setEndAt(e.target.value)} />
              </label>
            </div>
            <p className="mt-3 text-sm text-pretty text-muted-foreground">{windowCopy(startAt, endAt, Number(interval) || 30, firstAfter)}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={cn("chip", firstAfter && "chip-on")} onClick={() => setFirstAfter(true)}>
                After the first interval
              </button>
              <button type="button" className={cn("chip", !firstAfter && "chip-on")} onClick={() => setFirstAfter(false)}>
                At the start
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {["S", "M", "T", "W", "T", "F", "S"].map((label, day) => (
                <button key={label + day} type="button" className={cn("chip chip-icon", (weekdays.length === 0 || weekdays.includes(day)) && "chip-on")} onClick={() => setWeekdays((current) => (current.includes(day) ? current.filter((item) => item !== day) : [...current, day].sort()))}>
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="chip" onClick={() => setWeekdays([])}>Every day</button>
              <button type="button" className="chip" onClick={() => setWeekdays([1, 2, 3, 4, 5])}>Weekdays</button>
              <button type="button" className="chip" onClick={() => setWeekdays([0, 6])}>Weekends</button>
            </div>
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-medium">Skip these dates</span>
              <input className="field" value={excluded} placeholder="2026-12-25, 2026-12-26" onChange={(e) => setExcluded(e.target.value)} />
            </label>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <label>
                <span className="mb-2 block text-sm font-medium">Grace (min)</span>
                <input className="field" inputMode="numeric" value={grace} onChange={(e) => setGrace(e.target.value)} />
              </label>
              <label>
                <span className="mb-2 block text-sm font-medium">Snooze (min)</span>
                <input className="field" inputMode="numeric" value={snoozeFor} onChange={(e) => setSnoozeFor(e.target.value)} />
              </label>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {(["low", "normal", "high"] as const).map((level) => (
                <button key={level} type="button" className={cn("chip", priority === level && "chip-on")} onClick={() => setPriority(level)}>
                  {level}
                </button>
              ))}
              <button type="button" className={cn("chip", alert === "silent" && "chip-on")} onClick={() => setAlert((value) => (value === "silent" ? "standard" : "silent"))}>
                {alert === "silent" ? "Silent" : "Notify"}
              </button>
            </div>
          </>
        )}
        {type === "goal" && (
          <>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={cn("chip", goalKind === "money" && "chip-on")} onClick={() => setGoalKind("money")}>Money</button>
              <button type="button" className={cn("chip", goalKind === "count" && "chip-on")} onClick={() => setGoalKind("count")}>Count</button>
              <button type="button" className={cn("chip", goalKind === "yesno" && "chip-on")} onClick={() => setGoalKind("yesno")}>Yes or no</button>
            </div>
            {goalKind !== "yesno" && (
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-medium">{goalKind === "count" ? "How many" : "Target amount (KSh)"}</span>
              <input className="field" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </label>
            )}
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-medium">Frequency</span>
              <select className="field" value={period} onChange={(e) => setPeriod(e.target.value)}>
                <option>Monthly</option>
                <option>Weekly</option>
                <option>Yearly</option>
              </select>
            </label>
          </>
        )}
        {type === "project" && (
          <>
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-medium">Duration in days</span>
              <input className="field" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} />
            </label>
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-medium">Milestones</span>
              <textarea className="field" value={milestones} onChange={(e) => setMilestones(e.target.value)} placeholder="One milestone per line" />
            </label>
            <Button variant="secondary" className="mt-3 w-full" onClick={() => setMilestones(sampleMilestones)}>
              Use sample milestones
            </Button>
          </>
        )}
        <Button className="mt-4 w-full" type="submit">
          {edit ? "Save changes" : "Create target"}
        </Button>
        {onBack && (
          <Button variant="ghost" className="mt-1 w-full text-muted-foreground" onClick={onBack}>
            Back
          </Button>
        )}
      </form>
    </SheetFrame>
  )
}

function ExtraSheet({
  extra,
  data,
  titleId,
  commit,
  notify,
  onClose,
}: {
  extra: Extra
  data: PaceData
  titleId: string
  commit: (next: PaceData, save?: boolean) => void
  notify: (message: string) => void
  onClose: () => void
}) {
  function patch(next: Extra) {
    commit({ ...data, extras: data.extras.map((item) => (item.id === extra.id ? next : item)) })
  }
  return (
    <SheetFrame titleId={titleId} title={extra.name} description={extra.info}>
      {extra.list ? (
        <div>
          {extra.list.map((task, i) => (
            <button
              key={`${task.name}-${i}`}
              type="button"
              className="flex w-full items-center gap-3 border-t border-border py-3.5 text-left first:border-t-0"
              onClick={() => {
                const list = extra.list!.map((t, j) => (j === i ? { ...t, done: !t.done } : t))
                patch({ ...extra, list, done: list.every((t) => t.done) })
                if (list.every((t) => t.done)) notify("Project complete.")
              }}
            >
              <span className={cn("check", task.done && "on")}>{task.done && <Check className="size-3.5" strokeWidth={2.5} />}</span>
              <span className={cn("min-w-0 flex-1", task.done && "text-muted-foreground line-through")}>{task.name}</span>
              {task.day ? <span className="text-sm text-muted-foreground">Day {task.day}</span> : null}
            </button>
          ))}
        </div>
      ) : extra.goalKind === "yesno" ? (
        <div className="flex flex-col gap-2">
          <Button className="w-full" onClick={() => { patch({ ...extra, done: true, amount: 1 }); onClose(); notify("Attained.") }}>Attained</Button>
          <Button variant="secondary" className="w-full" onClick={() => { onClose(); notify("Still open.") }}>Not yet</Button>
          <Button variant="destructive" className="w-full" onClick={() => { patch({ ...extra, done: true, amount: 0 }); onClose(); notify("Missed.") }}>Missed</Button>
        </div>
      ) : (
        <Button
          className="w-full"
          onClick={() => {
            if (extra.type === "repeat") {
              const next = keepPromise(data, extra.id)
              commit(next)
              onClose()
              notify(`${extra.name} completed.`)
              return
            }
            patch({ ...extra, done: true })
            onClose()
            notify(extra.type === "goal" ? "Target reached." : "Kept.")
          }}
        >
          <Check className="size-4" strokeWidth={2} />
          {extra.done ? "Completed" : extra.type === "goal" ? "Attained" : "Mark done"}
        </Button>
      )}
      <Button
        variant="secondary"
        className="mt-2 w-full"
        onClick={() => {
          commit({
            ...data,
            extras: [{ ...extra, id: `c-${Date.now().toString(36)}`, name: `${extra.name} copy`, done: false }, ...data.extras],
          })
          notify("Copy added.")
          onClose()
        }}
      >
        Duplicate
      </Button>
    </SheetFrame>
  )
}
