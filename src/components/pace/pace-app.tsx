import {Pages} from "./pages"
import {LogRows} from "./workspace"
import {pacePlan} from "@/lib/schedule"
import {Insights,Profile,Review,answer} from "./workspace"
import {Slide,type QuickAction,Roll,ink,DrawTick,Decode,Face,Fan,Board,Depth,Stack} from "./interactions"
import {Moon,Sun} from "lucide-react"
import { Month } from "./month"
import * as Dialog from "@radix-ui/react-dialog"
import {
  Bell, CalendarDays, Flame, Pencil, Repeat2, Trash2,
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
import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { Bar, BarChart, Cell, ResponsiveContainer, XAxis } from "recharts"
import { Button } from "@/components/ui/button"

import { usePace } from "@/components/pace/use-pace"
import { AccountPanel,activeAccount,useCloud } from "./cloud"

import {
  applyRecovery,dateInput,
  armPace,
  clockTime,
  consistency,
  countdownLabel,
  everyLabel,
  greetingFor,
  keepPromise,
  money,
  parts,
  parsePace,
  promiseList,
  quietNow,
  removeRoutine,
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
import { firstSlot, makeRoutine, setRoutinePause, type Routine } from "@/lib/routines"
import { cn } from "@/lib/utils"

type Tab = "today" | "targets" | "rhythm" | "you"

type Sheet =
  | { kind: "routine"; id: string }
  | { kind: "project" }
  | { kind: "goal" }
  | { kind: "choose" }
  | { kind: "create"; type: TargetType; edit?: boolean; id?: string }
  | { kind: "extra"; id: string }
  | {kind:"reminder";key:string}

  | { kind: "agenda" }
  | { kind: "briefing" }

function Mark(){
 return <span className="pacebrand"><svg width="34" height="34" viewBox="18 18 60 60" aria-hidden="true"><path fill="#2479ee" d="M37 31L42 26L53 37L64 26L69 31L58 42L69 53L64 58Z"/><path transform="rotate(180 48 48)" fill="#57b5ff" d="M37 31L42 26L53 37L64 26L69 31L58 42L69 53L64 58Z"/></svg>pace<span>.</span></span>
}
function ratio(n:number,target:number){return target>0?n<target?Math.min(99.9,Math.round(n*1000/target)/10):Math.round(n*1000/target)/10:0}
function dueText(at:number){
 const date=new Date(at)
 return date.toLocaleString(undefined,{...(date.toDateString()===new Date().toDateString()?{}:{day:"numeric",month:"short"}),hour:"numeric",minute:"2-digit"})
}
function goalTime(e:Extra){
 if(!e.endDate||!e.startDate)return "Set dates in Edit target"
 const today=dateInput()
 if(today<e.startDate)return "Starts "+e.startDate
 if((e.amount??0)>=(e.target??Infinity))return "Goal reached"
 const left=Math.round((Date.parse(e.endDate)-Date.parse(today))/86400000)
 return left<0?"Not met":left===0?"Ends today":left+" day"+(left===1?"":"s")+" left"
}
function planFor(e:Extra){
 if(!e.startDate||!e.endDate||(!e.list&&e.goalKind!=="money"))return null
 const cash=e.goalKind==="money"
 const total=e.list?.length??e.target??0
 const done=e.list?.filter(t=>t.done).length??e.amount??0
 const plan=pacePlan(total,done,e.planStart||e.startDate,e.endDate,dateInput(),e.planBase||0,cash)
 if(!plan)return null
 const units=(n:number)=>cash?money(n):n+" milestone"+(n===1?"":"s")
 const title=!plan.remaining?"Complete":plan.left>plan.span?"Starts "+e.startDate:plan.left<=0?"Past due · "+units(plan.remaining)+" left":!plan.due?"On track today":(cash?"Save ":"Finish ")+units(plan.due)+" today"
 return {...plan,title,done,units}
}
function PlanDetail({e,save}:{e:Extra;save:(e:Extra)=>void}){
 const p=planFor(e)
 if(!p||!p.remaining)return null
 const next=e.list?.find(t=>!t.done)
 const changed=p.recovery.length>1&&p.recovery[0]!==p.due
 return <section className="pathway"><strong>{p.title}</strong>
 <p>{p.left>0&&p.left<=p.span?p.left+" days including today · ":""}Due {e.endDate}</p>
 {p.due>0&&next&&<p>Next · {next.name}</p>}
 {changed&&<details><summary>Spread the rest evenly</summary>
 <p>{p.behind?p.units(p.behind)+" behind at the start of today. ":""}Keep your deadline and completed work. Start the new plan today.</p>
 <div className="previewDays">{p.recovery.map((n,i)=>{const d=new Date();d.setDate(d.getDate()+i);return <div key={i} className="pair"><span>{i?d.toLocaleDateString(undefined,{month:"short",day:"numeric"}):"Today"}</span><strong>{p.units(n)}</strong></div>})}</div>
 <button className="chip" onClick={()=>save({...e,planStart:dateInput(),planBase:p.done})}>Apply new plan</button></details>}
 {e.planStart&&<button className="linkish py-2" onClick={()=>save({...e,planStart:undefined,planBase:0})}>Return to original plan</button>}
 </section>
}
function goalMeta(e:Extra){
 if(e.type==="once")return e.done?"Completed":dueText(e.dueAt!)
 if(e.list)return e.list.filter(t=>t.done).length+" of "+e.list.length+" milestones"
 if(e.goalKind==="count"||e.goalKind==="money"){
  const fmt=(n:number)=>e.goalKind==="money"?money(n):n.toLocaleString()
  return fmt(Math.max(0,(e.target||0)-(e.amount||0)))+" left · "+fmt(e.amount||0)+" of "+fmt(e.target||0)+(e.endDate?" · "+goalTime(e):"")
 }
 return e.info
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
      {seconds>=3600&&<><span><Roll value={p.h}/></span><span data-colon>:</span></>}

      <span><Roll value={p.m}/></span>
      <span data-colon>:</span>
      <span data-sec><Roll value={p.s}/></span>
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
    timeZone: undefined,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date())
  const today = data.events.filter(
    (event) =>
      new Intl.DateTimeFormat("en-GB", {
        timeZone: undefined,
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
    <button type="button" className="tile beats" onClick={onOpen}>
      <span className="line"><strong>Today’s rhythm</strong><span className="linkish">View insights</span></span>
      <span className="segment" aria-hidden>{pieces.map(part=><i key={part.k} data-k={part.k} style={{width:part.n/sum*100+"%"}}/>)}</span>
      <span className="line mt-3 text-xs"><span><Roll value={kept}/> kept · <Roll value={skipped}/> skipped · <Roll value={missed}/> missed</span><b>{exact==null?"":<><Roll value={Number(exact.toFixed(1))}/>% complete</>}</b></span>
    </button>
  )

}

function Welcome({finish,cloud}:{finish:(name:string)=>void;cloud:ReturnType<typeof useCloud>}){
 const [name,set]=useState("")
 const [login,toggle]=useState(false)
 return <div className="scroller welcome">
 <Mark/>
 {login?<section className="pane"><button className="linkish mb-4" onClick={()=>toggle(false)}>← Back</button><AccountPanel cloud={cloud}/></section>:
 <form onSubmit={e=>{e.preventDefault();if(name.trim())finish(name)}}>
 <h1>What should we call you<span>?</span></h1>
 <label>Your name<input className="field" maxLength={40} autoComplete="given-name" enterKeyHint="done" placeholder="First name or nickname" value={name} onChange={e=>set(e.target.value)}/></label>
 <p>You can change this in Profile. No account required.</p>
 <button className="continue" disabled={!name.trim()}>Continue</button>
 <button type="button" onClick={()=>finish("")}>Skip for now</button>
 <button type="button" className="linkish" onClick={()=>toggle(true)}>Sign in to an existing account</button>
 </form>}
 </div>
}
export function PaceApp() {
  const [account]=useState(activeAccount)
  const [alerts,setAlerts]=useState(()=>{try{return localStorage.getItem("pace.alerts")!=="off"}catch{return true}})
  function toggleAlerts(on:boolean){
   try{localStorage.setItem("pace.alerts",on?"on":"off")}catch{notify("Can’t save this preference on your device.")}
   setAlerts(on)
   if(!on&&sheet?.kind==="reminder")setSheet(null)
  }
  const pace = usePace(account?.id??null,true)
  const cloud=useCloud(account,pace.data,pace.commit,pace.now!==null)
  const { data, now, dateLabel } = pace
  const [node, setNode] = useState<HTMLDivElement | null>(null)
  const [tab, setTab] = useState<Tab>("today")
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [undo, setUndo] = useState<PaceData | null>(null)
  const [systemDark, setSystemDark] = useState(()=>typeof window!=="undefined"&&window.matchMedia("(prefers-color-scheme: dark)").matches)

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
  }, [toast,undo])

  const hero = promiseList(data)[0] ?? { id: "", name: "Nothing due", every: 30, seconds: 0, dueAt: 0 }
  const keyFor=(id:string,at:number)=>id+":"+at+":"+(data.routines.find(r=>r.id===id)?.snoozedUntil||0)
  const dueKey=keyFor(hero.id,hero.dueAt)
  const notified=useRef(new Set<string>())
  useEffect(()=>{
    if(!alerts||now===null)return
    const due=promiseList(data).filter(item=>{
      const r=data.routines.find(r=>r.id===item.id)
      return !item.seconds&&!r?.paused&&!(r&&r.pausedUntil>Date.now())&&(!quietNow(data,now)||(!data.muteHigh&&r?.priority==="high"))
    })
    const pending=due.filter(item=>!notified.current.has(keyFor(item.id,item.dueAt)))
    notified.current=new Set(due.map(item=>keyFor(item.id,item.dueAt)))
    if(!pending.length)return
    const names=pending.map(item=>item.name).join(", ")
    const audible=pending.filter(item=>data.routines.find(r=>r.id===item.id)?.alert!=="silent")
    if(audible.length&&!import.meta.env.VITE_PACE_ANDROID&&document.hidden&&typeof Notification!=="undefined"&&Notification.permission==="granted"){
      try{new Notification(audible.length===1?audible[0].name:audible.length+" reminders due",{body:audible.length===1?"Open Pace to check in.":audible.map(x=>x.name).join(", "),tag:"pace-"+keyFor(audible[0].id,audible[0].dueAt)})}catch{}
    }
    if(sheet&&sheet.kind!=="reminder")setToast(names+" · due now")
    else if(due.length>1||pending[0].id!==hero.id)setSheet({kind:"briefing"})
    else setSheet({kind:"reminder",key:dueKey})
  },[alerts,data,now,sheet,dueKey,hero.id])
 useEffect(()=>{if(sheet?.kind==="reminder"&&sheet.key!==dueKey)setSheet(null)},[dueKey,sheet])
 useEffect(()=>{const review=()=>{setSheet({kind:"briefing"})};window.addEventListener("pace-open",review);return()=>window.removeEventListener("pace-open",review)},[])

  function notify(message: string) {
    setToast(message)
  }

  useEffect(()=>{
    if(!import.meta.env.VITE_PACE_ANDROID && import.meta.env.PROD && 'serviceWorker' in navigator)
      navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).then(reg=>{
        reg.active?.postMessage(performance.getEntriesByType("resource").map(e=>e.name))
      }).catch(()=>{})
  },[])

  function close() {

    setSheet(null)
  }

  const planKey = JSON.stringify([alerts,data.routines,data.extras,data.quietStart,data.quietEnd,data.soundSeconds,data.muteHigh,data.timeZone,data.onboarded])
  useEffect(()=>{
    if (!import.meta.env.VITE_PACE_ANDROID || !data.onboarded || now===null) return
    const refresh = ()=>window.dispatchEvent(new CustomEvent("pace-plan",{detail:{...data,alerts}}))
    refresh()
    window.addEventListener("focus",refresh)
    return ()=>window.removeEventListener("focus",refresh)
  },[planKey,now===null])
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
    if(!current)return
    const routine = data.routines.find((item) => item.id === current.id)
    if (routine&&(routine.paused||routine.pausedUntil>Date.now())) {
      const now=Date.now()
      const resumed=setRoutinePause(routine,now,now,Intl.DateTimeFormat().resolvedOptions().timeZone)
      pace.commit({...data,routines:data.routines.map(r=>r.id===current.id?resumed:r)})
      notify("Resumed.")
      return
    }
    setUndo(data)
    const next = keepPromise(data, current.id)
    const following = promiseList(next)[0]
    pace.commit(next)
    close()
    notify(following?`${current.name} completed. Next is ${following.name}.`:"Completed.")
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

  const look =
    data.theme === "dark" ||
    (data.theme === "system" && systemDark) ||
    (data.theme === "time" && now != null && (now >= 19 * 60 || now < 6 * 60))
      ? "dark"
      : "light"

  const page =
    tab === "today" ? (
<Today change={(next,message)=>{setUndo(data);pace.commit(next);notify(message)}}
review={<Review data={data} commit={pace.commit}/>}
        data={data} toggleTheme={e=>ink(e,()=>pace.commit({...data,theme:look==="light"?"dark":"light"}))} dark={look==="dark"}
        now={now}
        dateLabel={dateLabel}
        onDone={finishActive}
        onMore={()=>{const item=promiseList(data)[0];if(item)setSheet({kind:data.routines.some(r=>r.id===item.id)?"routine":"extra",id:item.id})}}
        onTargets={()=>setTab("targets")} onProfile={()=>setTab("you")} onNew={()=>setSheet({kind:"choose"})}
        onSnooze={() => snooze()}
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
        data={data} commit={pace.commit}
        edit={(id,type)=>setSheet({kind:"create",edit:true,type,id})}
        create={type=>setSheet({kind:"create",type})}
        onNew={() => setSheet({ kind: "choose" })}

        onRoutine={(id) => setSheet({ kind: "routine", id })}
        onProject={() => setSheet({ kind: "project" })}
        onGoal={() => setSheet({ kind: "goal" })}
        onExtra={(id) => setSheet({ kind: "extra", id })}
      />
    ) : tab === "rhythm" ? (
 <Insights create={()=>setSheet({kind:"choose"})} data={data} commit={pace.commit}/> ) : ( <Profile alerts={alerts} toggleAlerts={toggleAlerts} data={data} commit={pace.commit} cloud={cloud} updates={<Updates data={data}/>} enable={enableAlerts}/>

    )

  return (
    <div className="stage">
      <div className="device" data-theme={look} ref={setNode}>

        <div className="paper">
          {now===null?<div className="welcome"><Mark/></div>:pace.welcome?<Welcome finish={pace.finishWelcome} cloud={cloud}/>:<><div key={tab} className="scroller">{page}</div>

          <nav className="nav" aria-label="Primary">
            <NavButton tab="today" current={tab} onSelect={setTab} icon={<House strokeWidth={1.75} className="size-5" />} label="Today" />
            <NavButton tab="targets" current={tab} onSelect={setTab} icon={<Target strokeWidth={1.75} className="size-5" />} label="Targets" />
            <button type="button" className="nav-plus" aria-label="New target" onClick={() => setSheet({ kind: "choose" })}>
              <Plus className="size-5" strokeWidth={1.75} />
            </button>
            <NavButton tab="rhythm" current={tab} onSelect={setTab} icon={<ChartColumn strokeWidth={1.75} className="size-5" />} label="Insights" />
            <NavButton tab="you" current={tab} onSelect={setTab} icon={data.photo?<img className="navPhoto" src={data.photo} alt=""/>:data.avatar!==undefined?<span className="navPhoto"><Face n={data.avatar}/></span>:<UserRound strokeWidth={1.75} className="size-5" />} label="Profile" />
          </nav></>}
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

            onEdit={() => {
              const id=sheet?.kind==="routine"||sheet?.kind==="extra"?sheet.id:promiseList(data)[0]?.id
              setSheet({kind:"create",type:data.extras.find(e=>e.id===id)?.type??"repeat",edit:true,id})
            }}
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
              <span className="flex items-center gap-2">{(undo||/kept|completed|attained/i.test(toast))&&<DrawTick key={toast}/>} {toast}</span>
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
review,change,data,toggleTheme,dark,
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
  onBriefing,onTargets,onProfile,onNew,
}: {
  data: PaceData
review:ReactNode
  change:(next:PaceData,message:string)=>void
  dark:boolean
  toggleTheme:(e:React.MouseEvent<HTMLButtonElement>)=>void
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
  onBriefing:()=>void
  onTargets:()=>void
  onProfile:()=>void
  onNew:()=>void
}) {
  const list = promiseList(data)
  const hero = list[0] ?? { id: "", name: "Nothing waiting", every: 30, seconds: 0, dueAt: 0 }
  const rest = list.slice(1)
  const [cash,selectCash]=useState<{id:string;sign:number}|null>(null)
  const [input,enter]=useState("")
  const cashGoal=cash&&data.extras.find(e=>e.id===cash.id)
  const balance=cashGoal?.amount??data.saving
  const n=Number(input.replace(/,/g,""))
  const total=balance+(cash?.sign||0)*n
  const valid=validStep(input)&&Number.isSafeInteger(total)&&total>=0
  const locked=(e:Extra)=>!!(e.startDate&&e.endDate&&(dateInput()<e.startDate||dateInput()>e.endDate))
  function update(e:Extra,message:string){
   change({...data,extras:data.extras.map(t=>t.id===e.id?e:t)},message)
  }
  function transact(){
   if(!cash||!valid||(!cashGoal&&cash.id!=="legacySavings")||(cashGoal&&locked(cashGoal)))return
   const entry={id:crypto.randomUUID(),at:Date.now(),delta:cash.sign*n,total}
   const msg=money(total)+" saved"
   if(cashGoal)update({...cashGoal,amount:total,done:total>=cashGoal.target!,transactions:[entry,...(cashGoal.transactions||[])].slice(0,200)},msg)
   else change({...data,saving:total,savingsLog:[entry,...data.savingsLog].slice(0,200)},msg)
   selectCash(null)
  }
  function moneyActions(id:string,amount:number){
   return [1,-1].map(sign=>({label:sign>0?"+ Add":"− Take out",disabled:sign<0&&!amount,run:()=>{enter("");selectCash({id,sign})}}))
  }
  function quick(e:Extra):QuickAction[]{
   if(locked(e))return []
   const amount=e.amount||0,target=e.target||1
   if(e.goalKind==="money")return moneyActions(e.id,amount)
   if(e.goalKind==="count"){
    const step=Number.isSafeInteger(e.step)&&e.step!>0?e.step!:1
    return [1,-1].map(sign=>{
     const delta=sign>0?Math.min(step,Math.max(0,target-amount)):-Math.min(step,amount)
     return {label:(sign>0?"+ ":"− ")+(Math.abs(delta)||step).toLocaleString(),disabled:!delta,run:()=>update({...e,amount:amount+delta,done:amount+delta>=target},(target-amount-delta).toLocaleString()+" left · "+e.name)}
    })
   }
   if(e.goalKind==="yesno")return [true,false].map(yes=>({label:yes?"Attained":"Missed",run:()=>update({...e,done:true,amount:yes?1:0},yes?"Attained.":"Marked missed.")}))
   if(e.list)return [true,false].map(done=>{
    const index=done?e.list!.findIndex(t=>!t.done):e.list!.map(t=>t.done).lastIndexOf(true)
    return {label:done?"Next done":"Reopen",disabled:index<0,run:()=>{
     const list=e.list!.map((t,i)=>i===index?{...t,done}:t)
     update({...e,list,done:list.every(t=>t.done)},(done?"Done · ":"Reopened · ")+list[index].name)
    }}
   })
   return []
  }
  function reminderActions(id:string):QuickAction[]{
   if(!id||data.routines.some(r=>r.id===id&&(r.paused||r.pausedUntil>Date.now())))return []
   return [{label:"Done",run:()=>change(keepPromise(data,id),"Completed.")},{label:"Skip",run:()=>change(skipPromise(data,id),"Skipped this one.")}]
  }
  const heroRoutine = data.routines.find((routine) => routine.id === hero.id)
  const due=heroRoutine?.paused?"Until you resume":heroRoutine&&heroRoutine.pausedUntil>Date.now()?"Resumes "+dueText(heroRoutine.pausedUntil):hero.seconds===0?"Due now":(heroRoutine?everyLabel(hero.every):"One time")+" · Due "+dueText(Date.now()+hero.seconds*1000)

  const tasksDone = data.tasks.filter((t) => t.done).length
  const projectPct = data.tasks.length ? Math.round((tasksDone / data.tasks.length) * 100) : 0
  const goalPct=ratio(data.saving,data.savingTarget)
  const resume = !!heroRoutine?.paused||!!(heroRoutine&&heroRoutine.pausedUntil>Date.now())
  const days=weekBars(data.events,Date.now(),data.timeZone,365).reverse()
  const streak=days.slice(days[0]?.v?0:1).findIndex(d=>!d.v)
  const targets=data.extras.filter(e=>e.type!=="once"&&!e.done)
  const actions=targets.map(e=>({e,p:planFor(e)})).filter(({p})=>p&&p.due>0&&p.left>0).sort((a,b)=>a.p!.left-b.p!.left)
  return (
    <div className="home">
      <header className="line mast"><Mark/><div className="flex gap-2">
        <button aria-label={dark?"Switch to light":"Switch to dark"} onClick={toggleTheme}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button>
        <button aria-label="Briefing" onClick={onBriefing}><Bell size={19}/>{data.events.some(e=>e.kind==="pending")&&<i className="unread"/>}</button>
        <button aria-label="Open profile" onClick={onProfile}>{data.photo?<img className="profilePic" src={data.photo} alt=""/>:data.avatar!==undefined?<Face n={data.avatar}/>:data.displayName==="there"?<UserRound size={19}/>:data.displayName[0]?.toUpperCase()}</button>
      </div></header>
      <div className="line dateline"><button aria-label="Calendar" onClick={onAgenda}><CalendarDays size={15}/>{dateLabel||"Today"}</button>
      {streak>0&&<button className="streak" onClick={onRhythm}><Flame size={15}/>{streak}-day streak</button>}</div>
      <h1><Decode text={(now===null?"Hello":greetingFor(now).replace("Good ","").replace(/^./,s=>s.toUpperCase()))+(data.displayName!=="there"?", "+data.displayName:"")}/><span>.</span></h1>
      <Slide hero key={hero.id+hero.dueAt} name={hero.name} actions={reminderActions(hero.id)}><section className="moment">
        {hero.id&&heroRoutine&&!resume&&<div className="paceTrack" aria-hidden="true">{Array.from({length:32},(_,i)=><i key={i} data-lit={i<32*(1-hero.seconds/(hero.every*60))}/>)}</div>}
        <div className="line"><span className="eyebrow"><i/>{!hero.id?"Your pace":resume?"Paused":hero.seconds===0?"Due now":"Next reminder"}</span>
        {hero.id&&<button className="editpill" onClick={onMore}><Pencil size={14}/> Manage</button>}</div>
        {hero.id?<><button className="heroTitle" onClick={onMore}>{hero.name}</button>
        {!heroRoutine?.paused&&<Clock seconds={hero.seconds} compact/>}
        <p className="subdue"><Repeat2 size={16}/>{due}</p>
        <div className="heroActions">
          <button onClick={onDone}>{resume?<Play size={16}/>:<Check size={17}/>}{resume?"Resume":"Mark done"}</button>
          {!resume&&<button onClick={onSnooze}><ClockIcon size={16}/>Snooze</button>}
          {!resume&&<button onClick={()=>reminderActions(hero.id)[1]?.run()}>Skip</button>}
        </div></>:<><h2 className="heroTitle">No reminders yet</h2><p className="text-sm">What would you like to remember?</p>
          <div className="heroActions"><button onClick={onNew}><Plus size={18}/>Create target</button></div></>}
      </section></Slide>
{review}
      {!!actions.length&&<section className="pane workNow"><h2>Left for today</h2>
      <Pages items={actions} label="today tasks">{page=>page.map(({e,p})=><button className="entry" key={e.id} onClick={()=>onExtra(e.id)}><div className="pair"><strong>{e.name}</strong><ChevronRight size={18}/></div><p>{p!.title}</p></button>)}</Pages></section>}
      <RhythmStrip data={data} onOpen={onRhythm}/>

{rest.length>0 && <section className="mt-6">
<div className="line sectionTitle"><h2>Coming up</h2><button className="linkish" onClick={onTargets}>All targets</button></div><div className="tile grouped">

          <Pages items={rest} label="upcoming reminders">{page=>page.map((item) => (
            <Slide key={item.id+item.dueAt} name={item.name} actions={reminderActions(item.id)}><ScheduleRow
              time={data.routines.some(r=>r.id===item.id&&r.paused)?"Paused":dueText(Date.now()+item.seconds*1000)}
              title={item.name}
              meta={data.routines.find(r=>r.id===item.id)?.paused?"Paused":data.routines.some(r=>r.id===item.id&&r.pausedUntil>Date.now())?"Resumes":heroRoutine?.id===item.id||data.routines.some(r=>r.id===item.id)?everyLabel(item.every):"One time"}
              remain={countdownLabel(item.seconds)}
              onClick={() => (data.routines.some((routine) => routine.id === item.id) ? onRoutine(item.id) : onExtra(item.id))}
            /></Slide>
          ))}</Pages>
        </div>
      </section>}

{(data.tasks.length>0||data.savingName||targets.length>0)&&<section>
<div className="line sectionTitle"><h2>In progress</h2><button className="linkish" onClick={onTargets}>All targets</button></div><div className="tile grouped">

<Pages label="ongoing targets" items={[
 ...(data.tasks.length?[<ProgressRow key="legacyProject" title={data.projectName} meta={projectMeta(data)} value={projectPct} onClick={onProject}/>]:[]),
 ...(data.savingName?[<Slide key="legacySavings" name={data.savingName} actions={moneyActions("legacySavings",data.saving)}><ProgressRow title={data.savingName} meta={money(data.saving)+" of "+money(data.savingTarget)} value={goalPct} onClick={onGoal}/></Slide>]:[]),
 ...targets.map(extra=><Slide key={extra.id} name={extra.name} actions={quick(extra)}><ProgressRow title={extra.name} meta={goalMeta(extra)} value={extra.list?listPct(extra.list):extra.goalKind==="money"||extra.goalKind==="count"?ratio(extra.amount??0,extra.target??0):extra.done?100:0} onClick={()=>onExtra(extra.id)}/></Slide>)
]}>{page=>page}</Pages>
{cash&&<form className="quickMoney" onSubmit={e=>{e.preventDefault();transact()}}>
<strong>{cashGoal?.name||data.savingName} · {money(balance)}</strong>
<label>{cash.sign>0?"Add money":"Withdraw"} (KSh)<input autoFocus inputMode="numeric" className="field" value={input} onChange={e=>enter(e.target.value)}/></label>
<p aria-live="polite">{valid?"New balance · "+money(total):total<0?"You can withdraw up to "+money(balance):"Enter a positive whole amount."}</p>
<div className="twin"><button type="button" onClick={()=>selectCash(null)}>Cancel</button><button disabled={!valid} type="submit">{cash.sign>0?"Add money":"Withdraw"}</button></div>
</form>}
        </div>
      </section>}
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
    <button type="button" className="upcoming" onClick={onClick}>
      <span className="itemIcon">{/drink|water/i.test(title)?<Droplets size={18}/>: /read|book/i.test(title)?<BookOpen size={18}/>:<ClockIcon size={18}/>}</span>

      <span className="min-w-0">
        <span className="block font-medium">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{meta}</span>
      </span>
      <span className="text-xs font-medium tabular-nums">{time}</span>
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
        <span className="text-sm tabular-nums text-muted-foreground"><Roll value={value}/>%</span>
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

function Targets({data,commit,edit,create,onNew,onRoutine,onProject,onGoal,onExtra}:{
 create:(type:TargetType)=>void;data:PaceData;commit:(next:PaceData)=>void;edit:(id:string,type:TargetType)=>void
 onNew:()=>void;onRoutine:(id:string)=>void;onProject:()=>void;onGoal:()=>void;onExtra:(id:string)=>void
}){
 const [query,setQuery]=useState("")
 const [state,filter]=useState("all"),[category,pick]=useState("all")

 const outcome=(e:Extra)=>e.type==="once"?data.events.find(v=>v.id==="x:"+e.id+":"+e.dueAt):undefined
 const pending=data.events.filter(e=>e.kind==="pending")
 const log=data.events.filter(e=>e.kind==="kept"||e.kind==="missed"||e.kind==="skipped").sort((a,b)=>b.at-a.at)
 const group=(id:string)=>id==="legacy-project"?"project":id==="legacy-goal"?"goal":data.extras.find(e=>e.id===id)?.type||"repeat"
 const status=(id:string)=>{
  if(id==="legacy-project")return data.tasks.every(t=>t.done)?"done":"todo"
  if(id==="legacy-goal")return data.saving>=data.savingTarget?"done":"todo"
  const r=data.routines.find(t=>t.id===id)
  if(r)return r.paused||r.pausedUntil>Date.now()?"paused":"todo"
  const e=data.extras.find(t=>t.id===id)!
  const v=outcome(e)
  if(v)return v.kind==="kept"?"done":v.kind
  if(e.goalKind==="yesno"&&e.done&&!e.amount)return "missed"
  return e.done?"done":"todo"
 }
 const q=query.trim().toLowerCase()
 const rows=[
  ...data.routines.map(r=>({id:r.id,title:r.name,icon:<ClockIcon size={17}/>,meta:r.paused?"Paused":r.pausedUntil>Date.now()?"Paused until "+dueText(r.pausedUntil):dueText(r.snoozedUntil||r.dueAt)+" · "+everyLabel(r.every),open:()=>onRoutine(r.id),edit:()=>edit(r.id,"repeat"),remove:()=>commit(removeRoutine(data,r.id))})),
  ...data.extras.map(e=>({id:e.id,title:e.name,meta:outcome(e)?(outcome(e)?.kind==="kept"?"Done":outcome(e)?.kind==="pending"?"Needs review":outcome(e)!.kind)+" · "+dueText(e.dueAt!):e.goalKind==="yesno"?(e.done?e.amount?"Attained":"Missed":"Open"):goalMeta(e),icon:e.type==="project"?<Folder size={17}/>:e.type==="goal"?<Target size={17}/>:<Bell size={17}/>,open:()=>onExtra(e.id),edit:()=>edit(e.id,e.type),remove:()=>commit({...data,extras:data.extras.filter(t=>t.id!==e.id)})})),
  ...(data.tasks.length?[{id:"legacy-project",title:data.projectName,icon:<Folder size={17}/>,meta:projectMeta(data),open:onProject,edit:onProject,remove:()=>commit({...data,projectName:"",tasks:[]})}]:[]),
  ...(data.savingName?[{id:"legacy-goal",title:data.savingName,icon:<Target size={17}/>,meta:money(data.saving),open:onGoal,edit:onGoal,remove:()=>commit({...data,savingName:"",saving:0,savingsLog:[],goalPeriods:[]})}]:[])
 ]
 const rank=(id:string)=>data.targetOrder?.indexOf(id)??-1
 rows.sort((a,b)=>rank(a.id)-rank(b.id))
 if(!rows.length&&!log.length&&!pending.length)return <div className="studio targetPage">
 <h1>Targets</h1><section className="pane"><h2>What would you like to do?</h2>
 <p>Choose a starting point. You set the details.</p>
 {([["repeat","Build a routine","Repeat at an interval, on the days you choose.",<Repeat2/>],["once","Remember something","Pick a date and time for one reminder.",<Bell/>],["goal","Reach a goal","Track savings, a count or a yes/no result.",<Target/>],["project","Finish a project","Spread milestones across your available days.",<Folder/>]] as const).map(([type,title,help,icon])=><button className="entry" key={type} onClick={()=>create(type)}><div className="pair"><span className="itemIcon">{icon}</span><div style={{flex:1}}><strong>{title}</strong><p>{help}</p></div><ChevronRight size={17}/></div></button>)}</section></div>
 const visible=rows.filter(r=>r.title.toLowerCase().includes(q)&&(category==="all"||group(r.id)===category))
 const match=(v:typeof log[number])=>v.name.toLowerCase().includes(q)&&(category==="all"||(v.id.startsWith("x:")?"once":"repeat")===category)
 const history=log.filter(v=>match(v)&&!visible.some(r=>v.id==="x:"+r.id+":"+data.extras.find(e=>e.id===r.id)?.dueAt)&&(state==="done"?v.kind==="kept":v.kind==="missed"))
 const board=visible.filter(r=>state==="all"||status(r.id)===state)
 const filtered=!!q||state!=="all"||category!=="all"
 const options=[["all","All"],["todo","To do"],["done","Done"],["pending","Review"],["missed","Missed"],["paused","Paused"]]
 return <div className="studio targetPage">
 <div className="pair"><h1><Decode text="Targets"/></h1><Button aria-label="Create a target" onClick={onNew}><Plus size={16}/>New target</Button></div>
 <div className="twin"><input className="field" value={query} placeholder="Search" aria-label="Search targets" onChange={e=>setQuery(e.target.value)}/>
 <select className="field" aria-label="Target type" value={category} onChange={e=>pick(e.target.value)}><option value="all">All types</option><option value="repeat">Routines</option><option value="once">One time</option><option value="project">Projects</option><option value="goal">Goals</option></select></div>
 <div className="targetTabs">{options.map(([key,title])=><button key={key} aria-label={title} aria-pressed={key===state} onClick={()=>{filter(key)}}>{title} <span>{key==="all"?visible.length:key==="pending"?pending.filter(match).length:visible.filter(r=>status(r.id)===key).length+(key==="done"||key==="missed"?log.filter(v=>match(v)&&v.kind===(key==="done"?"kept":"missed")&&!visible.some(r=>v.id==="x:"+r.id+":"+data.extras.find(e=>e.id===r.id)?.dueAt)).length:0)}</span></button>)}</div>
 {state==="pending"&&<Review key={q+category} data={data} commit={commit} matches={match}/>}
 {state!=="pending"&&<Pages label="targets" key={JSON.stringify([q,state,category])} items={[...board,...(state==="done"||state==="missed"?history:[])]}>{(page,offset)=>{
 const targets=page.filter(r=>"title" in r)
 const results=page.filter(r=>"kind" in r)
 return <>{!!targets.length&&<Board key={offset} rows={targets} searching={filtered} save={ids=>{
  if(filtered)return
  const order=rows.map(r=>r.id)
  order.splice(offset,ids.length,...ids)
  commit({...data,targetOrder:order})
 }}/>}
 {!!results.length&&<section className="pane"><h2>Check-ins</h2><LogRows rows={results} data={data} commit={commit}/></section>}</>
 }}</Pages>}




 {!(state==="pending"?pending.some(match):board.length||((state==="done"||state==="missed")&&history.length))&&<section className="pane"><h2>{!rows.length&&!filtered?"Create your first target":state==="pending"?"All caught up":"Nothing here"}</h2><p>{filtered?"Try another filter or show all targets.":"Set a reminder, track savings or break a project into milestones."}</p>{filtered&&<button className="chip" onClick={()=>{filter("all");pick("all");setQuery("")}}>Show all targets</button>}</section>}
 </div>
}

function PaceSheet({
  container,
  sheet,
  data,
  onClose,
  onDone,
  onSnooze,
  onSkip,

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

function PauseControl({routine,hour12,save}:{routine:Routine;hour12:boolean;save:(next:Routine,message:string)=>void}){
 const [open,show]=useState(false)
 const [mode,select]=useState<"duration"|"until"|"manual">("duration")
 const [fields,change]=useState(["","",""])
 const [date,setDate]=useState(""),[time,setTime]=useState("")
 const now=Date.now()
 const paused=routine.paused||routine.pausedUntil>now
 const zone=Intl.DateTimeFormat().resolvedOptions().timeZone
 const format=(at:number)=>new Date(at).toLocaleString(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit",hour12,year:new Date(at).getFullYear()!==new Date().getFullYear()?"numeric":undefined})
 function finish(until:number|null){
  const stamp=Date.now()
  if(until!==null&&until<=stamp)return
  const next=setRoutinePause(routine,until,stamp,zone)
  if(until!==null&&!next.dueAt)return
  save(next,until===null?"Paused until you resume.":"Paused until "+format(until)+".")
 }
 function resume(){
  const stamp=Date.now()
  save(setRoutinePause(routine,stamp,stamp,zone),"Resumed.")
 }
 if(!open)return <>
  {routine.pausedUntil>now&&<p className="pauseInfo">Resumes {format(routine.pausedUntil)}{routine.dueAt>=routine.pausedUntil?" · Next reminder "+format(routine.dueAt):""}</p>}
  {paused&&<Button onClick={resume}><Play size={16}/>Resume reminder</Button>}
  <Button variant="secondary" onClick={()=>{
   const d=new Date(routine.pausedUntil>now?routine.pausedUntil:now+3600000)
   setDate(dateInput(d));setTime(String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"))
   select(routine.pausedUntil>now?"until":"duration");show(true)
  }}>{paused?"Change pause":"Pause reminder"}</Button>
 </>
 const [days,hours,minutes]=fields.map(Number)
 const end=new Date(now)
 end.setDate(end.getDate()+days)
 const elapsed=(60*hours+minutes)*60000
 const until=mode==="manual"?null:mode==="until"?+new Date(date+"T"+time):+end+elapsed
 const valid=until===null||(Number.isFinite(+new Date(until))&&until>now&&(mode!=="duration"||fields.every(v=>/^\d*$/.test(v))))
 const preview=valid&&until!==null?setRoutinePause(routine,until,now,zone):null
 const fits=!preview||!!preview.dueAt
 return <section className="pauseBox">
  <h3>Pause reminder</h3>
  <div className="seg">{(["duration","until","manual"] as const).map((key,i)=><button type="button" key={key} aria-pressed={mode===key} onClick={()=>select(key)}>{["For","Until","Manual"][i]}</button>)}</div>
  {mode==="duration"&&<div className="twin">{["Days","Hours","Minutes"].map((label,i)=><label key={label}>{label}<input className="field" inputMode="numeric" placeholder="0" value={fields[i]} onChange={e=>change(fields.map((v,j)=>i===j?e.target.value:v))}/></label>)}</div>}
  {mode==="until"&&<div className="twin"><label>Resume date<input type="date" className="field" min={dateInput()} value={date} onChange={e=>setDate(e.target.value)}/></label><label>Resume time<input type="time" className="field" value={time} onChange={e=>setTime(e.target.value)}/></label></div>}
  <div className="pauseInfo" aria-live="polite">{until===null?"Paused until you choose Resume reminder.":!valid?(mode==="duration"?"Enter a duration of at least one minute.":"Choose a future date and time."):!fits?"No reminder fits after this pause. Check your schedule.":<><strong>Resumes {format(until)}</strong><br/>Next reminder {format(preview!.dueAt)}</>}</div>
  <p>Reminders during the pause won’t count or need review.</p>
  <div className="twin"><button type="button" disabled={!valid||!fits} onClick={()=>finish(until)}>Confirm pause</button><button type="button" onClick={()=>show(false)}>Cancel</button></div>
 </section>
}

function SheetBody(props: {
  sheet: Sheet
  data: PaceData
  titleId: string
  onClose: () => void
  onDone: () => void
  onSnooze: (id?: string) => void
  onSkip: () => void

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
    const ready=waiting.filter(t=>!t.seconds&&!data.routines.some(r=>r.id===t.id&&(r.paused||r.pausedUntil>Date.now())))
    const next = waiting[0]
    const behind = data.tasks.filter((task) => !task.done).length
    return (
      <SheetFrame titleId={props.titleId} title={`Briefing for ${data.displayName}`} description="Counted from this pace. Nothing here is guessed.">
<Review data={data} commit={props.commit}/>
        <p className="text-sm text-muted-foreground">{data.routines.length} routines. {data.doneCount} kept today. {data.missed} missed today.</p>
        {ready.length>0&&<section className="mt-4"><h3>Due now</h3><Pages items={ready} label="due reminders">{page=>page.map(t=><div className="answerLine" key={t.id}><strong>{t.name}</strong><button onClick={()=>props.commit(keepPromise(data,t.id))}>Done</button><button onClick={()=>props.onSnooze(t.id)}>Snooze</button></div>)}</Pages></section>}
        <Stack items={waiting.filter(t=>t.seconds>0&&!data.routines.some(r=>r.id===t.id&&(r.paused||r.pausedUntil>Date.now())))}/>
{data.tasks.length>0 && <p className="mt-3 text-sm text-muted-foreground">{behind} milestones are still open on {data.projectName}.</p>}
      </SheetFrame>
    )
  }
  if (sheet.kind === "agenda") {
    return (
      <SheetFrame titleId={props.titleId} title="Calendar" description="Recorded activity and scheduled reminders. Rolling routines show the next reminder only.">
        <Month data={data}/>
      </SheetFrame>
    )
  }

  if (sheet.kind === "routine") {
    const routine = data.routines.find((item) => item.id === sheet.id)
    if (!routine) return null
    const item = promiseList(data).find((entry) => entry.id === routine.id)
    return (
      <SheetFrame titleId={props.titleId} title={routine.name} description={everyLabel(routine.every)}>
        {routine.paused?<p>Paused until you resume</p>:<p className="display text-5xl">{countdownLabel(item?.seconds ?? 0)}</p>}
        <div className="mt-5 grid gap-2">
          <Button variant="secondary" onClick={props.onEdit}><Pencil size={16}/> Edit reminder</Button>
          <PauseControl key={routine.id} routine={routine} hour12={data.hour12} save={(next,message)=>{
            props.commit({...data,routines:data.routines.map(r=>r.id===routine.id?next:r)})
            props.onClose()
            props.notify(message)
          }}/>
          {!routine.paused&&routine.pausedUntil<=Date.now()&&<>
          <Button variant="secondary" onClick={()=>{props.commit(skipPromise(data,routine.id));props.onClose()}}>Skip this reminder</Button>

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
          </>}
          <Button variant="secondary" onClick={()=>{
            const copy={...routine,id:crypto.randomUUID(),name:routine.name+" copy",countedFrom:Date.now(),snoozedSlot:0,snoozedUntil:0}
            props.commit({...data,routines:[...data.routines,copy]});props.onClose();props.notify("Copy added.")
          }}>Duplicate</Button>
          <DeleteTarget name={routine.name} remove={()=>{props.commit(removeRoutine(data,routine.id));props.onClose();props.notify("Reminder deleted.")}}/>

        </div>
      </SheetFrame>
    )
  }
  if (sheet.kind === "project") {
    const done = data.tasks.filter((t) => t.done).length
    return (
      <SheetFrame titleId={props.titleId} title={data.projectName} description={`${done} of ${data.tasks.length} milestones`}>
        <p className="mt-3 text-sm text-pretty text-muted-foreground">{projectPlan(data)}</p>
        <LegacyTools data={data} commit={props.commit} close={props.onClose}/>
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
<Pages items={data.tasks.map((task,i)=>({task,i}))} label="milestones">{page=>page.map(({task,i})=>(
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
              <span className={cn("check", task.done && "on")}>{task.done && <DrawTick/>}</span>
              <span className={cn("min-w-0 flex-1", task.done && "text-muted-foreground line-through")}>{task.name}</span>
              {task.day ? <span className="text-sm text-muted-foreground">Day {task.day}</span> : null}
            </button>
 ))}</Pages>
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
        <Choice title="Project" meta="Milestones and deadlines" onClick={()=>props.onChoose("project")}/>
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
    return <ExtraSheet key={extra.id} onEdit={props.onEdit} extra={extra} data={data} titleId={props.titleId} commit={props.commit} notify={props.notify} onClose={props.onClose} />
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
          Snooze {data.routines.find(r=>r.id===hero.id)?.snoozeMin??data.snoozeMin} min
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
  return (
    <SheetFrame titleId={titleId} title={data.savingName} description="Monthly savings">
      <Ledger balance={data.saving} target={data.savingTarget} history={data.savingsLog} update={(saving,savingsLog)=>commit({...data,saving,savingsLog})}/>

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
      <LegacyTools data={data} commit={commit} close={onClose} goal/>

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
  const existing=data.extras.find(e=>e.id===routineId)
  const [name,setName]=useState(current?.name??existing?.name??"")
  const [when,setWhen]=useState(()=>{const d=new Date(existing?.dueAt??Date.now()+3600000);return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)})
  function saveExtra(e:Extra){
    commit({...data,extras:existing?data.extras.map(t=>t.id===existing.id?{...e,id:t.id}:t):[e,...data.extras]})
    onClose();notify(existing?"Changes saved.":"Target added.")
  }
  const initialEvery=current?.every??30
  const [hours,setHours]=useState(String(Math.floor(initialEvery/60)))
  const [minutes,setMinutes]=useState(String(initialEvery%60))
  const interval=Number(hours)*60+Number(minutes)
  const validInterval=/^\d*$/.test(hours)&&/^\d*$/.test(minutes)&&Number.isSafeInteger(interval)&&interval>0&&interval<=1440
  const [mode, setMode] = useState(current?.mode ?? "fixed")
  const timeField=(m:number)=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")
  const [startAt,setStartAt]=useState(timeField(current?.windowStart??660))
  const [endAt,setEndAt]=useState(timeField(current?.windowEnd??780))
  const [repeat,setRepeat]=useState(current?.monthDay?"Monthly":current?.weekdays.length?"Selected days":"Daily")
  const [monthDay,setMonthDay]=useState(current?.monthDay??new Date().getDate())

  const [firstAfter, setFirstAfter] = useState(current?.firstAfter ?? true)
  const [weekdays, setWeekdays] = useState<number[]>(current?.weekdays ?? [])
  const [grace, setGrace] = useState(String(current?.graceMin ?? 5))
  const [snoozeFor, setSnoozeFor] = useState(String(current?.snoozeMin ?? 5))
  const [priority, setPriority] = useState(current?.priority ?? "normal")
  const [alert, setAlert] = useState(current?.alert ?? "standard")
  const [excluded, setExcluded] = useState((current?.excludedDates ?? []).join(", "))
  const [amount,setAmount]=useState(String(existing?.target??""))
  const [dated,setDated]=useState(!!existing?.endDate)
  const [period,setPeriod]=useState(!existing?.endDate||!/(Weekly|Monthly|Yearly)$/.test(existing.info)?"Never":existing?.info.split(" · ").at(-1)??"Never")
  const [start,setStart]=useState(existing?.startDate??(type==="project"?dateInput():""))
  const [end,setEnd]=useState(existing?.endDate??"")
  const [step,setStep]=useState(String(existing?.step??1))
  const [goalKind,setGoalKind]=useState<"money"|"count"|"yesno">(existing?.goalKind??"money")
  const [days,setDays]=useState(existing?.info.match(/(\d+) days/)?.[1]??"5")
  const [milestones,setMilestones]=useState(existing?.list?.map(t=>t.name).join("\n")??"")

  function chooseGoal(kind:typeof goalKind){
    if(goalKind===kind)return
    setDated(false)
    setStart("")
    setEnd("")
    setPeriod("Never")
    setGoalKind(kind)
  }
  function save() {
    const label = name.trim()
    if (!label) {
      notify("Enter a name.")
      return
    }
    if (type === "repeat") {
      const n = Number(interval)
      if (!validInterval) {
        notify("Enter a duration from 1 minute to 24 hours.")
        return
      }
      if(!/^\d+$/.test(grace)||!/^\d+$/.test(snoozeFor)||!Number.isSafeInteger(+grace)||!Number.isSafeInteger(+snoozeFor)||+snoozeFor<1||+grace>1440||+snoozeFor>1440)return notify("Use whole minutes up to 24 hours. Snooze must be at least one minute.")
      if(!startAt||!endAt|| (repeat==="Selected days"&&!weekdays.length))return notify("Choose a time window and at least one day.")
      const routine=makeRoutine({
        ...current,id:current?.id??("r-"+Date.now().toString(36)),snoozedUntil:0,snoozedSlot:0,

        name: label,
        every: n,
        mode,
        dueAt: Date.now() + n * 60_000,
        leadSec: n * 60,
        windowed: true,
        windowStart: minutesOf(startAt),
        windowEnd: minutesOf(endAt),
        firstAfter,
        weekdays:repeat==="Selected days"?weekdays:[],monthDay:repeat==="Monthly"?monthDay:undefined,
        excludedDates: excluded.split(",").map((day) => day.trim()).filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day)),
        graceMin: Math.max(0, Math.round(Number(grace) || 0)),
        snoozeMin: Math.max(1, Math.round(Number(snoozeFor) || 5)),
        priority,
        alert,
        countedFrom: Date.now(),
      })
      const timing=(r:typeof routine)=>JSON.stringify([r.every,r.mode,r.windowStart,r.windowEnd,r.firstAfter,r.weekdays,r.monthDay,r.excludedDates])
      if(current&&timing(current)===timing(routine))Object.assign(routine,{dueAt:current.dueAt,countedFrom:current.countedFrom,snoozedSlot:current.snoozedSlot,snoozedUntil:current.snoozedUntil,windowed:current.windowed})
      else routine.dueAt=firstSlot(routine,Date.now(),Intl.DateTimeFormat().resolvedOptions().timeZone)
      if(!routine.dueAt)return notify("No reminders fit. Check your interval and excluded dates.")
      commit({...data,routines:current?data.routines.map(r=>r.id===current.id?routine:r):[...data.routines,routine]})
      onClose()
      notify("Next · "+new Date(routine.dueAt).toLocaleString())

      return
    }
    if (type === "goal") {
      if((goalKind==="money"||dated)&&(!start||!end||end<start))return notify("Choose a start date and an end date in order.")
      const yesno = goalKind === "yesno"
      if(goalKind==="count"&&!validStep(step))return notify("Enter a positive whole number for each tap.")
      const n = Number(amount.replace(/,/g,""))
      if (!yesno && (!Number.isSafeInteger(n)||n<=0||!/^\d+$|^\d{1,3}(,\d{3})+$/.test(amount))) {
        notify("Choose a positive amount.")
        return
      }
      const extra: Extra = {
        id: `g-${Date.now().toString(36)}`,
        name: label,
        type,
        info: (yesno?"Yes or no":goalKind==="count"?n.toLocaleString()+" total":money(n))+(end?" · "+(period==="Never"?"Ends "+end:period):""),
        done:goalKind!=="yesno"?(existing?.amount??0)>=n:existing?.done??false,
        goalKind,step:goalKind==="count"?Number(step.replace(/,/g,"")):existing?.step,
        target: yesno ? 1 : n,
        startDate:start,endDate:end,anchorDay:Number(end.slice(-2)),closed:existing?.closed,
        amount:existing?.amount??0,transactions:existing?.transactions,periodKey:existing?.info.endsWith(period)?existing.periodKey:undefined,
      }
      saveExtra(extra)

      return
    }
    if (type === "once") {
      const dueAt=new Date(when).getTime()
      if(!Number.isFinite(dueAt)||dueAt<=Date.now())return notify("Choose a future time.")
      saveExtra({id:crypto.randomUUID(),type,name:label,info:"Once",dueAt,done:false})

      return
    }
    const dayCount = Number(days)
    const list = milestones.split("\n").map((line) => line.trim()).filter(Boolean)
    if (!list.length || !start||!Number.isSafeInteger(dayCount) || dayCount < 1||dayCount>3660) {
      notify("Add milestones, a start date and 1–3,660 whole days.")
      return
    }
    const finish=new Date(start+"T12:00:00")
    finish.setDate(finish.getDate()+dayCount-1)
    const old=[...(existing?.list||[])]
    const extra: Extra = {
      startDate:start,endDate:dateInput(finish),
      id: `p-${Date.now().toString(36)}`,
      name: label,
      type,
      info: `${list.length} milestones · ${Math.round(dayCount)} days`,
      done: false,
      list:list.map(item=>{
        const index=old.findIndex(t=>t.name===item)
        return index<0?{name:item,done:false}:old.splice(index,1)[0]
      }),
    }
    extra.done=extra.list!.every(t=>t.done)
    saveExtra(extra)

  }

  const description = edit
    ? "Update the details below."
    : type === "repeat"
      ? "Choose an interval and a time window."
      : type === "goal"
        ? "Track an amount. You can mark it attained later."
        : type === "once"
          ? "One reminder. It leaves the clock when you finish it."
          : "One milestone per line."

  return (
    <SheetFrame titleId={titleId} title={edit ? "Edit target" : "New target"} description={description}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <label className="block">
          <span className="mb-2 block text-sm font-medium">Name</span>
          <input className="field" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Target name" />
        </label>
        {type==="once"&&<label className="mt-4 block">Date and time<input className="field mt-2" type="datetime-local" required value={when} onChange={e=>setWhen(e.target.value)}/></label>}
        {type === "repeat" && (
          <>
            <fieldset className="repeatFields"><legend>Repeat every</legend>
             <div className="twin"><label>Hours<input inputMode="numeric" className="field" placeholder="0" value={hours} onFocus={e=>e.target.select()} onChange={e=>setHours(e.target.value)}/></label>
             <label>Minutes<input inputMode="numeric" className="field" placeholder="0" value={minutes} onFocus={e=>e.target.select()} onChange={e=>setMinutes(e.target.value)}/></label></div>
             <p aria-live="polite">{validInterval?everyLabel(interval):"Enter 1 minute to 24 hours using whole numbers."}</p>
            </fieldset>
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
            <p className="mt-3 text-sm text-muted-foreground">{!validInterval||!startAt||!endAt?"Choose an interval and window to preview your schedule.":firstAfter&&interval>((minutesOf(endAt)-minutesOf(startAt)+1440)%1440||1440)?"No reminder fits. Extend the window or choose At the start.":mode==="rolling"?"The next interval starts when you finish. Reminders stop at the end of the window.":windowCopy(startAt,endAt,Number(interval)||30,firstAfter).replace("every day","per window")}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={cn("chip", firstAfter && "chip-on")} onClick={() => setFirstAfter(true)}>
                After the first interval
              </button>
              <button type="button" className={cn("chip", !firstAfter && "chip-on")} onClick={() => setFirstAfter(false)}>
                At the start
              </button>
            </div>
            <label className="mt-4 block text-sm font-medium">Repeat
              <select className="field mt-2" value={repeat} onChange={e=>setRepeat(e.target.value)}>
                {["Daily","Selected days","Monthly"].map(t=><option key={t}>{t}</option>)}
              </select>
            </label>
            {repeat==="Monthly"&&<label className="mt-4 block text-sm">Day of the month
              <select className="field mt-2" value={monthDay} onChange={e=>setMonthDay(Number(e.target.value))}>
                {Array.from({length:31},(_,i)=><option key={i}>{i+1}</option>)}
              </select>
              Shorter months use their last day.
            </label>}
            {repeat==="Selected days"&&<>            <div className="mt-4 flex flex-wrap gap-2">
              {["S", "M", "T", "W", "T", "F", "S"].map((label, day) => (
                <button aria-label={["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][day]} key={label + day} type="button" className={cn("chip chip-icon", (weekdays.includes(day)) && "chip-on")} onClick={() => setWeekdays((current) => (current.includes(day) ? current.filter((item) => item !== day) : [...current, day].sort()))}>
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">

              <button type="button" className="chip" onClick={() => setWeekdays([1, 2, 3, 4, 5])}>Weekdays</button>
              <button type="button" className="chip" onClick={() => setWeekdays([0, 6])}>Weekends</button>
            </div></>}
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-medium">Skip these dates</span>
              <input className="field" type="date" value="" onChange={e=>{const v=e.target.value;if(v)setExcluded([...new Set([...excluded.split(", ").filter(Boolean),v])].sort().join(", "))}}/>
            </label>
            <div className="mt-2 flex flex-wrap gap-2">{excluded.split(", ").filter(Boolean).map(d=><button className="chip" key={d} type="button" onClick={()=>setExcluded(excluded.split(", ").filter(t=>t!==d).join(", "))}>{d} ×</button>)}</div>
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
                {alert === "silent" ? "Silent" : "Sound on"}
              </button>
            </div>
          </>
        )}
        {type === "goal" && (
          <>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={cn("chip", goalKind === "money" && "chip-on")} disabled={!!existing} onClick={()=>chooseGoal("money")}>Money</button>
              <button type="button" className={cn("chip", goalKind === "count" && "chip-on")} disabled={!!existing} onClick={()=>chooseGoal("count")}>Count</button>
              <button type="button" className={cn("chip", goalKind === "yesno" && "chip-on")} disabled={!!existing} onClick={()=>chooseGoal("yesno")}>Yes or no</button>
            </div>
            {goalKind !== "yesno" && (
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-medium">{goalKind === "count" ? "How many" : "Target amount (KSh)"}</span>
              <input className="field" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </label>
            )}
            {goalKind==="count"&&<label className="mt-4 block">Step per tap<input className="field" inputMode="numeric" value={step} onChange={e=>setStep(e.target.value)}/></label>}
            {goalKind!=="money"&&<label className="pair mt-4">Add dates<input type="checkbox" checked={dated} onChange={e=>{
              setDated(e.target.checked)
              if(!e.target.checked){setStart("");setEnd("");setPeriod("Never")}
            }}/></label>}
            {(goalKind==="money"||dated)&&<>
              <label className="mt-4 block">Start date<input className="field" type="date" required value={start} onChange={e=>setStart(e.target.value)}/></label>
              <label className="mt-4 block">End date<input className="field" type="date" min={start} required value={end} onChange={e=>setEnd(e.target.value)}/></label>
              {end&&(!start||end>=start)&&<>
                <label className="mt-4 block">
                  <span className="mb-2 block text-sm font-medium">Repeat after the end date</span>
                  <select className="field" value={period} onChange={e=>setPeriod(e.target.value)}>
                    {["Never","Weekly","Monthly","Yearly"].map(t=><option key={t}>{t}</option>)}
                  </select>
                </label>
                <p className="mt-2 text-sm text-muted-foreground">{period==="Never"?"Progress stays on this target after the end date.":"A new period starts the following day. You can review previous results in Past periods."}</p>
              </>}
            </>}
          </>
        )}
        {type === "project" && (
          <>
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-medium">Project start</span><input className="field" type="date" required value={start} onChange={e=>setStart(e.target.value)}/></label>
            <label className="mt-4 block"><span className="mb-2 block text-sm font-medium">Duration in days</span>
              <input className="field" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} />
            </label>
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-medium">Milestones</span>
              <textarea className="field" value={milestones} onChange={(e) => setMilestones(e.target.value)} placeholder="One milestone per line" />
            </label>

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
  extra,onEdit,
  data,
  titleId,
  commit,
  notify,
  onClose,
}: {
  extra:Extra
  onEdit:()=>void
  data: PaceData
  titleId: string
  commit: (next: PaceData, save?: boolean) => void
  notify: (message: string) => void
  onClose: () => void
}) {
  function patch(next: Extra) {
    commit({ ...data, extras: data.extras.map((item) => (item.id === extra.id ? next : item)) })
  }
  const [taskFilter,filterTasks]=useState("All")
  const locked=!!(extra.startDate&&extra.endDate&&(dateInput()<extra.startDate||dateInput()>extra.endDate))
 const outcome=extra.type==="once"?data.events.find(v=>v.id==="x:"+extra.id+":"+extra.dueAt):undefined
  return (
    <SheetFrame titleId={titleId} title={extra.name} description={extra.type==="once"?goalMeta(extra):extra.type==="goal"&&!extra.endDate?extra.info.split(" · ")[0]:extra.info}>
      {extra.type==="goal"&&extra.goalKind!=="money"&&<>{extra.endDate&&<p>{goalTime(extra)} · {extra.startDate} – {extra.endDate}</p>}
       {!!extra.closed?.length&&<details><summary>Past periods</summary>{[...extra.closed].reverse().map(c=><p key={c.end}>{c.end} · {c.amount} of {c.target} · {c.amount>=c.target?"Met":"Not met"}</p>)}</details>}</>}
      <PlanDetail e={extra} save={patch}/>
      {outcome?<><p>{outcome.kind==="pending"?"Needs review":outcome.kind}</p>{outcome.kind==="pending"?<Review data={data} commit={commit} only={outcome.id}/>:<Button onClick={()=>answer({data,commit},outcome,outcome.kind==="kept"?"missed":"kept")}>{outcome.kind==="kept"?"Mark missed":"Mark done"}</Button>}</>:extra.goalKind==="money"?<Ledger balance={extra.amount??0} target={extra.target??0} goal={extra} history={extra.transactions??[]} update={(amount,transactions)=>patch({...extra,amount,transactions,done:amount>=extra.target!})}/>:extra.list ? (

        <div>
          <div className="seg mb-3">{["All","To do","Done"].map(k=><button key={k} aria-pressed={taskFilter===k} onClick={()=>filterTasks(k)}>{k} ({extra.list!.filter(t=>k==="All"||t.done===(k==="Done")).length})</button>)}</div>
<Pages key={taskFilter} label="milestones" items={extra.list.map((task,i)=>({task,i})).filter(({task})=>taskFilter==="All"||task.done===(taskFilter==="Done"))}>{page=>page.map(({task,i})=>(
            <button
              key={`${task.name}-${i}`} aria-pressed={task.done}
              type="button"
              className="flex w-full items-center gap-3 border-t border-border py-3.5 text-left first:border-t-0"
              onClick={() => {
                const list = extra.list!.map((t, j) => (j === i ? { ...t, done: !t.done } : t))
                patch({ ...extra, list, done: list.every((t) => t.done) })
                if (list.every((t) => t.done)) notify("Project complete.")
              }}
            >
              <span className={cn("check", task.done && "on")}>{task.done && <DrawTick/>}</span>
              <span className={cn("min-w-0 flex-1", task.done && "text-muted-foreground line-through")}>{task.name}</span>
              {task.day ? <span className="text-sm text-muted-foreground">Day {task.day}</span> : null}
            </button>
 ))}</Pages>
        </div>
      ) : extra.goalKind==="count"?<fieldset disabled={locked}><Counter goal={extra} patch={patch}/></fieldset>
 : extra.goalKind === "yesno" ? (
        <fieldset disabled={locked} className="flex flex-col gap-2">
          <Button className="w-full" onClick={() => { patch({ ...extra, done: true, amount: 1 }); onClose(); notify("Attained.") }}>Attained</Button>
          <Button variant="secondary" className="w-full" onClick={() => { patch({...extra,done:false,amount:0}); onClose(); notify("Still open.") }}>Not yet</Button>
          <Button variant="destructive" className="w-full" onClick={() => { patch({ ...extra, done: true, amount: 0 }); onClose(); notify("Missed.") }}>Missed</Button>
        </fieldset>
      ) : (
        <Button
          className="w-full"
          onClick={() => {
            if (extra.type === "repeat"||extra.type==="once") {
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
      <Button className="mt-4 w-full" variant="secondary" onClick={onEdit}><Pencil size={16}/> {extra.type==="once"?"Edit reminder":"Edit target"}</Button>
      {extra.type==="once"&&!outcome&&!extra.done&&<Button className="mt-2 w-full" variant="secondary" onClick={()=>{commit(snoozePromise(data,extra.id));onClose()}}>Snooze</Button>}
      <Button
        variant="secondary"
        className="mt-2 w-full"
        onClick={() => {
          commit({
            ...data,
            extras: [{ ...extra, transactions:[], amount:0,list:extra.list?.map(t=>({...t,done:false})), dueAt:extra.type==="once"?Math.max(Date.now()+3600000,extra.dueAt??0):extra.dueAt, id: `c-${Date.now().toString(36)}`, name: `${extra.name} copy`, done: false }, ...data.extras],
          })
          notify("Copy added.")
          onClose()
        }}
      >
        Duplicate
      </Button>
      <DeleteTarget name={extra.name} remove={()=>{commit({...data,extras:data.extras.filter(t=>t.id!==extra.id)});onClose();notify("Deleted.")}}/>
    </SheetFrame>
  )
}

function DeleteTarget({name,remove}:{name:string;remove:()=>void}){
 const [confirm,setConfirm]=useState(false)
 return confirm?<div className="mt-3 rounded-xl border border-border p-3"><p className="mb-3 text-sm">Delete “{name}” and its saved details? This cannot be undone.</p>
 <div className="flex gap-2"><Button variant="secondary" onClick={()=>setConfirm(false)}>Cancel</Button><Button variant="destructive" onClick={remove}>Confirm delete</Button></div></div>:
 <Button className="mt-2 w-full" variant="ghost" onClick={()=>setConfirm(true)}><Trash2 size={16}/>Delete</Button>
}

function LegacyTools({data,commit,close,goal=false}:{data:PaceData;commit:(d:PaceData)=>void;close:()=>void;goal?:boolean}){
 const original=goal?data.savingName:data.projectName
 const [name,setName]=useState(original)
 const [size,setSize]=useState(String(goal?data.savingTarget:data.projectDays))
 return <><details className="my-4"><summary>Edit target</summary>
 <label>Name<input className="field" value={name} onChange={e=>setName(e.target.value)}/></label>
 <label>{goal?"Target (KSh)":"Days"}<input className="field" inputMode="numeric" value={size} onChange={e=>setSize(e.target.value)}/></label>
 <Button disabled={!name.trim()||!Number.isSafeInteger(+size)||+size<1} onClick={()=>{commit(goal?{...data,savingName:name.trim(),savingTarget:+size}:{...data,projectName:name.trim(),projectDays:+size});close()}}>Save changes</Button></details>
 <DeleteTarget name={original} remove={()=>{commit(goal?{...data,savingName:"",saving:0,savingsLog:[],goalPeriods:[]}:{...data,projectName:"",tasks:[]});close()}}/></>
}

function validStep(value:string){
 return /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value)&&Number.isSafeInteger(Number(value.replace(/,/g,"")))&&Number(value.replace(/,/g,""))>0
}
function Counter({goal,patch}:{goal:Extra;patch:(e:Extra)=>void}){
 const total=goal.target||1,amount=goal.amount||0,left=Math.max(0,total-amount)
 const step=Number.isSafeInteger(goal.step)&&goal.step!>0?goal.step!:1
 const [draft,edit]=useState<string|null>(null)
 const [undo,remember]=useState<{before:number;after:number}|null>(null)
 const fmt=(v:number)=>v.toLocaleString()
 const move=(next:number)=>{
   remember({before:amount,after:next})
   patch({...goal,amount:next,done:next>=total})
 }
 return <section className="goalCounter">
 <div className="line"><strong aria-live="polite" aria-label={fmt(left)+" left"}><Roll value={fmt(left)}/> left</strong><b>{ratio(amount,total)}%</b></div>
 <Meter value={ratio(amount,total)}/>
 <p>{fmt(amount)} of {fmt(total)} completed{!left?" · Goal reached":""}</p>
 <div className="twin"><button disabled={!amount||draft!==null} aria-label={"Subtract "+fmt(Math.min(amount,step))} onClick={()=>move(Math.max(0,amount-step))}>− {fmt(amount?Math.min(amount,step):step)}</button>
 <button disabled={!left||draft!==null} aria-label={"Add "+fmt(Math.min(step,left))} onClick={()=>move(amount+Math.min(step,left))}>+ {fmt(left?Math.min(step,left):step)}</button></div>
 {draft===null?<div className="line"><button className="linkish" onClick={()=>edit(String(step))}>Change step · {fmt(step)}</button>
 {undo&&undo.after===amount&&<button className="linkish" onClick={()=>{patch({...goal,amount:undo.before,done:undo.before>=total});remember(null)}}>Undo</button>}</div>:<>
 <label>Step per tap<input className="field" inputMode="numeric" value={draft} onChange={e=>edit(e.target.value)}/></label>
 {!validStep(draft)&&<p role="alert">Enter a positive whole number.</p>}
 <div className="twin"><button onClick={()=>edit(null)}>Cancel</button><button disabled={!validStep(draft)} onClick={()=>{patch({...goal,step:Number(draft.replace(/,/g,""))});edit(null)}}>Save step</button></div></>}
 </section>
}
type Entry=PaceData["savingsLog"][number]
function Ledger({balance,target,history,update,goal}:{goal?:Extra;balance:number;target:number;history:Entry[];update:(balance:number,entries:Entry[])=>void}){
 const [input,setInput]=useState("")
 const [error,setError]=useState("")
 
 const pct=ratio(balance,target)
 const locked=!!(goal?.startDate&&goal.endDate&&(dateInput()<goal.startDate||dateInput()>goal.endDate))
 function record(sign:number){
   if(locked)return
   const n=Number(input.replace(/,/g,""))
   if(!/^\d+$|^\d{1,3}(,\d{3})+$/.test(input)||n<=0||!Number.isSafeInteger(n)||!Number.isSafeInteger(balance+sign*n))return setError("Enter a positive whole number of shillings.")
   if(sign<0&&n>balance)return setError("You can withdraw up to "+money(balance)+".")
   const total=balance+sign*n
   update(total,[{id:crypto.randomUUID(),at:Date.now(),delta:sign*n,total},...history].slice(0,200))
   setError("");setInput("")
 }
 return <div className="ledger">
 <div className="line" aria-live="polite"><strong className="text-2xl"><Roll value={money(balance)}/></strong><b><Roll value={pct}/>%</b></div>
 <Meter value={pct}/>
 <p className="my-3 text-sm" aria-live="polite"><strong>{balance>=target?"Goal reached":money(target-balance)+" left"}</strong> · Goal {money(target)}</p>
 {goal&&<div className="mb-4 text-sm"><b>{goalTime(goal)}</b>{goal.startDate&&<p>{goal.startDate} – {goal.endDate}</p>}
 {!!goal.closed?.length&&<details><summary>Past periods</summary>{[...goal.closed].reverse().map(c=><p key={c.end}>{c.end} · {money(c.amount)} of {money(c.target)} · {c.amount>=c.target?"Met":"Not met"}</p>)}</details>}</div>}
 <label className="block text-sm">Amount (KSh)<input className="field mt-2" inputMode="numeric" value={input} placeholder="0" onChange={e=>{setInput(e.target.value);setError("")}}/></label>
 {error&&<p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
 <div className="mt-3 grid grid-cols-2 gap-2"><Button disabled={locked} onClick={()=>record(1)}>Add money</Button><Button variant="secondary" disabled={locked||balance<=0} onClick={()=>record(-1)}>Withdraw</Button></div>
 <h3 className="mt-5 font-medium">Transactions</h3>
 {!history.length&&<p className="text-sm text-muted-foreground">No transactions yet</p>}
 <Pages items={history} label="transactions">{page=>page.map(t=><div className="line border-b border-border py-3 text-sm" key={t.id}>
 <span>{t.delta>0?"Added":"Withdrew"} {money(Math.abs(t.delta))}<small className="block text-muted-foreground">{new Date(t.at).toLocaleString()}</small></span>
 <span>{money(t.total)}</span></div>)}</Pages>

 </div>
}

function Updates({data}:{data:PaceData}){
 const [message,setMessage]=useState("")
 const [busy,setBusy]=useState(false)
 const [available,setAvailable]=useState("")
 const mobile=import.meta.env.VITE_PACE_ANDROID==="true"
 const current=import.meta.env.VITE_PACE_VERSION||"1.4.0"
 async function check(){
  setAvailable("")
  if(!navigator.onLine){setMessage("Offline. Connect to check for updates.");return}
  setBusy(true)
  try{
   const response=await fetch("https://api.github.com/repos/marlonbino/pace/releases/latest",{credentials:"omit",cache:"no-store",signal:AbortSignal.timeout(12000)})
   if(!response.ok)throw Error()
   const result=await response.json()
   const tag=String(result.tag_name)
   if(!/^v\d+\.\d+\.\d+$/.test(tag)||result.draft||result.prerelease||!result.assets?.some((a:{name:string})=>a.name==="Pace.apk"))throw Error()
   const next=tag.slice(1).split(".").map(Number)
   const old=current.split(".").map(Number)
   const changed=next.findIndex((v,i)=>v!==old[i])
   if(changed!==-1&&next[changed]>old[changed]){
     setMessage("Pace "+tag.slice(1)+" is available.")
     setAvailable(tag)
   }else{
     setMessage(mobile?"You’re up to date.":"Latest Android version · "+tag.slice(1))
     if(!mobile)setAvailable(tag)
   }
  }catch{setMessage("Couldn’t check right now. Try again when online.")}
  finally{setBusy(false)}
 }
 return <section className="my-6">
 <div className="line"><h2 className="font-medium">Pace {mobile?"Android":"Web"}</h2><span className="text-sm">{current}</span></div>
 <Button variant="secondary" className="mt-3 w-full" disabled={busy} onClick={check}>{busy?"Checking…":"Check for updates"}</Button>
 <p role="status" className="my-2 text-sm">{message}</p>
 {available&&<a className="block rounded-xl bg-foreground py-3 text-center text-background" href={"https://github.com/marlonbino/pace/releases/download/"+available+"/Pace.apk"} target="_blank" rel="noopener noreferrer">{mobile?"Download update":"Download Android app"}</a>}

 </section>
}
