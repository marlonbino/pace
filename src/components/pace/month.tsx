import {Pages} from "./pages"
import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { planned } from "@/lib/planned"
import type { PaceData } from "@/lib/pace"
import {zoneParts,zonedToEpoch} from "@/lib/schedule"

export function Month({data}:{data:PaceData}){
 const zone=data.timeZone==="local"?Intl.DateTimeFormat().resolvedOptions().timeZone:data.timeZone
 const now=Date.now()
 const today=zoneParts(now,zone)
 const [selected,set]=useState([today.year,today.month,today.day])
 const [y,m,d]=selected
 const shift=(by:number)=>{
  const first=new Date(Date.UTC(y,m-1+by,1))
  set([first.getUTCFullYear(),first.getUTCMonth()+1,1])
 }
 const start=zonedToEpoch(y,m,d,0,0,zone), end=zonedToEpoch(y,m,d+1,0,0,zone)
 const count=new Date(Date.UTC(y,m,0)).getUTCDate()
 const offset=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7
 const future=end>now?planned(data,Math.max(now,start),end,zone):[]
 const history=data.events.filter(e=>e.at>=start&&e.at<end)
 const rows=[...history.map(e=>({...e,label:e.kind})),...future.map(e=>({...e,label:"planned"}))].sort((a,b)=>a.at-b.at)
 const clock=new Intl.DateTimeFormat("en-KE",{timeZone:zone,hour:"numeric",minute:"2-digit",hour12:data.hour12})
 return <section>
 <div className="flex items-center justify-between">
 <button aria-label="Previous month" className="p-3" onClick={()=>shift(-1)}><ChevronLeft/></button>
 <strong>{new Date(start).toLocaleDateString("en-KE",{month:"long",year:"numeric",timeZone:zone})}</strong>
 <button aria-label="Next month" className="p-3" onClick={()=>shift(1)}><ChevronRight/></button></div>
 <div className="grid grid-cols-7 text-center text-sm">
 {["Mo","Tu","We","Th","Fr","Sa","Su"].map(x=><span className="text-muted-foreground" key={x}>{x}</span>)}
 {Array.from({length:count},(_,i)=><button key={i} aria-pressed={d===i+1} style={i===0?{gridColumnStart:offset+1}:undefined} className={"min-h-11 rounded-lg "+(d===i+1?"bg-foreground text-background":"")} onClick={()=>set([y,m,i+1])}>{i+1}</button>)}
 </div>
 <div className="my-3 flex justify-between"><b>{d} · {rows.length} entries</b><button onClick={()=>set([today.year,today.month,today.day])}>Today</button></div>
 <Pages key={start} items={rows} label="calendar">{page=>page.map((r,i)=><div key={i} className="flex justify-between gap-3 border-t border-border py-3 text-sm"><span>{clock.format(r.at)} · {r.name}</span><span>{r.label}</span></div>)}</Pages>
 {!rows.length&&<p className="py-4 text-muted-foreground">No scheduled reminders or recorded activity.</p>}
 </section>
}
