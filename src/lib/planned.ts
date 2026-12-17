import { slotsInRange } from "./schedule.ts"
import type { PaceData } from "./pace"
export function planned(data:PaceData,from:number,to:number,zone:string){
 const result:{name:string,at:number,silent:boolean,priority:string}[]=[]
 for(const r of data.routines){
   if(r.paused || !r.dueAt) continue
   const start=Math.max(from,r.pausedUntil,r.countedFrom)
   const times=new Set<number>()
   if(r.snoozedUntil)times.add(r.snoozedUntil)
   if(r.mode==='rolling')times.add(r.snoozedUntil||r.dueAt)
   else if(r.windowed){
    const slots=slotsInRange({activityId:r.id,monthDay:r.monthDay,timeZone:zone,startMin:r.windowStart,endMin:r.windowEnd,everyMin:r.every,firstAfter:r.firstAfter,weekdays:r.weekdays.length?r.weekdays:null,excluded:r.excludedDates,fromMs:start,toMs:to,pauseFrom:r.pauseFrom,pauseUntil:r.pausedUntil})
    for(const s of slots)if(s.at>=r.dueAt && s.at!==r.snoozedSlot)times.add(s.at)
   }else{
    const step=Math.max(1,r.every)*60000
    for(let at=r.dueAt+Math.max(0,Math.ceil((start-r.dueAt)/step))*step;at<to;at+=step)if(at!==r.snoozedSlot)times.add(at)
   }
   for(const at of times)if(at>=start&&at<to)result.push({at,name:r.name,silent:r.alert==='silent',priority:r.priority})
 }
 for(const t of data.extras)if(!t.done&&t.dueAt&&t.dueAt>=from&&t.dueAt<to)result.push({at:t.dueAt,name:t.name,silent:false,priority:'normal'})
 return result.sort((a,b)=>a.at-b.at)
}
