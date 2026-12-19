const owned=n=>(n.id>=1&&n.id<=128)||n.id===99001
export async function cancelPace(alarms){
 const notifications=(await alarms.getPending()).notifications.filter(owned)
 if(notifications.length)await alarms.cancel({notifications})
 if((await alarms.getPending()).notifications.some(owned))throw Error("Pending alerts")
}

export function groupAlerts(items){
 const groups=[]
 for(const {at,name} of items){
  if(groups.at(-1)?.[0]!==at)groups.push([at])
  groups.at(-1).push(name)
 }
 return groups
}
