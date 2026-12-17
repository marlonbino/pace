import {createHmac,timingSafeEqual,randomBytes,createHash,createCipheriv,createDecipheriv} from "node:crypto"
import {TOTP,Secret} from "otpauth"
const hash=(value:string)=>createHash("sha256").update(value).digest("hex")
function key(){
 const k=Buffer.from(process.env.PACE_MFA_KEY||"","base64")
 if(k.length!==32)throw Error("Authenticator not configured")
 return k
}
function seal(value:string,scope:string){
 const iv=randomBytes(12),c=createCipheriv("aes-256-gcm",key(),iv)
 c.setAAD(Buffer.from(scope))
 return Buffer.concat([iv,c.update(value,"utf8"),c.final(),c.getAuthTag()]).toString("base64url")
}
function open(value:string,scope:string){
 const b=Buffer.from(value,"base64url")
 const c=createDecipheriv("aes-256-gcm",key(),b.subarray(0,12))
 c.setAAD(Buffer.from(scope))
 c.setAuthTag(b.subarray(-16))
 return Buffer.concat([c.update(b.subarray(12,-16)),c.final()]).toString("utf8")
}
import {getSql} from "./db"

const site="https://pace-sigma-ten.vercel.app"
const auth="https://ep-odd-hill-awe924cw.neonauth.c-12.us-east-1.aws.neon.tech/neondb/auth"
const cookie="__Host-pace"
export async function cloud(req:Request){
 const origin=req.headers.get("origin")
 const native=origin==="https://localhost"
 const headers=new Headers({"Cache-Control":"private, no-store","Vary":"Origin"})
 const reply=(value:unknown,status=200)=>Response.json(value,{status,headers})
 if(origin && origin!==site && !native && origin!==new URL(req.url).origin)return reply({error:"Unknown origin"},403)
 if(native){
  headers.set("Access-Control-Allow-Origin",origin!)
  headers.set("Access-Control-Allow-Methods","POST, OPTIONS")
  headers.set("Access-Control-Allow-Headers","Authorization, Content-Type")
 }
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers})
 if(!req.headers.get("content-type")?.startsWith("application/json"))return reply({},415)
 try{
 const body=await req.json()
 const action=body?.action
 const sql=await getSql()
 const post=(path:string,data:object)=>fetch(auth+path,{method:"POST",headers:{"Content-Type":"application/json",Origin:site},body:JSON.stringify(data),signal:AbortSignal.timeout(11000)})
 const email=String(body.email||"").trim().toLowerCase()
 const password=typeof body.password==="string"?body.password:""
 async function limit(subject:string,max:number){
  const rows=await sql`insert into pace_attempts as a values(${hash(subject)},1,now()+interval '10 minutes')
   on conflict(subject) do update set attempts=case when a.until_at<now() then 1 else a.attempts+1 end,
   until_at=case when a.until_at<now() then now()+interval '10 minutes' else a.until_at end
   where a.until_at<now() or a.attempts<${max} returning attempts`
  return rows.length>0
 }
 if(action==="forgot"||action==="reset"){
  if(!email.includes("@")||email.length>254)return reply({error:"Enter your account email."},400)
  if(!await limit(action+":"+email,action==="forgot"?3:6))return reply({error:"Try again in ten minutes."},429)
  if(action==="forgot"){
   const r=await post("/email-otp/request-password-reset",{email})
   if(!r.ok)return reply({error:"Recovery service unavailable."},503)
   return reply({ok:true})
  }
  if(password.length<10||password.length>128||!/^\d{6}$/.test(body.otp))return reply({error:"Check the email code and new password."},400)
  const r=await post("/email-otp/reset-password",{email,otp:body.otp,password})
  if(!r.ok)return reply({error:"Invalid or expired email code. Request a new code."},400)
  return reply({ok:true})
 }
 const scope=native?"android":"web"
 let challenge=body.challenge,code=String(body.code||"").trim()
 if(action==="register"||action==="login"){
  key()
  const old=native&&body.protocol!==2
  if(!native&&body.protocol!==2)return reply({error:"Reload Pace to use authenticator sign-in."},400)
  if(old&&(action==="register"||!password.match(/ \d{6}$/)))return reply({error:"Set up your authenticator at pace-sigma-ten.vercel.app first. Then enter your password, a space and your current six-digit code here."},400)
  const pass=old?password.slice(0,-7):password
  if(email.length>254||!email.includes("@")||pass.length<10||pass.length>128)return reply({error:"Use a valid email and a password of 10–128 characters."},400)
  const response=await post(action==="register"?"/sign-up/email":"/sign-in/email",{email,password:pass,...(action==="register"?{name:"Pace user"}:{})})
  const account=await response.json()
  if(!response.ok||!account?.token||!account.user?.id)return reply({error:response.status===429?"Try again later.":action==="login"?"Check your email and password, or use Forgot password.":"Could not register. Try signing in instead."},response.status===429?429:400)
  const id=account.user.id
  const [factor]=await sql`select owner_id from pace_factors where owner_id=${id}`
  const seed=factor?null:Secret.fromHex(randomBytes(20).toString("hex")).base32
  const recovery=factor?null:randomBytes(16).toString("hex")
  challenge=seal(JSON.stringify({id,token:account.token,seed,recovery,until:Date.now()+600000}),scope)
  if(!old)return reply({challenge,seed,recovery,email:account.user.email})
  if(!factor)return reply({error:"First set up your authenticator on Pace web."},400)
  code=password.slice(-6)
 }
 if(["verify","register","login"].includes(action)){
  let pending
  try{pending=JSON.parse(open(challenge,scope))}catch{return reply({error:"Sign in again."},400)}
  const {id,token,seed,recovery,until}=pending
  if(Date.now()>until)return reply({error:"Code request expired. Sign in again."},400)
  const [session]=await sql<{email:string}>`select u.email from neon_auth.session s join neon_auth."user" u on u.id=s."userId" where s.token=${token} and s."userId"=${id} and s."expiresAt">now() and u.banned is not true`
  if(!session)return reply({error:"Sign in again."},400)
  if(!await limit("verify:"+id,8))return reply({error:"Too many codes. Try again in ten minutes."},429)
  const [factor]=await sql<{secret:string,recovery:string}>`select secret,recovery from pace_factors where owner_id=${id}`
  if(factor&&!seed&&/^[a-f0-9]{32}$/i.test(code)&&hash(code.toLowerCase())===factor.recovery){
   const next=Secret.fromHex(randomBytes(20).toString("hex")).base32
   const replacement=randomBytes(16).toString("hex")
   return reply({challenge:seal(JSON.stringify({id,token,seed:next,recovery:replacement,replace:factor.recovery,until}),scope),seed:next,recovery:replacement,email:session.email})
  }
  if((seed&&factor&&!pending.replace)||(!seed&&!factor))return reply({error:"Setup changed. Sign in again."},409)
  const secret=seed||open(factor.secret,"factor:"+id)
  const totp=new TOTP({secret:Secret.fromBase32(secret)})
  const now=Date.now(),delta=/^\d{6}$/.test(code)?totp.validate({token:code,timestamp:now,window:1}):null
  if(delta===null)return reply({error:"Invalid authenticator code. Check automatic time and retry."},400)
  const step=Math.floor(now/30000)+delta
  const rows=seed?(pending.replace?
   await sql`update pace_factors set secret=${seal(secret,"factor:"+id)},recovery=${hash(recovery)},last_step=${step} where owner_id=${id} and recovery=${pending.replace} returning owner_id`:
   await sql`insert into pace_factors values(${id},${seal(secret,"factor:"+id)},${hash(recovery)},${step}) on conflict do nothing returning owner_id`):
   await sql`update pace_factors set last_step=${step} where owner_id=${id} and secret=${factor.secret} and last_step<${step} returning owner_id`
  if(!rows.length)return reply({error:"Code already used. Wait for the next code or sign in again."},409)
  if(seed)await sql`delete from pace_verified_sessions where owner_id=${id}`
  await sql`delete from pace_verified_sessions where expires_at<now()`
  await sql`insert into pace_verified_sessions values(${hash(token)},${id},now()+interval '7 days') on conflict do nothing`
  if(!native)headers.set("Set-Cookie",cookie+"="+encodeURIComponent(token)+"; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800")
  return reply({id,email:session.email,...(native?{token}:{})})
 }
 const token=native?req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1]:decodeURIComponent(req.headers.get("cookie")?.match(/(?:^|; )__Host-pace=([^;]+)/)?.[1]||"")
 if(!token)return reply({error:"Sign in to resume sync."},401)
 const [user]=await sql<{id:string,email:string}>`select u.id,u.email from neon_auth.session s join neon_auth."user" u on u.id=s."userId" join pace_verified_sessions v on v.owner_id=u.id::text where s.token=${token} and v.fingerprint=${hash(token)} and v.expires_at>now() and s."expiresAt">now() and u.banned is not true`
 if(!user)return reply({error:"Sign in again with your authenticator to resume sync."},401)
 if(action==="logout"){
  await sql`delete from neon_auth.session where token=${token} and "userId"=${user.id}`
  headers.set("Set-Cookie",cookie+"=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0")
  return reply({ok:true})
 }
 if(body.owner!==user.id)return reply({error:"Account changed. Please sign in again."},401)
 if(action==="stamp"||action==="verifyFile"){
  if(typeof body.digest!=="string"||!(/^[0-9a-f]{64}$/).test(body.digest))return reply({error:"Invalid file digest."},400)
  const mac=createHmac("sha256",key()).update("pace-file-v4:"+user.id+":"+body.digest).digest("hex")
  if(action==="stamp")return reply({mac})
  if(typeof body.mac!=="string"||!(/^[0-9a-f]{64}$/).test(body.mac)||!timingSafeEqual(Buffer.from(body.mac),Buffer.from(mac)))return reply({error:"This file could not be verified for your account."},403)
  return reply({verified:true})
 }
 if(action==="backup"){
  if(!Number.isSafeInteger(body.revision))return reply({error:"Sync first."},400)
  const [saved]=await sql`update pace_backups set history=
   (select coalesce(jsonb_agg(entry order by pos),'[]'::jsonb)
    from jsonb_array_elements(case when history->0->>'revision'=revision::text then history
      else jsonb_build_array(jsonb_build_object('revision',revision,'saved_at',now(),'document',document)) || history end)
    with ordinality as h(entry,pos) where pos<=2)
   where owner_id=${user.id} and revision=${body.revision} returning revision`
  return saved?reply(saved):reply({error:"Sync your latest changes first."},409)
 }
 if(action==="history"){
  const rows=await sql`select item->>'revision' as revision,item->>'saved_at' as saved_at from pace_backups cross join lateral jsonb_array_elements(history) with ordinality as h(item,pos) where pos<=2 and owner_id=${user.id} order by (item->>'revision')::bigint desc limit 2`
  return reply(rows)
 }
 if(action==="version"&&Number.isSafeInteger(body.revision)){
  const [row]=await sql`select item->'document' as document from pace_backups cross join lateral jsonb_array_elements(history) with ordinality as h(item,pos) where pos<=2 and owner_id=${user.id} and item->>'revision'=${String(body.revision)}`
  return row?reply(row):reply({error:"Version no longer available."},404)
 }
 if(action==="read"){
  const [row]=await sql`select revision,saved_at,document from pace_backups where owner_id=${user.id}`
  return reply(row||{revision:0})
 }
 if(action!=="save"||!Number.isSafeInteger(body.revision)||!Array.isArray(body.document?.routines)||!Array.isArray(body.document?.events))return reply({error:"Invalid backup."},400)
 const data=JSON.stringify(body.document)
 if(Buffer.byteLength(data)>3000000)return reply({error:"Backup too large. Export a local copy."},413)
 const rows=body.revision===0?
  await sql`insert into pace_backups(owner_id,document) values(${user.id},${data}::jsonb) on conflict do nothing returning revision,saved_at`:
  await sql`update pace_backups set document=${data}::jsonb,revision=revision+1,saved_at=now() where owner_id=${user.id} and revision=${body.revision} returning revision,saved_at`
 return rows.length?reply(rows[0]):reply({error:"Online data changed. Review both copies."},409)
 }catch{return reply({error:"Cloud unavailable. Your local data stays on this device."},503)}
}
