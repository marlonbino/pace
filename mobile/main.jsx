import {cancelPace,groupAlerts} from "./alerts.mjs"
import {Capacitor,registerPlugin} from "@capacitor/core"
import React from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource/outfit/400.css'
import '@fontsource/outfit/500.css'
import '@fontsource/outfit/600.css'
import '@fontsource/newsreader/500.css'
import '@/styles.css'
import {PaceApp} from '@/components/pace/pace-app'
import {LocalNotifications as alarms} from '@capacitor/local-notifications'
import {planned} from '@/lib/planned'
import {inQuietHours,zoneParts} from '@/lib/schedule'

document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&latest)window.dispatchEvent(new CustomEvent("pace-plan",{detail:latest}))})
if(Capacitor.isNativePlatform()){
 window.paceDevice=registerPlugin("PaceDevice")
 alarms.addListener('localNotificationActionPerformed',()=>window.dispatchEvent(new Event("pace-open")))
}
async function channel(seconds=15){
 const sound=seconds===15?'pace_chime.wav':'pace_chime_'+seconds+'.wav', channelId='pace_length_'+seconds
 await alarms.createChannel({id:channelId,name:'Pace reminders · '+seconds+' seconds',importance:5,sound,vibration:true})
 return {sound,channelId}
}
window.addEventListener('pace-test',async e=>{
 if(latest?.alerts===false)return
 const {seconds,delay}=e.detail
 const report=detail=>window.dispatchEvent(new CustomEvent("pace-tested",{detail}))
 try{
 const {sound,channelId}=await channel(seconds)
 if(latest?.alerts===false)return
 await alarms.schedule({notifications:[{id:99001,title:'Pace sound test',body:'Your reminders use this sound.',sound,channelId,schedule:{at:new Date(Date.now()+delay*1000),allowWhileIdle:true}}]})
 if(latest?.alerts===false){await alarms.cancel({notifications:[{id:99001}]});return}
 report("Test scheduled in "+delay+" s · "+seconds+" s sound")
 }catch{report('Check Android notification settings.')}
})
let queue=Promise.resolve(),previous=''
async function sync(data){
 const zone=data.timeZone==='local'?Intl.DateTimeFormat().resolvedOptions().timeZone:data.timeZone
 const now=Date.now(),end=now+40*86400000
 const items=planned(data,now,end,zone).filter(({at,priority,silent})=>{
   const z=zoneParts(at,zone)
   return !silent && (priority==='high'&&!data.muteHigh||!inQuietHours(z.hour*60+z.minute,data.quietStart,data.quietEnd))
 })
 const groups=JSON.stringify(groupAlerts(items))
 const seconds=data.soundSeconds||15
 const key=seconds+":"+groups
 if(previous===key)return
 await channel(seconds)
 await window.paceDevice.plan({items:groups,seconds})
 if(!previous){
  const notifications=(await alarms.getPending()).notifications.filter(n=>n.id>=1&&n.id<=128)
  if(notifications.length)await alarms.cancel({notifications})
 }
 previous=key
 window.dispatchEvent(new Event("pace-status"))
}
let latest
setInterval(()=>{if(latest)window.dispatchEvent(new CustomEvent("pace-plan",{detail:latest}))},21600000)
window.addEventListener("focus",()=>{previous=""})
window.addEventListener('pace-plan',e=>{
 latest=e.detail
 queue=queue.then(async()=>{
  if(!e.detail.alerts){
   previous=''
   await window.paceDevice.plan({items:"[]"})
   await cancelPace(alarms)
   window.dispatchEvent(new CustomEvent("pace-tested",{detail:"Scheduled alerts cancelled."}))
  }else if(latest.alerts){
   if((await alarms.checkPermissions()).display==='granted')await sync(latest)
   else {previous='';await window.paceDevice.plan({items:"[]"})}
  }
 }).catch(()=>window.dispatchEvent(new CustomEvent("pace-tested",{detail:"Could not update scheduled alerts. Check Android settings."})))
})
window.addEventListener('pace-permission',async()=>{
 try{
 const ok=(await alarms.requestPermissions()).display==='granted'
 if(ok&&latest){await queue;previous='';if(latest.alerts)await sync(latest)}
 await window.paceDevice?.asked()
 window.dispatchEvent(new Event("pace-status"))
 alert(ok?'Notifications enabled. Reopen Pace regularly to refresh the next 40 days of reminders. Android may delay alerts.':'Notifications disabled. Check Android settings.')
 }catch{alert('Could not schedule notifications. Check Android permissions.')}
})
createRoot(document.getElementById('root')).render(<PaceApp/>)
