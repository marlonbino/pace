import {TOTP,Secret} from "otpauth"
import assert from "node:assert/strict"
import {randomUUID} from "node:crypto"
const site="https://pace-sigma-ten.vercel.app"
const pause=ms=>new Promise(r=>setTimeout(r,ms))
const email=()=>"pace-qa-"+randomUUID()+"@example.com"
async function call(action,data={},session={},status=200){
 const res=await fetch(site+"/api/cloud",{method:"POST",headers:{origin:session.web?site:"https://localhost","content-type":"application/json",...(session.cookie?{cookie:session.cookie}:{}),...(session.token?{authorization:"Bearer "+session.token}:{})},body:JSON.stringify({action,protocol:2,...data})})
 const obj=await res.json().catch(()=>({}))
 if(res.status!==status)throw Error(action+" "+res.status+" "+(obj.code||obj.error||""))
 if(!session.web)assert.equal(res.headers.get("access-control-allow-origin"),"https://localhost")
 if(session.web&&action==="verify"&&res.ok)obj.cookie=res.headers.get("set-cookie")?.split(";")[0]
 return obj
}
for(let n=0;n<40;n++){
 const r=await fetch(site+"/api/cloud",{method:"POST",headers:{"content-type":"application/json"},body:'{}'})
 if(r.status===401)break
 if(n===39)throw Error("Route not live: "+r.status)
 await pause(4000)
}
const a={email:email(),password:randomUUID()}
const totp=seed=>new TOTP({secret:Secret.fromBase32(seed)})
const begin=await call("register",a)
assert.ok(begin.seed&&!begin.token&&begin.recovery)
const gen=totp(begin.seed)
const code=gen.generate()
await call("verify",{challenge:begin.challenge,code:"invalid"},{},400)
const phone=await call("verify",{challenge:begin.challenge,code})
assert.ok(phone.token)
const login=await call("login",a,{web:true})
assert.ok(!login.seed&&!login.token&&login.challenge)
await call("verify",{challenge:login.challenge,code},{web:true},409)
while(gen.generate()===code)await pause(600)
const web={...await call("verify",{challenge:login.challenge,code:gen.generate()},{web:true}),web:true}
console.log("Mandatory enrollment, invalid code rejection, replay prevention and web authenticator verified")
assert.ok(web.cookie)
assert.equal(web.id,phone.id)
const owner=phone.id
await call("save",{owner,revision:0,document:{routines:[],events:[],displayName:"QA"}},phone)
assert.equal((await call("read",{owner},web)).document.displayName,"QA")
await call("save",{owner,revision:0,document:{routines:[],events:[]}},phone,409)
const second={email:email(),password:randomUUID()}
const setup=await call("register",second)
const other=await call("verify",{challenge:setup.challenge,code:totp(setup.seed).generate()})
await call("read",{owner},other,401)
const digest="a".repeat(64)
const {mac}=await call("stamp",{digest,owner},web)
assert.equal((await call("verifyFile",{owner,digest,mac},phone)).verified,true)
await call("verifyFile",{owner:other.id,digest,mac},other,403)
await call("verifyFile",{owner,digest:"b".repeat(64),mac},web,403)
console.log("Account file verification, wrong owner and modified file checks passed")
assert.equal((await call("read",{owner:other.id},other)).revision,0)
assert.deepEqual(await call("history",{owner},web),[])
await call("backup",{owner,revision:1},other,401)
for(let revision=1;revision<=6;revision++){
 await call("backup",{owner,revision},phone)
 await call("backup",{owner,revision},phone)
 await call("save",{owner,revision,document:{routines:[],events:[],displayName:"QA"+revision}},phone)
}
const history=await call("history",{owner},web)
assert.deepEqual(history.map(v=>Number(v.revision)),[6,5])
assert.equal((await call("version",{owner,revision:5},web)).document.displayName,"QA4")
await call("version",{owner,revision:4},web,404)
await call("version",{owner,revision:1},web,404)
assert.equal((await call("version",{owner,revision:6},web)).document.displayName,"QA5")
assert.equal((await call("read",{owner},web)).revision,7)
console.log("Two distinct backups, duplicate saves, expired revision and independent live sync passed")
await call("history",{owner},other,401)
await call("version",{owner,revision:5},other,401)
console.log("Restore point retention, recovery and isolation passed")
const lost=await call("login",second)
const rotate=await call("verify",{challenge:lost.challenge,code:setup.recovery})
assert.ok(rotate.seed&&!rotate.token)
const replacement=await call("verify",{challenge:rotate.challenge,code:totp(rotate.seed).generate()})
await call("read",{owner:other.id},other,401)
console.log("Authenticator replacement and old session revocation passed")
const mobileCode=gen.generate()
while(gen.generate()===mobileCode)await pause(600)
const classic=await call("login",{protocol:1,email:a.email,password:a.password+" "+gen.generate()})
assert.equal(classic.id,owner)
assert.equal((await call("read",{owner},classic)).revision,7)
await call("logout",{},classic)
console.log("Legacy Android sign-in and backup access passed")
await call("forgot",{email:a.email})
await call("reset",{email:a.email,otp:"invalid",password:randomUUID()},{},400)
console.log("Synthetic reset request accepted and invalid code rejected")
for(const session of [phone,web,replacement])await call("logout",{},session)
await call("read",{owner},phone,401)
console.log("Cross-device, isolation, conflict and logout checks passed")
