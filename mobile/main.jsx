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
const sound='pace_chime.wav', channelId='pace_sound_v5'
const channel=()=>alarms.createChannel({id:channelId,name:'Pace reminders',importance:5,sound,vibration:true})
window.addEventListener('pace-test',async()=>{
 try{
 if((await alarms.requestPermissions()).display!=='granted')return alert('Allow notifications in Android settings.')
 await channel()
 await alarms.schedule({notifications:[{id:99001,title:'Pace sound test',body:'Your reminders use this sound.',sound,channelId,schedule:{at:new Date(Date.now()+10000),allowWhileIdle:true}}]})
 }catch{alert('Check your Android notification settings.')}
})
let queue=Promise.resolve(),previous=''
async function sync(data){
 const zone=data.timeZone==='local'?Intl.DateTimeFormat().resolvedOptions().timeZone:data.timeZone
 const now=Date.now(),end=now+40*86400000
 const items=planned(data,now+1000,end,zone).filter(({at,priority,silent})=>{
   const z=zoneParts(at,zone)
   return !silent && (priority==='high'||!inQuietHours(z.hour*60+z.minute,data.quietStart,data.quietEnd))
 }).slice(0,128)
 const key=JSON.stringify(items)
 if(key===previous)return
 await channel()
 const notifications=(await alarms.getPending()).notifications.filter(n=>n.id<=128)
 if(notifications.length)await alarms.cancel({notifications})
 if(items.length)await alarms.schedule({notifications:items.map(({at,name},i)=>({
   id:i+1,sound,channelId,title:name,body:'Open Pace to check in.',schedule:{at:new Date(at),allowWhileIdle:true}
 }))})
 previous=key
}
let latest
window.addEventListener('pace-plan',e=>{
 latest=e.detail
 queue=queue.then(async()=>{if((await alarms.checkPermissions()).display==='granted')await sync(latest)}).catch(console.warn)
})
window.addEventListener('pace-permission',async()=>{
 try{
 const ok=(await alarms.requestPermissions()).display==='granted'
 if(ok&&latest){await queue;previous='';await sync(latest)}
 alert(ok?'Notifications enabled. Reopen Pace regularly to refresh up to 128 reminders over the next 40 days. Android may delay alerts.':'Notifications disabled. Check Android settings.')
 }catch{alert('Could not schedule notifications. Check Android permissions.')}
})
createRoot(document.getElementById('root')).render(<PaceApp/>)
