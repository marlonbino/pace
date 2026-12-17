import assert from "node:assert/strict"
import {randomUUID} from "node:crypto"
const site="https://pace-sigma-ten.vercel.app"
const pause=ms=>new Promise(r=>setTimeout(r,ms))
const email=()=>"pace-qa-"+randomUUID()+"@example.com"
async function call(action,data={},session={},status=200){
 const res=await fetch(site+"/api/cloud",{method:"POST",headers:{origin:session.web?site:"https://localhost","content-type":"application/json",...(session.cookie?{cookie:session.cookie}:{}),...(session.token?{authorization:"Bearer "+session.token}:{})},body:JSON.stringify({action, ...data})})
 const obj=await res.json().catch(()=>({}))
 if(res.status!==status)throw Error(action+" "+res.status+" "+(obj.code||obj.error||""))
 if(!session.web)assert.equal(res.headers.get("access-control-allow-origin"),"https://localhost")
 if(session.web&&action==="login")obj.cookie=res.headers.get("set-cookie")?.split(";")[0]
 return obj
}
for(let n=0;n<40;n++){
 const r=await fetch(site+"/api/cloud",{method:"POST",headers:{"content-type":"application/json"},body:'{}'})
 if(r.status===401)break
 if(n===39)throw Error("Route not live: "+r.status)
 await pause(4000)
}
const a={email:email(),password:randomUUID()}
const phone=await call("register",a)
assert.ok(phone.token)
const web={...await call("login",a,{web:true}),web:true}
assert.ok(web.cookie)
assert.equal(web.id,phone.id)
const owner=phone.id
await call("save",{owner,revision:0,document:{routines:[],events:[],displayName:"QA"}},phone)
assert.equal((await call("read",{owner},web)).document.displayName,"QA")
await call("save",{owner,revision:0,document:{routines:[],events:[]}},phone,409)
const other=await call("register",{email:email(),password:randomUUID()})
await call("read",{owner},other,401)
assert.equal((await call("read",{owner:other.id},other)).revision,0)
for(let revision=1;revision<=6;revision++){
 await call("save",{owner,revision,document:{routines:[],events:[],displayName:"QA"+revision}},phone)
}
const history=await call("history",{owner},web)
assert.deepEqual(history.map(v=>Number(v.revision)),[6,5,4,3])
assert.equal((await call("version",{owner,revision:5},web)).document.displayName,"QA4")
await call("version",{owner,revision:1},web,404)
await call("history",{owner},other,401)
await call("version",{owner,revision:5},other,401)
console.log("History retention, recovery and isolation passed")
for(const session of [phone,web,other])await call("logout",{},session)
await call("read",{owner},phone,401)
console.log("Cross-device, isolation, conflict and logout checks passed")
