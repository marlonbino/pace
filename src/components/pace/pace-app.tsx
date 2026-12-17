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
import {
  clockTime,
  consistency,
  countdownLabel,
  everyLabel,
  greetingFor,
  money,
  parts,
  sampleMilestones,
  sceneName,
  weekBars,
  type Extra,
  type PaceData,
  type TargetType,
  type Task,
} from "@/lib/pace"
import { cn } from "@/lib/utils"

type Tab = "today" | "targets" | "rhythm" | "you"

type Sheet =
  | { kind: "options" }
  | { kind: "routine"; name: string; every: number; which: "water" | "book" }
  | { kind: "project" }
  | { kind: "goal" }
  | { kind: "choose" }
  | { kind: "create"; type: TargetType; edit?: boolean }
  | { kind: "extra"; id: string }
  | { kind: "reminder" }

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

export function PaceApp() {
  const pace = usePace()
  const { data, now, dateLabel, markPrompted } = pace
  const [node, setNode] = useState<HTMLDivElement | null>(null)
  const [tab, setTab] = useState<Tab>("today")
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2400)
    return () => window.clearTimeout(id)
  }, [toast])

  useEffect(() => {
    if (data.seconds !== 0 || data.paused || data.prompted) return
    markPrompted()
    if (sheet) setToast(`${data.activityName} is due.`)
    else setSheet({ kind: "reminder" })
  }, [data.seconds, data.paused, data.prompted, data.activityName, sheet, markPrompted])

  const scene = sceneName(data.preview)
  const rate = consistency(data.doneCount, data.missed)

  function notify(message: string) {
    setToast(message)
  }

  function close() {
    setSheet(null)
  }

  function finishActive() {
    if (data.paused) {
      pace.commit({ ...data, paused: false })
      notify("Resumed.")
      return
    }
    const doneCount = data.doneCount + 1
    pace.commit({
      ...data,
      paused: false,
      doneCount,
      seconds: data.interval * 60,
      prompted: false,
    })
    close()
    notify(`Kept. ${doneCount} today.`)
  }

  function snooze(which?: "water" | "book") {
    if (which === "water") pace.commit({ ...data, water: 300 })
    else if (which === "book") pace.commit({ ...data, book: 300 })
    else pace.commit({ ...data, paused: false, seconds: 300, prompted: false })
    close()
    notify("Snoozed for 5 minutes.")
  }

  function skipActive() {
    const missed = data.missed + 1
    pace.commit({
      ...data,
      missed,
      paused: false,
      seconds: data.interval * 60,
      prompted: false,
    })
    close()
    notify("Skipped this one.")
  }

  function togglePause() {
    const paused = !data.paused
    pace.commit({ ...data, paused })
    close()
    notify(paused ? "Paused." : "Resumed.")
  }

  const page =
    tab === "today" ? (
      <Today
        data={data}
        now={now}
        dateLabel={dateLabel}
        onDone={finishActive}
        onMore={() => setSheet({ kind: "options" })}
        onRoutine={(which) =>
          setSheet({
            kind: "routine",
            which,
            name: which === "water" ? "Drink water" : "Read a book",
            every: which === "water" ? 60 : 120,
          })
        }
        onProject={() => setSheet({ kind: "project" })}
        onGoal={() => setSheet({ kind: "goal" })}
        onExtra={(id) => setSheet({ kind: "extra", id })}
        onRhythm={() => setTab("rhythm")}
      />
    ) : tab === "targets" ? (
      <Targets
        data={data}
        onNew={() => setSheet({ kind: "choose" })}
        onActive={() => setSheet({ kind: "options" })}
        onRoutine={(which) =>
          setSheet({
            kind: "routine",
            which,
            name: which === "water" ? "Drink water" : "Read a book",
            every: which === "water" ? 60 : 120,
          })
        }
        onProject={() => setSheet({ kind: "project" })}
        onGoal={() => setSheet({ kind: "goal" })}
        onExtra={(id) => setSheet({ kind: "extra", id })}
      />
    ) : tab === "rhythm" ? (
      <Rhythm data={data} rate={rate} />
    ) : (
      <You
        onLive={() => {
          pace.goLive()
          setTab("today")
          notify("Using Nairobi time.")
        }}
        onReminder={() => setSheet({ kind: "reminder" })}
      />
    )

  return (
    <div className="stage">
      <div className="device" ref={setNode}>
        <section className="sky">
          <Landscape minutes={data.preview} />
          <div className="sky-bar">
            <div className="chip min-w-0">
              <Mark />
              <span className="truncate">{scene}</span>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <button type="button" className="chip chip-icon" aria-label="Reminders" onClick={() => setSheet({ kind: "reminder" })}>
                <Bell className="size-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </section>

        <div className="paper">
          <div className="scroller">{page}</div>
          <nav className="nav" aria-label="Primary">
            <NavButton tab="today" current={tab} onSelect={setTab} icon={<House strokeWidth={1.75} className="size-5" />} label="Today" />
            <NavButton tab="targets" current={tab} onSelect={setTab} icon={<Target strokeWidth={1.75} className="size-5" />} label="Targets" />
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
            onEdit={() => setSheet({ kind: "create", type: "repeat", edit: true })}
            onChoose={(type) => setSheet({ kind: "create", type })}
            onBack={() => setSheet({ kind: "choose" })}
            notify={notify}
            commit={pace.commit}
          />
        )}

        {toast && (
          <div className="toast" role="status">
            {toast}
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
  onMore,
  onRoutine,
  onProject,
  onGoal,
  onExtra,
  onRhythm,
}: {
  data: PaceData
  now: number | null
  dateLabel: string
  onDone: () => void
  onMore: () => void
  onRoutine: (which: "water" | "book") => void
  onProject: () => void
  onGoal: () => void
  onExtra: (id: string) => void
  onRhythm: () => void
}) {
  const due =
    data.paused
      ? "Paused"
      : data.seconds === 0
        ? "Due now"
        : now == null
          ? everyLabel(data.interval)
          : `${everyLabel(data.interval)} · due ${clockTime(now + data.seconds / 60)}`
  const tasksDone = data.tasks.filter((t) => t.done).length
  const projectPct = data.tasks.length ? Math.round((tasksDone / data.tasks.length) * 100) : 0
  const goalPct = Math.min(100, Math.round((data.saving / data.savingTarget) * 100))

  return (
    <div className="px-6 pt-4 pb-6">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-xl font-medium tracking-tight">
          {greetingFor(data.preview)}, Marlon
        </h1>
        <button type="button" className="shrink-0 text-sm font-medium text-muted-foreground" onClick={onRhythm}>
          {data.doneCount} kept
        </button>
      </div>
      <p className="mt-0.5 text-sm text-muted-foreground">{dateLabel || "Today"}</p>

      <div className="mt-4">
        <h2 className="truncate text-base font-medium">{data.activityName}</h2>
        <Clock seconds={data.seconds} compact />
        <p className="mt-1 text-sm text-muted-foreground">{due}</p>
        <div className="mt-3 flex gap-2">
          <Button className="flex-1" onClick={onDone}>
            {data.paused ? <Play className="size-4 translate-x-px" strokeWidth={1.75} /> : <Check className="size-4" strokeWidth={2} />}
            {data.paused ? "Resume" : "Mark done"}
          </Button>
          <Button variant="secondary" aria-label="Snooze, pause, or edit" onClick={onMore}>
            <Ellipsis className="size-4" strokeWidth={1.75} />
            More
          </Button>
        </div>
      </div>

      <section className="mt-6">
        <h2 className="text-sm font-medium">Next</h2>
        <div className="mt-1">
          <ScheduleRow
            time={now == null ? "" : clockTime(now + data.water / 60)}
            title="Drink water"
            meta="Every hour"
            remain={countdownLabel(data.water)}
            onClick={() => onRoutine("water")}
          />
          <ScheduleRow
            time={now == null ? "" : clockTime(now + data.book / 60)}
            title="Read a book"
            meta="Every 2 hours"
            remain={countdownLabel(data.book)}
            onClick={() => onRoutine("book")}
          />
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-medium">Underway</h2>
        <div className="mt-1">
          <ProgressRow
            title={data.projectName}
            meta={`${tasksDone} of ${data.tasks.length} · ${data.projectDays} days`}
            value={projectPct}
            onClick={onProject}
          />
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
  onRoutine: (which: "water" | "book") => void
  onProject: () => void
  onGoal: () => void
  onExtra: (id: string) => void
}) {
  const done = data.tasks.filter((t) => t.done).length
  return (
    <div className="px-6 pt-7 pb-10">
      <h1 className="text-2xl font-medium tracking-tight">Targets</h1>
      <p className="mt-1 text-sm text-muted-foreground">Routines, goals, and projects in one list.</p>
      <Button className="mt-5 w-full" onClick={onNew}>
        <Plus className="size-4" strokeWidth={1.75} />
        New target
      </Button>
      <div className="mt-4">
        <TargetRow icon={<ClockIcon className="size-4" strokeWidth={1.75} />} title={data.activityName} meta={everyLabel(data.interval)} onClick={onActive} />
        <TargetRow icon={<Droplets className="size-4" strokeWidth={1.75} />} title="Drink water" meta="Every hour" onClick={() => onRoutine("water")} />
        <TargetRow icon={<BookOpen className="size-4" strokeWidth={1.75} />} title="Read a book" meta="Every 2 hours" onClick={() => onRoutine("book")} />
        <TargetRow icon={<Folder className="size-4" strokeWidth={1.75} />} title={data.projectName} meta={`${done} of ${data.tasks.length} milestones`} onClick={onProject} />
        <TargetRow icon={<Target className="size-4" strokeWidth={1.75} />} title={data.savingName} meta={money(data.saving)} onClick={onGoal} />
        {data.extras.map((extra) => (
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
  const rows = weekBars(rate)
  return (
    <div className="px-6 pt-7 pb-10">
      <h1 className="text-2xl font-medium tracking-tight">Rhythm</h1>
      <p className="mt-1 text-sm text-muted-foreground">Kept against missed, for today.</p>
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
      <p className="mt-4 text-sm text-muted-foreground">Monday through Saturday are a sample. Today follows what you keep.</p>
    </div>
  )
}

function You({ onLive, onReminder }: { onLive: () => void; onReminder: () => void }) {
  return (
    <div className="px-6 pt-7 pb-10">
      <h1 className="text-2xl font-medium tracking-tight">Marlon</h1>
      <p className="mt-1 text-sm text-muted-foreground">Nairobi, Kenya</p>
      <h2 className="mt-10 text-base font-medium">Time</h2>
      <p className="mt-2 text-sm text-pretty text-muted-foreground">
        The landscape follows a full day. Now uses Nairobi time. Sunrise and sunset here are a study, not a forecast.
      </p>
      <Button className="mt-4 w-full" onClick={onLive}>
        Use Nairobi time
      </Button>
      <Button variant="secondary" className="mt-2 w-full" onClick={onReminder}>
        Preview a reminder
      </Button>
      <p className="mt-10 text-sm text-muted-foreground">Pace keeps this session on your phone. Reminders are simulated.</p>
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
}: {
  container: HTMLElement
  sheet: Sheet | null
  data: PaceData
  onClose: () => void
  onDone: () => void
  onSnooze: (which?: "water" | "book") => void
  onSkip: () => void
  onPause: () => void
  onEdit: () => void
  onChoose: (type: TargetType) => void
  onBack: () => void
  notify: (message: string) => void
  commit: (next: PaceData, save?: boolean) => void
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
  onSnooze: (which?: "water" | "book") => void
  onSkip: () => void
  onPause: () => void
  onEdit: () => void
  onChoose: (type: TargetType) => void
  onBack: () => void
  notify: (message: string) => void
  commit: (next: PaceData, save?: boolean) => void
}) {
  const { sheet, data } = props
  if (sheet.kind === "options") {
    return (
      <SheetFrame titleId={props.titleId} title={data.activityName} description={everyLabel(data.interval)}>
        <div className="flex flex-col gap-2">
          <Button variant="secondary" className="w-full" onClick={() => props.onSnooze()}>
            Snooze 5 min
          </Button>
          <Button variant="secondary" className="w-full" onClick={props.onPause}>
            {data.paused ? "Resume" : "Pause"}
          </Button>
          <Button variant="secondary" className="w-full" onClick={props.onEdit}>
            Edit activity
          </Button>
          <Button variant="destructive" className="w-full" onClick={props.onSkip}>
            Skip this reminder
          </Button>
        </div>
      </SheetFrame>
    )
  }
  if (sheet.kind === "routine") {
    const remain = sheet.which === "water" ? data.water : data.book
    return (
      <SheetFrame titleId={props.titleId} title={sheet.name} description={everyLabel(sheet.every)}>
        <p className="display text-5xl">{countdownLabel(remain)}</p>
        <div className="mt-6 flex flex-col gap-2">
          <Button
            className="w-full"
            onClick={() => {
              const doneCount = data.doneCount + 1
              props.commit({
                ...data,
                doneCount,
                water: sheet.which === "water" ? sheet.every * 60 : data.water,
                book: sheet.which === "book" ? sheet.every * 60 : data.book,
              })
              props.onClose()
              props.notify(`Kept. ${doneCount} today.`)
            }}
          >
            <Check className="size-4" strokeWidth={2} />
            Mark done
          </Button>
          <Button variant="secondary" className="w-full" onClick={() => props.onSnooze(sheet.which)}>
            Snooze 5 min
          </Button>
        </div>
      </SheetFrame>
    )
  }
  if (sheet.kind === "project") {
    const done = data.tasks.filter((t) => t.done).length
    const left = data.tasks.length - done
    return (
      <SheetFrame titleId={props.titleId} title={data.projectName} description={`${done} of ${data.tasks.length} milestones`}>
        <p className="text-sm text-pretty text-muted-foreground">
          {left === 0
            ? "Every milestone is done."
            : `About ${Math.max(1, Math.ceil(left / Math.max(1, data.projectDays)))} a day keeps the ${data.projectDays}-day plan honest.`}
        </p>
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
              <span className={cn(task.done && "text-muted-foreground line-through")}>{task.name}</span>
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
        <Choice title="Project" meta="Milestones and a deadline." onClick={() => props.onChoose("project")} />
      </SheetFrame>
    )
  }
  if (sheet.kind === "create") {
    return (
      <CreateForm
        key={`${sheet.type}-${sheet.edit ? "edit" : "new"}`}
        type={sheet.type}
        edit={!!sheet.edit}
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
    <SheetFrame titleId={props.titleId} title={data.activityName} description="This one is due.">
      <Clock seconds={data.seconds} />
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
  const [amount, setAmount] = useState(String(data.saving))
  const pct = Math.min(100, (data.saving / data.savingTarget) * 100)
  return (
    <SheetFrame titleId={titleId} title={data.savingName} description="What you have set aside this month.">
      <p className="display text-4xl">{money(data.saving)}</p>
      <p className="mt-2 text-sm text-muted-foreground">of {money(data.savingTarget)}</p>
      <Meter value={pct} />
      <label className="mt-6 block">
        <span className="mb-2 block text-sm font-medium">Saved so far</span>
        <input className="field" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </label>
      <div className="mt-4 flex flex-col gap-2">
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => {
            const n = Number(amount)
            if (!Number.isFinite(n) || n < 0) {
              notify("Enter a valid amount.")
              return
            }
            commit({ ...data, saving: n })
            notify("Progress saved.")
          }}
        >
          Save progress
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
  data,
  titleId,
  onBack,
  notify,
  commit,
  onClose,
}: {
  type: TargetType
  edit: boolean
  data: PaceData
  titleId: string
  onBack?: () => void
  notify: (message: string) => void
  commit: (next: PaceData, save?: boolean) => void
  onClose: () => void
}) {
  const [name, setName] = useState(edit ? data.activityName : "")
  const [interval, setInterval] = useState(String(data.interval))
  const [amount, setAmount] = useState("30000")
  const [period, setPeriod] = useState("Monthly")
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
      if (edit) {
        commit({ ...data, activityName: label, interval: n, seconds: n * 60, prompted: false, paused: false })
        onClose()
        notify("Changes saved.")
        return
      }
      const extra: Extra = {
        id: `r-${Date.now().toString(36)}`,
        name: label,
        type,
        info: everyLabel(n),
        done: false,
      }
      commit({ ...data, extras: [extra, ...data.extras] })
      onClose()
      notify("Target added.")
      return
    }
    if (type === "goal") {
      const n = Number(amount)
      if (!Number.isFinite(n) || n <= 0) {
        notify("Choose a positive amount.")
        return
      }
      const extra: Extra = {
        id: `g-${Date.now().toString(36)}`,
        name: label,
        type,
        info: `${money(n)} · ${period}`,
        done: false,
      }
      commit({ ...data, extras: [extra, ...data.extras] })
      onClose()
      notify("Target added.")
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
          <input className="field" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder={type === "goal" ? "Monthly savings" : type === "project" ? "Website redesign" : "Routine check"} />
        </label>
        {type === "repeat" && (
          <label className="mt-4 block">
            <span className="mb-2 block text-sm font-medium">Repeat every (minutes)</span>
            <input className="field" inputMode="numeric" value={interval} onChange={(e) => setInterval(e.target.value)} />
          </label>
        )}
        {type === "goal" && (
          <>
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-medium">Target amount (KSh)</span>
              <input className="field" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </label>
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
              <span className={cn(task.done && "text-muted-foreground line-through")}>{task.name}</span>
            </button>
          ))}
        </div>
      ) : (
        <Button
          className="w-full"
          onClick={() => {
            patch({ ...extra, done: true })
            onClose()
            notify(extra.type === "goal" ? "Target reached." : "Kept.")
          }}
        >
          <Check className="size-4" strokeWidth={2} />
          {extra.done ? "Completed" : extra.type === "goal" ? "Attained" : "Mark done"}
        </Button>
      )}
    </SheetFrame>
  )
}
