import {Pages} from "./pages"
import {useEffect,useState,useRef,type ReactNode} from "react"
import {BellRing,Moon,Monitor,Sun,Files,ArrowDownToLine,Upload,Check,Clock3,ChartNoAxesCombined,UserRound,ChevronRight} from "lucide-react"
import {money,armPace,dateInput,parsePace,weekBars,withClock,type PaceData,type PaceEvent} from "@/lib/pace"
import {Depth,Roll,Face,Fan,ink,Decode} from "./interactions"
import {fileProof,AccountPanel,type useCloud} from "./cloud"

type Space={data:PaceData;commit:(d:PaceData)=>void}
function timestamp(v:PaceEvent){
 return new Date(v.at).toLocaleString(undefined,{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})
}
export function answer({data,commit}:Space,v:PaceEvent,kind:"kept"|"missed"){
 commit(withClock({...data,events:data.events.map(x=>x.id===v.id?{...x,kind,reviewed:true}:x),
 extras:data.extras.map(e=>e.type==="once"&&v.id==="x:"+e.id+":"+e.dueAt?{...e,done:kind==="kept"}:e)}))
}
export function Review(props:Space&{only?:string;matches?:(v:PaceEvent)=>boolean}){

 const [bulk,mode]=useState(false),[selected,choose]=useState<string[]>([])
 const [decision,ask]=useState<"kept"|"missed"|null>(null)
 const items=props.data.events.filter(v=>v.kind==="pending"&&(!props.matches||props.matches(v))&&(!props.only||props.only===v.id)).sort((a,b)=>b.at-a.at)
 const ids=new Set(items.filter(v=>selected.includes(v.id)).map(v=>v.id))
 function clear(){choose([]);mode(false);ask(null)}
 function apply(){
  if(!decision||!ids.size)return
  const d=props.data
  props.commit(withClock({...d,events:d.events.map(e=>ids.has(e.id)?{...e,kind:decision,reviewed:true}:e),
   extras:d.extras.map(e=>e.type==="once"&&ids.has("x:"+e.id+":"+e.dueAt)?{...e,done:decision==="kept"}:e)}))
  clear()
 }
 if(!items.length)return null
 return <section className="pane review">
 <div className="pair"><h2>Needs review</h2><b>{items.length}</b></div>
 <p>Only your answer counts toward your results.</p>
 {items.length>1&&<button className="linkish py-2" onClick={()=>{clear();mode(!bulk)}}>{bulk?"Cancel selection":"Select several"}</button>}
 <Pages label="review" items={items}>{page=>bulk?<><div className="pickList">{page.map(v=><label className="entry" key={v.id}><span className="pair"><span>{v.name} · {timestamp(v)}</span><input type="checkbox" checked={ids.has(v.id)} onChange={()=>{ask(null);choose(ids.has(v.id)?selected.filter(k=>k!==v.id):[...selected,v.id])}}/></span></label>)}</div>
  {decision?<div className="twin"><button onClick={apply}>Confirm {ids.size} {decision==="kept"?"done":"missed"}</button><button onClick={()=>ask(null)}>Back</button></div>:<div className="twin"><button disabled={!ids.size} onClick={()=>ask("kept")}>Done ({ids.size})</button><button disabled={!ids.size} onClick={()=>ask("missed")}>Missed ({ids.size})</button></div>}</>:<>
 {page.map(v=><div className="answerLine" key={v.id}><div><strong>{v.name}</strong><small>{timestamp(v)}</small></div>
 <button onClick={()=>answer(props,v,"kept")}>Done</button><button onClick={()=>answer(props,v,"missed")}>Missed</button></div>)}</>}</Pages>





 </section>
}
function stats(rows:PaceEvent[]){
 const kept=rows.filter(v=>v.kind==="kept").length
 const missed=rows.filter(v=>v.kind==="missed").length
 const skipped=rows.filter(v=>v.kind==="skipped").length
 const total=kept+missed+skipped
 return {kept,missed,skipped,total,rate:total?Math.floor(kept*100/total):null}
}
function TargetProgress({data}:Space){
 const [type,pick]=useState("all")
 const goals=[...data.extras.filter(e=>e.type==="goal"||e.type==="project"),...(data.tasks.length?[{id:"legacy1",name:data.projectName,type:"project",list:data.tasks,done:false} as const]:[]),...(data.savingName?[{id:"legacy2",name:data.savingName,type:"goal",amount:data.saving,target:data.savingTarget,goalKind:"money",done:false} as const]:[])]
 if(!goals.length)return null
 return <section className="pane"><div className="pair"><h2>Targets today</h2><select aria-label="Target type" value={type} onChange={e=>pick(e.target.value)}><option value="all">All types</option><option value="project">Projects</option><option value="goal">Goals</option></select></div>
 <Pages key={type} label="target progress" items={goals.filter(g=>type==="all"||g.type===type)}>{page=>page.map(g=>{
 const list="list" in g?g.list:undefined
 const amount=list?list.filter(t=>t.done).length:"amount" in g?g.amount??(g.done?1:0):g.done?1:0
 const total=list?list.length:"target" in g?g.target||1:1
 const cash="goalKind" in g&&g.goalKind==="money"
 const units=(n:number)=>cash?money(n):String(n)
 const end="endDate" in g?g.endDate:undefined
 const left=end?Math.round((Date.parse(end)-Date.parse(dateInput()))/86400000)+1:0
 return <div className="entry" key={g.id}><div className="pair"><strong>{g.name}</strong><b>{total?Math.min(amount<total?99.9:Infinity,Math.round(1000*amount/total)/10)+"%":"—"}</b></div>
 <progress value={Math.min(total,amount)} max={total||1}/><p>{units(amount)} of {units(total)}{list?" milestones":""} · {amount>=total?"Reached":end&&left<=0?"Period ended":units(total-amount)+" left"}</p>
 {cash&&left>0&&total>amount&&<p>{units(Math.ceil((total-amount)/left))} per day to finish by {end}</p>}</div>
 })}</Pages>
 {!goals.some(g=>type==="all"||g.type===type)&&<p>No matching targets.</p>}
 </section>
}
export function LogRows({rows,data,commit}:Space&{rows:PaceEvent[]}){
 const [editing,edit]=useState("")
 const labels={kept:"Done",pending:"Review",missed:"Missed",skipped:"Skipped",snoozed:"Snoozed"}
 return <>{rows.map(v=>{
  const open=editing===v.id
  const date=new Date(v.at)
  const when=date.toLocaleDateString(undefined,{day:"numeric",month:"short"})+" · "+date.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit",hour12:data.hour12})
  const change=(kind:"kept"|"missed")=>{answer({data,commit},v,kind);edit("")}
  return <div key={v.id} className="entry logItem">
   <div className="logLine"><time dateTime={date.toISOString()}>{when}</time><strong title={v.name}>{v.name}</strong>
   <span data-result={v.kind}>{labels[v.kind]}</span>
   <button aria-expanded={open} aria-label={"Manage "+v.name+" "+when} onClick={()=>edit(open?"":v.id)}>{open?"Close":"Manage"}</button></div>
   {open&&<div className="logEdit"><strong>{v.name}</strong><p>{date.toLocaleString()} · {labels[v.kind]}</p>
   {v.kind==="snoozed"?<p>A snooze records a delay. The reminder has its own check-in.</p>:<div className="twin"><button disabled={v.kind==="kept"} onClick={()=>change("kept")}>Done</button><button disabled={v.kind==="missed"} onClick={()=>change("missed")}>Missed</button></div>}</div>}
  </div>
 })}</>
}

export function Insights(props:Space&{create:()=>void}){
 const {data}=props
 const today=dateInput()
 const [preset,set]=useState(7),[name,select]=useState(""),[filter,view]=useState("")
 const [end,until]=useState(today),[from,since]=useState("")
 const [part,time]=useState(""),[lo,lower]=useState("07:00"),[hi,upper]=useState("19:00")
 const last=new Date(end+"T12:00:00")
 const start=new Date(last)
 start.setDate(last.getDate()-preset+1)
 const first=from||dateInput(start)
 const days=1+Math.round((Date.parse(end)-Date.parse(first))/86400000)
 start.setTime(+new Date(first+"T00:00:00"))
 const prior=new Date(start);prior.setDate(start.getDate()-days)
 last.setHours(23,59,59,999)
 const period=[first,end,part,lo,hi,name].join("|")
 const overnight=part==="custom"&&lo>hi
 const range=(v:PaceEvent)=>{
  if(name&&v.name!==name)return false
  if(!part)return true
  const at=new Date(v.at)
  if(part!=="custom")return Math.floor(at.getHours()/6)===Number(part)
  const clock=String(at.getHours()).padStart(2,"0")+":"+String(at.getMinutes()).padStart(2,"0")
  return overnight?clock>=lo||clock<=hi:clock>=lo&&clock<=hi
 }
 const history=data.events.filter(e=>e.at>=+prior&&e.at<=+last&&range(e))
 const rows=history.filter(e=>e.at>=+start).sort((a,b)=>b.at-a.at)
 const current=stats(rows),before=stats(history.filter(e=>e.at<+start))
 const {rate,kept,missed,skipped,total}=current
 const diff=rate!==null&&before.rate!==null?rate-before.rate:null
 const bars=weekBars(rows,+last,data.timeZone,days)
 const max=Math.max(1,...bars.map(d=>d.v))
 const stride=Math.max(1,Math.ceil(days/90))
 const chart=Array.from({length:Math.ceil(days/stride)},(_,i)=>{
   const group=bars.slice(i*stride,(i+1)*stride)
   return {id:group[0].id+(stride===1?"":" – "+group[group.length-1].id),v:group.reduce((sum,b)=>sum+b.v,0)}
 })
 const high=Math.max(1,...chart.map(b=>b.v))
 const active=bars.filter(d=>d.v).length
 const byName=new Map<string,PaceEvent[]>()
 for(const e of rows){const list=byName.get(e.name)||[];list.push(e);byName.set(e.name,list)}
 const groups=Array.from(byName,([key,list])=>({key,...stats(list)})).sort((a,b)=>b.missed-a.missed||b.total-a.total)
 const visible=rows.filter(v=>!filter||v.kind===filter)
 const short=(d:Date)=>d.toLocaleDateString(undefined,{day:"numeric",month:"short",...(start.getFullYear()!==last.getFullYear()?{year:"numeric"}:{})})
 const reset=()=>{select("");view("");time("");lower("07:00");upper("19:00");until(today);since("");set(7)}
 return <div className="studio">
 <div className="pair"><h1><Decode text="Insights"/></h1><button className="linkish" onClick={reset}>Reset filters</button></div>
 <div className="seg periods">{[5,7,14,30,90].map(n=><button key={n} aria-pressed={!from&&preset===n} onClick={()=>{set(n);since("");until(today)}}>{n} days</button>)}</div>
 <div className="rangeBox">
 <div className="twin"><label>Start date<input type="date" className="field" value={first} min="2000-01-01" max={end} onChange={e=>{if(e.target.value&&e.target.validity.valid)since(e.target.value)}}/></label>
 <label>End date<input type="date" className="field" value={end} min="2000-01-01" max={today} onChange={e=>{const v=e.target.value;if(v&&e.target.validity.valid){if(from&&v<from)since(v);until(v)}}}/></label></div>
 <div className="twin"><label>Reminder<select className="field" value={name} onChange={e=>select(e.target.value)}><option value="">All reminders</option>{[...new Set(data.events.map(e=>e.name).concat(data.routines.map(r=>r.name)))].sort().map(n=><option key={n}>{n}</option>)}</select></label>
 <label>Time of day<select className="field" aria-label="Time of day" value={part} onChange={e=>time(e.target.value)}><option value="">All times</option><option value="custom">Custom hours</option><option value="0">00:00 – 05:59</option><option value="1">06:00 – 11:59</option><option value="2">12:00 – 17:59</option><option value="3">18:00 – 23:59</option></select></label></div>
 {part==="custom"&&<><div className="twin"><label>From time<input type="time" className="field" value={lo} onChange={e=>{if(e.target.value)lower(e.target.value)}}/></label><label>Until time<input type="time" className="field" value={hi} onChange={e=>{if(e.target.value)upper(e.target.value)}}/></label></div>
 <small>{overnight?"Each selected date · midnight to "+hi+" and "+lo+" to midnight":"Each selected date · "+lo+" to "+hi+" inclusive"}</small></>}
 </div>
 <Review key={period} {...props} matches={v=>v.at>=+start&&v.at<=+last&&range(v)}/>




























 <section className="pane score">
 <div className="pair"><div><small>{short(start)} – {short(last)}</small><h2>Follow-through</h2>
 <p>{diff===null?total?"No earlier results to compare":"Check in to see your first result":(diff>0?"+":"")+diff+" pts vs prior "+days+" days"}</p></div>
 <div className="dial" style={{background:"conic-gradient(var(--sage) "+(rate||0)+"%,var(--muted) 0)"}}><strong>{rate===null?"—":<><Roll value={rate}/>%</>}</strong></div></div>
 <div className="numbers">{[["Done",kept],["Missed",missed],["Skipped",skipped]].map(([k,v],i)=><button key={k} disabled={!rows.length} aria-label={"Show "+k} onClick={()=>{view(["kept","missed","skipped"][i]);requestAnimationFrame(()=>document.getElementById("results")?.scrollIntoView({block:"start"}))}}><strong>{v}</strong>{k} ›</button>)}</div>
 <p>{total} answered · {rows.filter(v=>v.kind==="pending").length} awaiting review</p>
 <p>Done ÷ answered. Snoozes and unanswered alerts stay out.</p>
 </section>
 {!rows.length&&<section className="pane"><h2>{data.events.length?"No activity matches":"Your first check-in"}</h2><p>{data.events.length?"Choose a different period or reset your filters.":data.routines.length?"Answer a reminder from Today to start comparing your results.":"Create a reminder, then record whether you did it. Your daily pattern will appear here."}</p><button className="chip" onClick={props.create}>Create target</button></section>}
 <TargetProgress {...props}/>
 {(rows.length>0||data.routines.length>0)&&<section className="pane"><div className="pair"><h2>Daily activity</h2><small>{active} of {days} days</small></div>
 <p>{active?"Most done in a day · "+max+" on "+short(new Date(bars.find(d=>d.v===max)!.id+"T12:00")):"No completions in this period."}</p>
 {active>0&&<div className="spark" style={{gap:days>60?0:undefined}}>{chart.map(b=><i key={b.id} title={b.id+" · "+b.v} style={{height:Math.max(4,100*b.v/high)+"%",opacity:b.v?1:.21}}/>)}</div>}
 {stride>1&&<small>Bars group up to {stride} days each.</small>}
 <Depth key={days+end+name} days={bars}/>
 </section>}
 {!!rows.length&&<><section className="pane"><h2>By reminder</h2>
 <p>{groups[0]?.missed?groups[0].key+" had "+groups[0].missed+" missed. Check whether its time still works for you.":"Compare completed and answered reminders."}</p>
 {!groups.length&&<p>Results appear here after your first check-in.</p>}
 <Pages key={period} label="reminders" items={groups}>{page=>page.map(g=><button key={g.key} className="entry reminderLine" aria-pressed={name===g.key} onClick={()=>select(name?"":g.key)}><strong title={g.key}>{g.key}</strong><small>{g.kept}/{g.total} done · {g.rate===null?"—":g.rate+"%"}</small></button>)}</Pages></section>
 <section className="pane" id="results"><div className="pair"><h2>Activity log</h2><select aria-label="Result" value={filter} onChange={e=>view(e.target.value)}><option value="">All results</option>{["kept","missed","skipped","pending","snoozed"].map(k=><option key={k} value={k}>{k==="kept"?"Done":k==="pending"?"Needs review":k}</option>)}</select></div>
 {!visible.length&&<p>No matching activity.</p>}
 <Pages key={period+":"+filter} label="activity" items={visible}>{page=><LogRows {...props} rows={page}/>}</Pages></section></>}


 </div>
}

type Device={
 save:(opts:{name:string,text:string})=>Promise<void>
 read:()=>Promise<{text:string}>
 status:(opts:{seconds:number})=>Promise<{state:string;exact?:boolean;next?:number}>
 exact:()=>Promise<void>
 settings:()=>Promise<void>
}
function native(){return (window as Window&{paceDevice?:Device}).paceDevice}
async function checksum(value:string){
 const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("")
}
function deviceId(){
 const key="pace.export.source"
 const id=localStorage.getItem(key)||crypto.randomUUID()
 localStorage.setItem(key,id)
 return id
}
function FilesPanel({data,commit,owner}:Space&{owner:string}){
 const input=useRef<HTMLInputElement>(null)
 const [preview,show]=useState<PaceData|null>(null),[message,tell]=useState("")
 async function save(){
  try{
   const source=owner==="guest"?"device:"+deviceId():"account:"+await checksum("pace-owner:"+owner)
   const envelope={schema:4,version:"1.4.0",id:crypto.randomUUID(),source,exportedAt:new Date().toISOString(),data}
   const digest=await checksum(JSON.stringify(envelope))
   const proof=owner!=="guest"&&navigator.onLine?await fileProof(owner,digest).catch(()=>null):null
   const text=JSON.stringify({...envelope,digest,mac:proof?.mac})
   const name="Pace-"+dateInput()+"-"+envelope.id.slice(0,8)+".json"
   const label=proof?.mac?"Account verified":"Local copy · no account proof"
   if(native()){await native()!.save({name,text});tell(label+" · "+name);return}
   const a=document.createElement("a")
   a.href=URL.createObjectURL(new Blob([text],{type:"application/json"}))
   a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   tell(label+" · "+name)
  }catch{tell("Export cancelled or unavailable. Check storage and try again.")}
 }
 async function read(file?:File){
  show(null)
  try{
   if(file&&file.size>12000000)throw Error()
   const obj=JSON.parse(file?await file.text():(await native()!.read()).text)
   let identity="Older file · ownership unverified. Only restore files you trust."
   if(obj.schema===4){
    const {digest,mac,...contents}=obj
    if(!obj.id||typeof obj.source!=="string"||!Number.isFinite(Date.parse(obj.exportedAt))||await checksum(JSON.stringify(contents))!==digest)return tell("File changed or incomplete. Nothing imported.")
    const ref=" · "+new Date(obj.exportedAt).toLocaleString()+" · "+String(obj.id).slice(0,8)
    if(obj.source.startsWith("account:")){
     if(owner==="guest"||obj.source!=="account:"+await checksum("pace-owner:"+owner))return tell("Sign in to the account that exported this file.")
     if(mac!==undefined){
      if(!navigator.onLine)return tell("Connect once to verify this signed file. Your workspace still works offline.")
      try{await fileProof(owner,digest,mac)}catch{return tell("Account verification failed. Check your connection, account and file.")}
      identity="Verified for your account"+ref
     }else identity="Offline copy · matching account label only, ownership unverified"+ref
    }else if(obj.source.startsWith("device:")&&mac===undefined){
     identity=(obj.source==="device:"+deviceId()?"This device label":"Another device")+" · ownership unverified"+ref
    }else throw Error()
   }
   const body:PaceData=obj.schema===undefined?obj:[2,3,4].includes(obj.schema)?obj.data:null
   if(!body||typeof body.activityName!=="string"||![body.extras,body.events,body.routines].every(Array.isArray))throw Error()
   const d=armPace({...parsePace(body),onboarded:true,live:true,timeZone:"local"})
   for(const key of ["events","extras","routines","tasks","savingsLog"] as const){
    if(d[key].length!==(body[key]?.length??0))throw Error()
   }
   if(d.events.some(e=>!Number.isFinite(+new Date(e.at)))||d.extras.some(e=>e.transactions&&!Array.isArray(e.transactions)))throw Error()
   show(d);tell(identity)
  }catch{tell("Nothing imported. Choose a valid Pace JSON file up to 12 MB.")}
 }
 const recovery="pace.file.undo."+owner
 const [undo,allow]=useState(false)
 function restore(d:PaceData){
  try{
   localStorage.setItem(recovery,JSON.stringify(data))
   commit(d);allow(true);show(null);tell("Restored on this device.")
  }catch{tell("Could not save a recovery copy. Check free space.")}
 }
 return <section className="pane"><h2><Files/>File backups</h2>
 <p>Files include your photo, settings and activity. Keep them private. Signed-in online exports can be verified against your account. Offline copies have no ownership proof.</p>
 <div className="twin"><button onClick={save}><ArrowDownToLine size={16}/>Export backup</button><button onClick={()=>native()?void read():input.current?.click()}><Upload size={16}/>Import backup</button></div>
 <input hidden type="file" ref={input} accept=".json,application/json" onChange={e=>{const file=e.target.files?.[0];if(file)void read(file);e.target.value=""}}/>
 <p role="status">{message}</p>
 {preview&&<div className="entry"><strong>Replace this workspace?</strong><p>{preview.displayName} · {preview.routines.length} routines · {preview.extras.length} targets · {preview.events.length} events. {owner!=="guest"&&"This will sync to your account."}</p>
 <div className="twin"><button onClick={()=>restore(preview)}>Confirm import</button><button onClick={()=>show(null)}>Cancel</button></div></div>}

 {undo&&<button className="linkish" onClick={()=>{const old=localStorage.getItem(recovery);if(old){commit(JSON.parse(old));allow(false);tell("Import undone.")}}}>Undo import</button>}
 </section>
}
type Switches={enable:()=>void;alerts:boolean;toggleAlerts:(on:boolean)=>void}
function Alerts({data,commit,enable,alerts,toggleAlerts}:Space&Switches){
 const [schedule,showSchedule]=useState<{exact?:boolean;next?:number}>({})
 const [status,set]=useState("checking"),[note,tell]=useState("")
 const mobile=import.meta.env.VITE_PACE_ANDROID==="true"
 const seconds=data.soundSeconds??15,delay=data.testDelay??5,quiet=data.quietStart!==data.quietEnd
 useEffect(()=>{
  let live=true
  const check=async()=>{
   try{
    const device=await native()?.status({seconds})
    if(live&&device)showSchedule(device)
    const state=device?device.state:typeof Notification==="undefined"?"unavailable":Notification.permission
    if(live)set(state)
   }catch{if(live)set("unknown")}
  }
  const test=(e:Event)=>tell((e as CustomEvent).detail)
  check();window.addEventListener("pace-tested",test)
  const events=["visibilitychange","focus","pace-status"]
  events.forEach(e=>window.addEventListener(e,check))
  return()=>{live=false;events.forEach(e=>window.removeEventListener(e,check));window.removeEventListener("pace-tested",test)}
 },[seconds])
 const ok=alerts&&status==="granted"
 return <section className="pane"><div className="pair"><h2><BellRing/>Alerts</h2><b role="status">{!alerts?"Off":ok?"On":status==="denied"?"Blocked":status==="default"?"Off":status}</b></div>
 <label className="pair">Reminders on this device<input type="checkbox" role="switch" checked={alerts} onChange={e=>{tell("");toggleAlerts(e.target.checked)}}/></label>
 <p>{!alerts?"Off here. Your schedule and check-in history stay intact.":ok?mobile?"Android controls notification volume and Do Not Disturb. Silent routines stay silent.":"Browser alerts are allowed while Pace is running.":status==="denied"?"Allow notifications in your device or browser settings.":"You can always review reminders in Pace."}</p>
 {alerts&&status==="default"&&<button className="chip" onClick={()=>{if(mobile)enable();else Notification.requestPermission().then(set)}}>Allow notifications</button>}
 {mobile&&<>
 {ok&&<><p>{schedule.next?"Next alert · "+new Date(schedule.next).toLocaleString():"No audible alerts queued in the next 40 days."}</p>
 {schedule.exact===false&&<><p>Android may delay reminders. Allow precise alarms for better timing.</p><button className="chip" onClick={()=>native()?.exact().catch(()=>tell("Open Alarms & reminders in Android settings."))}>Alarms &amp; reminders</button></>}</>}
 <label>Sound length · {seconds} s<input type="range" min="1" max="30" value={seconds} onChange={e=>commit({...data,soundSeconds:+e.target.value})}/></label>
 <label>Test after · {delay} s<input type="range" min="1" max="120" value={delay} onChange={e=>commit({...data,testDelay:+e.target.value})}/></label>
 <div className="twin"><button disabled={!ok} onClick={()=>window.dispatchEvent(new CustomEvent("pace-test",{detail:{seconds,delay}}))}>Test sound</button><button onClick={()=>native()?.settings()}>Android settings</button></div>
 <p role="status">{note}</p></>}
 <div className="entry"><div className="pair"><h2><Moon/>Quiet hours</h2><input aria-label="Quiet hours" role="switch" type="checkbox" checked={quiet} onChange={()=>commit({...data,quietStart:quiet?0:1320,quietEnd:quiet?0:420})}/></div>
 {quiet?<><div className="twin">{(["quietStart","quietEnd"] as const).map(k=><label key={k}>{k==="quietStart"?"From":"Until"}<input className="field" type="time" value={String(Math.floor(data[k]/60)).padStart(2,"0")+":"+String(data[k]%60).padStart(2,"0")} onChange={e=>{if(e.target.value)commit({...data,[k]:e.target.valueAsNumber/60000})}}/></label>)}</div>
 <p>{data.quietStart>data.quietEnd?"Ends the following day. ":""}Reminders still appear in review.</p>
 <label className="pair">Allow high priority<input type="checkbox" checked={!data.muteHigh} onChange={()=>commit({...data,muteHigh:!data.muteHigh})}/></label></>:<p>Off · alerts can arrive at any hour.</p>}</div>
 </section>
}
export function Profile(props:Space&{cloud:ReturnType<typeof useCloud>;updates:ReactNode}&Switches){
 const {data,commit,cloud}=props
 const [edit,open]=useState(false),[name,rename]=useState(""),[avatar,choose]=useState<number|undefined>()
 const [login,expand]=useState(false)
 const [photo,setPhoto]=useState<string>(),[error,report]=useState(""),[loading,busy]=useState(false)
 const shown=edit?photo:data.photo
 const fileRef=useRef<HTMLInputElement>(null)
 async function upload(file:File){
  report("")
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>8*1024*1024){report("Choose a JPG, PNG or WebP up to 8 MB.");return}
  busy(true)
  try{
   const image=await createImageBitmap(file)
   try{
    const edge=Math.min(image.width,image.height)
    if(edge<64||image.width*image.height>50000000)throw Error()
    const canvas=document.createElement("canvas")
    canvas.width=canvas.height=240
    const ctx=canvas.getContext("2d")!
    ctx.fillStyle="#ffffff";ctx.fillRect(0,0,240,240)
    ctx.drawImage(image,(image.width-edge)/2,(image.height-edge)/2,edge,edge,0,0,240,240)
    const src=canvas.toDataURL("image/jpeg",.84)
    if(src.length>140000)throw Error()
    setPhoto(src);choose(undefined)
   }finally{image.close()}
  }catch{report("Use a readable image at least 64 pixels wide and tall, up to 50 megapixels.")}
  finally{busy(false)}
 }
 const n=edit?avatar:data.avatar
 const title=data.displayName==="there"?"Your profile":data.displayName
 return <div className="studio">
 <div className="pair"><h1>Profile</h1>{cloud.account&&<button className="chip" disabled={cloud.busy} onClick={cloud.logout}>Sign out</button>}</div>
 <section className={edit?"pane":"pane identity"}>
 <div className="pair"><div className="portrait">{shown?<img alt="Profile photo" className="profilePic" src={shown}/>:n===undefined?(name.trim()&&edit?name.trim()[0].toUpperCase():!edit&&data.displayName!=="there"?data.displayName[0].toUpperCase():<UserRound size={30}/>):<Face n={n}/>}</div><div style={{flex:1,minWidth:0}}><h2>{edit?name||"Preview":title}</h2><p>{cloud.account?.email||"On this device"}</p></div>
 {!edit&&<button className="linkish" onClick={()=>{open(true);rename(title==="Your profile"?"":title);choose(data.avatar);setPhoto(data.photo);report("")}}>Edit profile</button>}</div>
 {edit&&<><label>Name<input className="field" autoComplete="nickname" maxLength={40} value={name} onChange={e=>rename(e.target.value)}/></label>
 <div className="twin"><button disabled={loading} onClick={()=>fileRef.current?.click()}>{loading?"Processing…":photo?"Change photo":"Choose photo"}</button>
 {photo&&<button onClick={()=>setPhoto(undefined)}>Remove photo</button>}</div>
 <input hidden ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void upload(file)}}/>
 <p>Square crop · JPG, PNG or WebP up to 8 MB. Saved photos are included in sync and file backups.</p>
 {error&&<p role="alert">{error}</p>}
 {!loading&&<Fan selected={avatar} choose={n=>{setPhoto(undefined);choose(n);report("")}}/>}<div className="twin"><button disabled={loading} onClick={()=>{commit({...data,displayName:name.trim()||"there",avatar,photo});open(false)}}>Save profile</button><button disabled={loading} onClick={()=>open(false)}>Cancel</button></div></>}
 </section>
 <section className="pane sync">{!cloud.account&&<button aria-label={login?"Close sign-in":"Sign in or create account"} aria-expanded={login} className="pair" style={{width:"100%",textAlign:"left"}} onClick={()=>expand(!login)}><div><strong>{login?"Close sign-in":"Sign in or create account"}</strong><p>Sync across devices · optional</p></div><ChevronRight style={{transform:login?"rotate(90deg)":""}}/></button>}
 {(cloud.account||login)&&<AccountPanel cloud={cloud}/>}</section>
 <section className="pane"><h2><Monitor/>Appearance</h2>
 <div className="seg">{(["system","light","dark"] as const).map((theme,i)=><button key={theme} aria-pressed={theme===data.theme} onClick={e=>ink(e,()=>commit({...data,theme}))}>{["System","Light","Dark"][i]}</button>)}</div>

 <label className="pair">24-hour clock<input type="checkbox" checked={!data.hour12} onChange={()=>commit({...data,hour12:!data.hour12})}/></label>
 </section>
 <Alerts {...props}/><FilesPanel {...props} owner={cloud.account?.id||"guest"}/>
 <section className="pane">{props.updates}</section>
 </div>
}
