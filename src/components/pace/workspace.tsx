import {useEffect,useState,useRef,type ReactNode} from "react"
import {BellRing,Moon,Monitor,Sun,Files,ArrowDownToLine,Upload,Check,Clock3,ChartNoAxesCombined,UserRound,ChevronRight} from "lucide-react"
import {money,armPace,dateInput,parsePace,weekBars,withClock,type PaceData,type PaceEvent} from "@/lib/pace"
import {Depth,Roll,Face,Fan,ink,Decode} from "./interactions"
import {AccountPanel,type useCloud} from "./cloud"

type Space={data:PaceData;commit:(d:PaceData)=>void}
function timestamp(v:PaceEvent){
 return new Date(v.at).toLocaleString(undefined,{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})
}
export function answer({data,commit}:Space,v:PaceEvent,kind:"kept"|"missed"){
 commit(withClock({...data,events:data.events.map(x=>x.id===v.id?{...x,kind,reviewed:true}:x),
 extras:data.extras.map(e=>e.type==="once"&&v.id==="x:"+e.id+":"+e.dueAt?{...e,done:kind==="kept"}:e)}))
}
export function Review(props:Space&{only?:string;matches?:(v:PaceEvent)=>boolean}){
 const [limit,set]=useState(3)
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
 {bulk?<><div className="pickList">{items.slice(0,Math.max(limit,24)).map(v=><label className="entry" key={v.id}><span className="pair"><span>{v.name} · {timestamp(v)}</span><input type="checkbox" checked={ids.has(v.id)} onChange={()=>{ask(null);choose(ids.has(v.id)?selected.filter(k=>k!==v.id):[...selected,v.id])}}/></span></label>)}</div>
 {items.length>Math.max(limit,24)&&<button className="linkish" onClick={()=>set(Math.max(limit,24)+24)}>Show more</button>}
 {decision?<div className="twin"><button onClick={apply}>Confirm {ids.size} {decision==="kept"?"done":"missed"}</button><button onClick={()=>ask(null)}>Back</button></div>:<div className="twin"><button disabled={!ids.size} onClick={()=>ask("kept")}>Done ({ids.size})</button><button disabled={!ids.size} onClick={()=>ask("missed")}>Missed ({ids.size})</button></div>}</>:<>
 {items.slice(0,limit).map(v=><div className="entry" key={v.id}><strong>{v.name}</strong><p>{timestamp(v)}</p>
 <div className="twin"><button onClick={()=>answer(props,v,"kept")}><Check size={16}/>Done</button><button onClick={()=>answer(props,v,"missed")}>Missed</button></div></div>)}
 {items.length>limit&&<button className="linkish" onClick={()=>set(limit+10)}>Review more</button>}</>}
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
 {goals.filter(g=>type==="all"||g.type===type).map(g=>{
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
 })}
 {!goals.some(g=>type==="all"||g.type===type)&&<p>No matching targets.</p>}
 </section>
}
export function Insights(props:Space&{create:()=>void}){
 const {data}=props
 const [days,set]=useState(7),[name,select]=useState(""),[filter,view]=useState(""),[limit,more]=useState(8)
 
 const [part,time]=useState("")
 const today=dateInput()
 const [end,until]=useState(today)
 const last=new Date((end>today?today:end)+"T12:00:00")
 const start=new Date(last);start.setDate(last.getDate()-days+1);start.setHours(0,0,0,0)
 const prior=new Date(start);prior.setDate(start.getDate()-days)
 last.setHours(23,59,59,999)
 const history=data.events.filter(e=>e.at>=+prior&&e.at<=+last&&(!name||e.name===name)&&(!part||Math.floor(new Date(e.at).getHours()/6)===Number(part)))
 const rows=history.filter(e=>e.at>=+start).sort((a,b)=>b.at-a.at)
 const current=stats(rows),before=stats(history.filter(e=>e.at<+start))
 const {rate,kept,missed,skipped,total}=current
 const diff=rate!==null&&before.rate!==null?rate-before.rate:null
 const bars=weekBars(rows,+last,data.timeZone,days)
 const max=Math.max(1,...bars.map(d=>d.v))
 const active=bars.filter(d=>d.v).length
 const groups=[...new Set(rows.map(v=>v.name))].map(key=>({key,...stats(rows.filter(e=>e.name===key))})).sort((a,b)=>b.missed-a.missed||b.total-a.total)
 const visible=rows.filter(v=>!filter||v.kind===filter)
 const short=(d:Date)=>d.toLocaleDateString(undefined,{day:"numeric",month:"short"})
 return <div className="studio">
 <div className="pair"><h1><Decode text="Insights"/></h1><ChartNoAxesCombined size={26}/></div>
 <Review {...props} matches={v=>v.at>=+start&&v.at<=+last&&(!name||v.name===name)&&(!part||Math.floor(new Date(v.at).getHours()/6)===Number(part))}/>
 <div className="seg">{[7,14,30,90].map(n=><button key={n} aria-pressed={days===n} onClick={()=>set(n)}>{n} days</button>)}</div>
 <div className="twin"><label>Through<input type="date" className="field" value={end} min="2000-01-01" max={today} onChange={e=>{if(e.target.value&&e.target.validity.valid)until(e.target.value)}}/></label>
 <label>Reminder<select className="field" value={name} onChange={e=>select(e.target.value)}><option value="">All reminders</option>{[...new Set(data.events.map(e=>e.name).concat(data.routines.map(r=>r.name)))].map(n=><option key={n}>{n}</option>)}</select></label></div>
 <div className="pair filterline"><select aria-label="Time of day" value={part} onChange={e=>time(e.target.value)}><option value="">All times</option><option value="0">00:00 – 05:59</option><option value="1">06:00 – 11:59</option><option value="2">12:00 – 17:59</option><option value="3">18:00 – 23:59</option></select><button className="linkish" onClick={()=>{select("");view("");time("");until(today);set(7);more(8)}}>Reset filters</button></div>
 <section className="pane score">
 <div className="pair"><div><small>{short(start)} – {short(last)}</small><h2>Follow-through</h2>
 <p>{diff===null?total?"No earlier results to compare":"Check in to see your first result":(diff>0?"+":"")+diff+" pts vs prior "+days+" days"}</p></div>
 <div className="dial" style={{background:"conic-gradient(#66b2ff "+(rate||0)+"%,#ffffff24 0)"}}><strong>{rate===null?"—":<><Roll value={rate}/>%</>}</strong></div></div>
 <div className="numbers">{[["Done",kept],["Missed",missed],["Skipped",skipped]].map(([k,v],i)=><button key={k} disabled={!rows.length} aria-label={"Show "+k} onClick={()=>{view(["kept","missed","skipped"][i]);more(8);requestAnimationFrame(()=>document.getElementById("results")?.scrollIntoView({block:"start"}))}}><strong>{v}</strong>{k} ›</button>)}</div>
 <p>{total} answered · {rows.filter(v=>v.kind==="pending").length} awaiting review</p>
 <p>Done ÷ answered. Snoozes and unanswered alerts stay out.</p>
 </section>
 {!rows.length&&<section className="pane"><h2>{data.events.length?"No activity matches":"Your first check-in"}</h2><p>{data.events.length?"Choose a different period or reset your filters.":data.routines.length?"Answer a reminder from Today to start comparing your results.":"Create a reminder, then record whether you did it. Your daily pattern will appear here."}</p><button className="chip" onClick={props.create}>Create target</button></section>}
 <TargetProgress {...props}/>
 {(rows.length>0||data.routines.length>0)&&<section className="pane"><div className="pair"><h2>Daily activity</h2><small>{active} of {days} days</small></div>
 <p>{active?"Most done in a day · "+max+" on "+short(new Date(bars.find(d=>d.v===max)!.id+"T12:00")):"No completions in this period."}</p>
 {active>0&&<div className="spark">{bars.map(b=><i key={b.id} title={b.id+" · "+b.v} style={{height:Math.max(4,100*b.v/max)+"%",opacity:b.v?1:.21}}/>)}</div>}
 <Depth key={days+end+name} days={bars}/>
 </section>}
 {!!rows.length&&<><section className="pane"><h2>By reminder</h2>
 <p>{groups[0]?.missed?groups[0].key+" had "+groups[0].missed+" missed. Check whether its time still works for you.":"Compare completed and answered reminders."}</p>
 {!groups.length&&<p>Results appear here after your first check-in.</p>}
 {groups.map(g=><button key={g.key} className="entry" onClick={()=>select(name?"":g.key)}><div className="pair"><strong>{g.key}</strong><b>{g.rate===null?"—":g.rate+"%"}</b></div><progress value={g.kept} max={g.total||1}/><p>{g.kept} of {g.total} done · {g.missed} missed · {g.skipped} skipped</p></button>)}</section>
 <section className="pane" id="results"><div className="pair"><h2>Activity log</h2><select aria-label="Result" value={filter} onChange={e=>view(e.target.value)}><option value="">All results</option>{["kept","missed","skipped","pending","snoozed"].map(k=><option key={k} value={k}>{k==="kept"?"Done":k==="pending"?"Needs review":k}</option>)}</select></div>
 {!visible.length&&<p>No matching activity.</p>}
 {visible.slice(0,limit).map(v=><div className="entry" key={v.id}><div className="pair"><strong>{v.name}</strong><b>{v.kind==="kept"?"Done":v.kind==="pending"?"Needs review":v.kind}</b></div><p>{timestamp(v)}</p>
 {v.kind!=="snoozed"&&<details><summary>Change answer</summary><div className="twin"><button onClick={()=>answer(props,v,"kept")}>Done</button><button onClick={()=>answer(props,v,"missed")}>Missed</button></div></details>}</div>)}
 {visible.length>limit&&<button className="linkish" onClick={()=>more(limit+20)}>Show more</button>}</section></>}
 </div>
}

type Device={
 save:(opts:{name:string,text:string})=>Promise<void>
 read:()=>Promise<{text:string}>
 status:(opts:{seconds:number})=>Promise<{state:string}>
 settings:()=>Promise<void>
}
function native(){return (window as Window&{paceDevice?:Device}).paceDevice}
function FilesPanel({data,commit,owner}:Space&{owner:string}){
 const input=useRef<HTMLInputElement>(null)
 const [preview,show]=useState<PaceData|null>(null),[message,tell]=useState("")
 async function save(){
  try{
   const text=JSON.stringify({schema:3,version:"1.1.0",exportedAt:new Date().toISOString(),data})
   const name="Pace-"+dateInput()+"-"+Date.now()+".json"
   if(native()){await native()!.save({name,text});tell("File saved · "+name);return}
   const a=document.createElement("a")
   a.href=URL.createObjectURL(new Blob([text],{type:"application/json"}))
   a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   tell("Download requested · "+name)
  }catch{tell("Export cancelled or unavailable. Check storage and try again.")}
 }
 async function read(file?:File){
  show(null)
  try{
   if(file&&file.size>12000000)throw Error()
   const obj=JSON.parse(file?await file.text():(await native()!.read()).text)
   const body:PaceData=obj.schema===undefined?obj:[2,3].includes(obj.schema)?obj.data:null
   if(!body||typeof body.activityName!=="string"||![body.extras,body.events,body.routines].every(Array.isArray))throw Error()
   const d=armPace({...parsePace(body),onboarded:true,live:true,timeZone:"local"})
   for(const key of ["events","extras","routines","tasks","savingsLog"] as const){
    if(d[key].length!==(body[key]?.length??0))throw Error()
   }
   if(d.events.some(e=>!Number.isFinite(+new Date(e.at)))||d.extras.some(e=>e.transactions&&!Array.isArray(e.transactions)))throw Error()
   show(d);tell("")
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
 <p>Save a private JSON file for offline transfer. Includes your activity and settings, without sign-in details. Store it securely.</p>
 <div className="twin"><button onClick={save}><ArrowDownToLine size={16}/>Export backup</button><button onClick={()=>native()?void read():input.current?.click()}><Upload size={16}/>Import backup</button></div>
 <input hidden type="file" ref={input} accept=".json,application/json" onChange={e=>{const file=e.target.files?.[0];if(file)void read(file);e.target.value=""}}/>
 {preview&&<div className="entry"><strong>Replace this workspace?</strong><p>{preview.displayName} · {preview.routines.length} routines · {preview.extras.length} targets · {preview.events.length} events. {owner!=="guest"&&"This will sync to your account."}</p>
 <div className="twin"><button onClick={()=>restore(preview)}>Confirm import</button><button onClick={()=>show(null)}>Cancel</button></div></div>}
 <p role="status">{message}</p>
 {undo&&<button className="linkish" onClick={()=>{const old=localStorage.getItem(recovery);if(old){commit(JSON.parse(old));allow(false);tell("Import undone.")}}}>Undo import</button>}
 </section>
}
function Alerts({data,commit,enable}:Space&{enable:()=>void}){
 const [status,set]=useState("checking"),[note,tell]=useState("")
 const mobile=import.meta.env.VITE_PACE_ANDROID==="true"
 const seconds=data.soundSeconds??15,delay=data.testDelay??5,quiet=data.quietStart!==data.quietEnd
 useEffect(()=>{
  let live=true
  const check=async()=>{
   try{
    const state=native()?(await native()!.status({seconds})).state:typeof Notification==="undefined"?"unavailable":Notification.permission
    if(live)set(state)
   }catch{if(live)set("unknown")}
  }
  const test=(e:Event)=>tell((e as CustomEvent).detail)
  check();window.addEventListener("pace-tested",test)
  const events=["visibilitychange","focus","pace-status"]
  events.forEach(e=>window.addEventListener(e,check))
  return()=>{live=false;events.forEach(e=>window.removeEventListener(e,check));window.removeEventListener("pace-tested",test)}
 },[seconds])
 const ok=status==="granted"
 return <section className="pane"><div className="pair"><h2><BellRing/>Alerts</h2><b role="status">{ok?"On":status==="denied"?"Blocked":status==="default"?"Off":status}</b></div>
 <p>{ok?mobile?"Android controls notification volume and Do Not Disturb. Silent routines stay silent.":"Browser alerts are allowed while Pace is running.":status==="denied"?"Allow notifications in your device or browser settings.":"You can always review reminders in Pace."}</p>
 {status==="default"&&<button className="chip" onClick={()=>{if(mobile)enable();else Notification.requestPermission().then(set)}}>Turn on alerts</button>}
 {mobile&&<>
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
export function Profile(props:Space&{cloud:ReturnType<typeof useCloud>;updates:ReactNode;enable:()=>void}){
 const {data,commit,cloud}=props
 const [edit,open]=useState(false),[name,rename]=useState(""),[avatar,choose]=useState<number|undefined>()
 const [login,expand]=useState(false)
 const n=edit?avatar:data.avatar
 const title=data.displayName==="there"?"Your profile":data.displayName
 return <div className="studio">
 <div className="pair"><h1>Profile</h1>{cloud.account&&<button className="chip" disabled={cloud.busy} onClick={cloud.logout}>Sign out</button>}</div>
 <section className={edit?"pane":"pane identity"}>
 <div className="pair"><div className="portrait">{n===undefined?<UserRound size={30}/>:<Face n={n}/>}</div><div style={{flex:1,minWidth:0}}><h2>{edit?name||"Preview":title}</h2><p>{cloud.account?.email||"On this device"}</p></div>
 {!edit&&<button className="linkish" onClick={()=>{open(true);rename(title==="Your profile"?"":title);choose(data.avatar)}}>Edit profile</button>}</div>
 {edit&&<><label>Name<input className="field" autoComplete="nickname" maxLength={40} value={name} onChange={e=>rename(e.target.value)}/></label>
 <Fan selected={avatar} choose={choose}/><div className="twin"><button onClick={()=>{commit({...data,displayName:name.trim()||"there",avatar});open(false)}}>Save profile</button><button onClick={()=>open(false)}>Cancel</button></div></>}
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
