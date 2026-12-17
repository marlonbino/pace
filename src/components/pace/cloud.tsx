import {QRCodeSVG} from "qrcode.react"
import {useEffect,useRef,useState} from "react"
import {armPace,parsePace,type PaceData} from "@/lib/pace"
import {storageKey} from "@/lib/schedule"

type Account={id:string,email:string,token?:string}
type Backup={revision:number,saved_at?:string,document?:PaceData}
const mobile=import.meta.env.VITE_PACE_ANDROID==="true"
const accountKey="pace.account.v1"
const base=mobile?"https://pace-sigma-ten.vercel.app":""
export function activeAccount():Account|null{
  try{return JSON.parse(localStorage.getItem(accountKey)||"null")}catch{return null}
}
const metaKey=(id:string)=>"pace.sync."+id
function meta(id:string){return JSON.parse(localStorage.getItem(metaKey(id))||'{"revision":0,"base":""}')}
function snapshot(d:PaceData){
 const {scheduleZone,seconds,water,book,doneCount,missed,preview,live,promptedKey,...record}=d
 return JSON.stringify(record,(_key,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
}
function remember(id:string,b:Backup,d:PaceData){
 localStorage.setItem(metaKey(id),JSON.stringify({revision:b.revision,base:snapshot(d),at:b.saved_at}))
}
async function api(action:string,account?:Account|null,body:Record<string,unknown>={}){
 if(!navigator.onLine)throw Error("Offline · changes stay on this device")
 const response=await fetch(base+"/api/cloud",{method:"POST",headers:{"Content-Type":"application/json",...(account?.token?{Authorization:"Bearer "+account.token}:{})},credentials:mobile?"omit":"same-origin",cache:"no-store",signal:AbortSignal.timeout(15000),body:JSON.stringify({action,owner:account?.id,...body})})
 const result=await response.json()
 if(!response.ok)throw Object.assign(Error(result.error||"Cloud unavailable"),{status:response.status})
 return result
}
export async function fileProof(owner:string,digest:string,mac?:string){
 const account=activeAccount()
 if(!account||account.id!==owner)throw Error("Sign in to the original account.")
 return api(mac===undefined?"stamp":"verifyFile",account,{digest,mac})
}
export function useCloud(account:Account|null,data:PaceData,commit:(d:PaceData)=>void,ready:boolean){
 const [status,setStatus]=useState(()=>account&&meta(account.id).revision?"Last sync · v"+meta(account.id).revision:"Saved on this device")
 const [versions,setVersions]=useState<Backup[]>([])
 const [conflict,setConflict]=useState<Backup|null>(null)
 const [expired,setExpired]=useState(false)
 const [busy,setBusy]=useState(false)
 const lock=useRef(false)
 const latest=useRef(data)
 latest.current=data
 const key=snapshot(data)
 const info=(b:Backup)=>setStatus("Synced · v"+b.revision+" · "+new Date(b.saved_at!).toLocaleString())
 function restore(a:Account,b:Backup){
   const d=armPace({...parsePace(b.document!),live:true,onboarded:true})
   localStorage.setItem(storageKey(a.id),JSON.stringify(d))
   remember(a.id,b,d)
   return d
 }
 async function run(work:()=>Promise<void>){
  if(lock.current)return
  lock.current=true
  setBusy(true)
  try{await work()}catch(e:any){
   if(e.status===401&&account)setExpired(true)
   setStatus(e.status?e.message:"Saved locally · "+(e.message||"retry when online"))
  }finally{lock.current=false;setBusy(false)}
 }
 async function sync(force?:"local"|"cloud"){
  if(!ready||!account||expired||(!force&&conflict))return
  if(!navigator.onLine){setStatus("Offline · changes stay on this device");return}
  await run(async()=>{
   if(activeAccount()?.id!==account.id)return
   const b:Backup=await api("read",account)
   if(activeAccount()?.id!==account.id)return
   const m=meta(account.id)
   const d=latest.current
   const changed=m.base!==snapshot(d)
   if(force&&conflict?.revision!==b.revision){setConflict(b);setStatus("The cloud copy changed again. Review the newer copy.");return}
   if(b.revision!==m.revision&&changed&&!force){setConflict(b);setStatus("Both copies changed. Choose one below.");return}
   if(force==="cloud"||(!force&&b.revision!==m.revision)){
    if(!b.document)throw Error("No remote data found.")
    localStorage.setItem("pace.recovery."+account.id,JSON.stringify(d))
    commit(restore(account,b))
    info(b)
   }else if(changed||force==="local"||!b.revision){
    if(force==="local"&&b.document)localStorage.setItem("pace.recovery."+account.id,JSON.stringify(b.document))
    const saved=await api("save",account,{revision:b.revision,document:d})
    remember(account.id,saved,d)
    info(saved)
   }else info(b)
   if(changed||force||b.revision!==m.revision)setVersions([])
   setConflict(null)
  })
 }
 useEffect(()=>{
  const check=(e:StorageEvent)=>{if(e.key===accountKey)location.reload()}
  window.addEventListener("storage",check)
  return ()=>window.removeEventListener("storage",check)
 },[])
 useEffect(()=>{
  if(!ready||!data.onboarded)return
  try{
   localStorage.setItem(storageKey(account?.id??null),JSON.stringify(data))
   if(account&&meta(account.id).base!==key)setStatus(navigator.onLine?"Saved locally · sync pending":"Offline · saved locally")
  }catch{setStatus("Storage full. Export your data.")}
 },[account?.id,key,ready])
 const syncRef=useRef(sync)
 syncRef.current=sync
 useEffect(()=>{
  if(!ready||!account||expired||conflict)return
  const refresh=()=>{if(navigator.onLine&&document.visibilityState==="visible")void syncRef.current()}
  const offline=()=>setStatus("Offline · saved locally")
  if(!navigator.onLine)offline()
  const first=setTimeout(refresh,1600)
  const periodic=setInterval(refresh,60000)
  window.addEventListener("online",refresh)
  window.addEventListener("offline",offline)
  document.addEventListener("visibilitychange",refresh)
  return ()=>{
   clearTimeout(first)
   clearInterval(periodic)
   window.removeEventListener("online",refresh)
   window.removeEventListener("offline",offline)
   document.removeEventListener("visibilitychange",refresh)
  }
 },[account?.id,key,ready,expired,conflict])
 function history(){
  if(!account)return
  void run(async()=>{
   const list=await api("history",account)
   setVersions(list)
   if(!list.length)setStatus("No earlier versions yet")
  })
 }
 function recover(revision:number){
  if(!account||!confirm("Restore version "+revision+" on this device? Export any unsynced work first. It will sync as the current version when online."))return
  void run(async()=>{
   const prior=snapshot(latest.current)
   const b=await api("version",account,{revision})
   if(activeAccount()?.id!==account.id||snapshot(latest.current)!==prior)throw Error("Workspace changed. Try again.")
   localStorage.setItem("pace.recovery."+account.id,JSON.stringify(latest.current))
   commit(armPace({...parsePace(b.document),live:true,onboarded:true}))
   setVersions([])
   setStatus("Restored locally · sync pending")
  })
 }
 const [pending,setPending]=useState<{challenge:string;seed?:string;recovery?:string;email:string}|null>(null)
 const [reset,setReset]=useState("")
 function cancel(){setPending(null);setReset("");setStatus("Saved on this device")}
 function login(action:string,email:string,password:string,code=""){
  void run(async()=>{
   if(action==="verify"&&pending)email=pending.email
   if(account&&email.toLowerCase()!==account.email.toLowerCase())throw Error("Use the same email or sign out first.")
   const a=await api(action,null,{email,password,code,otp:code,protocol:2,challenge:pending?.challenge})
   if(action==="forgot"){setReset(email);setStatus("If this email is registered, check your inbox for a reset code.");return}
   if(action==="reset"){setReset("");setStatus("Password changed. Sign in with your new password and authenticator.");return}
   if(a.challenge){setPending(a);setStatus(a.seed?"Set up your authenticator":"Enter your current authenticator code");return}
   if(!a.id||!a.email)throw Error("Sign in again.")
   const b:Backup=await api("read",a)
   const cached=localStorage.getItem(storageKey(a.id))
   if(!cached){
    if(b.document)restore(a,b)
    else{
     const d=latest.current
     const saved=await api("save",a,{revision:0,document:d})
     localStorage.setItem(storageKey(a.id),JSON.stringify(d))
     remember(a.id,saved,d)
    }
   }
   localStorage.setItem(accountKey,JSON.stringify(a))
   location.reload()
  })
 }
 function logout(){
  void run(async()=>{
   if(!confirm("Sign out and return to this device’s separate local workspace? Unsynced account data remains here for your next sign-in."))return
   if(navigator.onLine)try{await api("logout",account)}catch{}
   localStorage.removeItem(accountKey)
   location.reload()
  })
 }
 function backup(){
  if(!account||conflict)return
  void run(async()=>{
   const m=meta(account.id)
   if(!navigator.onLine||!m.revision||m.base!==snapshot(latest.current))throw Error("Sync your changes online first.")
   await api("backup",account,{revision:m.revision})
   setVersions(await api("history",account))
   setStatus("Backup saved · v"+m.revision)
  })
 }
 return {backup,account,status,expired,busy,login,logout,sync,conflict,versions,history,recover,pending,cancel,reset}
}
export function AccountPanel({cloud}:{cloud:ReturnType<typeof useCloud>}){
 const {account,status,expired,busy,login,logout,sync,conflict,versions,history,recover,pending,cancel,reset}=cloud
 const [visible,reveal]=useState(false)
 const [register,setRegister]=useState(false)
 const [forgot,setForgot]=useState(false)
 const [recovery,setRecovery]=useState(false)
 const seed=pending?.seed
 const back=()=>{setForgot(false);setRegister(false);setRecovery(false);cancel()}
 return <section >
 <h2 className="font-medium">Account &amp; sync</h2>
 {account&&<p>Changes sync automatically while Pace is open and online. Offline edits stay here until you reconnect.</p>}
 <p aria-live="polite" className="my-2 text-sm text-muted-foreground">{busy?"Connecting…":status}</p>
 {(!account||expired)?pending?<form key={pending.challenge} className="grid gap-3" onSubmit={e=>{
   e.preventDefault()
   login("verify",pending.email,"",String(new FormData(e.currentTarget).get("code")).trim())
 }}>
 {seed&&<>
   <p className="text-sm">Scan this QR code with your authenticator app. On the same phone, enter the setup key manually and choose time-based codes.</p>
   <div className="mx-auto rounded-xl bg-white p-3"><QRCodeSVG size={172} value={"otpauth://totp/Pace:"+encodeURIComponent(pending.email)+"?secret="+seed+"&issuer=Pace&algorithm=SHA1&digits=6&period=30"}/></div>
   <small>Setup key</small><code data-setup-key className="break-all select-all text-sm">{seed}</code>
   <p className="text-sm">Save this recovery code separately. Use it with your password if you lose the authenticator.</p>
   <code className="break-all select-all text-sm">{pending.recovery}</code>
   <label className="text-sm"><input type="checkbox" required/> I saved my recovery code</label>
 </>}
 {recovery&&!seed?<input className="field" name="code" required placeholder="Recovery code" autoComplete="off" pattern="[a-fA-F0-9]{32}"/>:
 <input key="six" className="field text-center tracking-widest" name="code" aria-label="Authenticator code" placeholder="000000" required inputMode="numeric" maxLength={6} pattern="[0-9]{6}" autoComplete="one-time-code"/>}
 <button className="rounded-xl bg-foreground py-3 text-background" disabled={busy}>Verify</button>
 {!seed&&<button type="button" onClick={()=>setRecovery(!recovery)}>{recovery?"Use authenticator":"Use recovery code"}</button>}
 <button type="button" onClick={back}>Back to sign in</button>
 </form>:forgot||reset?<form key={reset||"forgot"} className="grid gap-3" onSubmit={e=>{
  e.preventDefault()
  const d=new FormData(e.currentTarget)
  if(reset)setForgot(false)
  login(reset?"reset":"forgot",reset||String(d.get("email")).trim(),String(d.get("password")||""),String(d.get("otp")||""))
 }}>
 {reset?<><p className="text-sm">Enter the email code for {reset}. Your authenticator stays enabled.</p>
 <input className="field" required inputMode="numeric" pattern="[0-9]{6}" name="otp" autoComplete="one-time-code" placeholder="Email code"/>
 <input className="field" required name="password" type="password" minLength={10} maxLength={128} autoComplete="new-password" placeholder="New password · 10+ characters"/></>:
 <input className="field" required name="email" type="email" placeholder="Account email" defaultValue={account?.email} autoComplete="email"/>}
 <button disabled={busy} className="rounded-xl bg-foreground py-3 text-background">{reset?"Reset password":"Send reset code"}</button>
 <button type="button" onClick={back}>Back to sign in</button>
 </form>:<form key="credentials" className="grid gap-3" onSubmit={e=>{
  e.preventDefault()
  const form=new FormData(e.currentTarget)
  login(register?"register":"login",String(form.get("email")).trim(),String(form.get("password")))
 }}>
 <p className="text-sm">Sign in to sync across devices. You’ll need your authenticator. You can also keep using Pace offline without an account.</p>
 <input required className="field" type="email" name="email" aria-label="Email" placeholder="Email address" defaultValue={account?.email} autoComplete="email"/>
 <input required className="field" name="password" type={visible?"text":"password"} minLength={register?10:1} maxLength={128} aria-label="Password" placeholder="Password · 10 or more characters" autoComplete={register?"new-password":"current-password"}/>
 <label className="pair">Show password<input type="checkbox" checked={visible} onChange={()=>reveal(!visible)}/></label>
 <button className="rounded-xl bg-foreground py-3 text-background" disabled={busy}>{register?"Create account":"Sign in"}</button>
 {!register&&<button type="button" onClick={()=>setForgot(true)}>Forgot password?</button>}
 {!account&&<button type="button" className="py-2 underline" onClick={()=>setRegister(!register)}>{register?"Already registered? Sign in":"Create a Pace account"}</button>}
 </form>:conflict?<div className="grid gap-3">
 <p>Cloud copy · {conflict.saved_at?new Date(conflict.saved_at).toLocaleString():"empty"}. Export this device’s copy below before choosing.</p>
 <button className="chip" disabled={busy} onClick={()=>confirm("Replace the online copy with this device?")&&void sync("local")}>Keep this device</button>
 {conflict.document&&<button className="chip" disabled={busy} onClick={()=>confirm("Replace this workspace with the online copy?")&&void sync("cloud")}>Restore cloud copy</button>}
 </div>:<button disabled={busy} className="chip" onClick={()=>void sync()}>Sync now</button>}
 {account&&!expired&&!conflict&&<><p>Pace keeps your two latest saved versions. Saving a third replaces the oldest. Automatic sync leaves these backups alone.</p>
 <button className="chip" disabled={busy} onClick={cloud.backup}>Save backup</button>
 <details className="mt-3 text-sm" onToggle={e=>{if(e.currentTarget.open)history()}}>
   <summary>Previous backups</summary>
   {versions.slice(0,2).map(v=><button key={v.revision} disabled={busy} className="block py-3" onClick={()=>recover(Number(v.revision))}>Restore v{v.revision} · {new Date(v.saved_at!).toLocaleString()}</button>)}
 </details></>}
 </section>
}