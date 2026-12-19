import assert from 'node:assert/strict'
import {rollGoal} from '../src/lib/pace'
for(const goalKind of ["count","money","yesno"] as const){
 const base={type:"goal" as const,id:"1",goalKind,name:"Reps",done:true,startDate:"2026-11-01",endDate:"2026-11-30",amount:1,target:1}
 const tomorrow=+new Date("2026-12-01T12:00:00")
 for(const period of ["Never","Once","Weekly","Monthly","Yearly"]){
  const goal={...base,info:"1 · "+period}
  assert.equal(rollGoal(goal,tomorrow-86400000),goal)
  const next=rollGoal(goal,tomorrow)
  if(period==="Never"||period==="Once")assert.equal(next,goal)
  else{
   assert.equal(next.amount,0)
   assert.equal(next.closed?.[0].amount,1)
   assert.equal(next.startDate,"2026-12-01")
   assert.equal(rollGoal(next,tomorrow),next)
  }
 }
}
console.log("End dates, archives and Never across three goal types passed")
