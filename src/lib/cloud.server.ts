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
 if(action==="register"||action==="login"){
  const email=String(body.email||"").trim().toLowerCase()
  const password=body.password
  if(email.length>254||!email.includes("@")||typeof password!=="string"||password.length<10||password.length>128)return reply({error:"Use a valid email and a password of 10–128 characters."},400)
  const response=await fetch(auth+(action==="register"?"/sign-up/email":"/sign-in/email"),{
   method:"POST",headers:{"Content-Type":"application/json",Origin:site},
   body:JSON.stringify({email,password,...(action==="register"?{name:"Pace user"}:{})})
  })
  const account=await response.json()
  if(!response.ok||!account?.token||!account.user?.id)return reply({error:response.status===429?"Try again later.":action==="login"?"Check your email and password.":"Could not register. Try signing in instead.",code:account?.code},response.status===429?429:400)
  if(!native)headers.set("Set-Cookie",cookie+"="+encodeURIComponent(account.token)+"; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800")
  return reply({id:account.user.id,email:account.user.email,...(native?{token:account.token}:{})})
 }
 const token=native?req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1]:decodeURIComponent(req.headers.get("cookie")?.match(/(?:^|; )__Host-pace=([^;]+)/)?.[1]||"")
 if(!token)return reply({error:"Sign in to resume backup."},401)
 const sql=await getSql()
 const [user]=await sql<{id:string,email:string}>`select u.id,u.email from neon_auth.session s join neon_auth."user" u on u.id=s."userId" where s.token=${token} and s."expiresAt">now() and u.banned is not true`
 if(!user)return reply({error:"Session expired. Sign in again."},401)
 if(action==="logout"){
  await sql`delete from neon_auth.session where token=${token} and "userId"=${user.id}`
  headers.set("Set-Cookie",cookie+"=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0")
  return reply({ok:true})
 }
 if(body.owner!==user.id)return reply({error:"Account changed. Please sign in again."},401)
 if(action==="history"){
  const rows=await sql`select item->>'revision' as revision,item->>'saved_at' as saved_at from pace_backups cross join lateral jsonb_array_elements(history) as item where owner_id=${user.id} order by (item->>'revision')::bigint desc limit 4`
  return reply(rows)
 }
 if(action==="version"&&Number.isSafeInteger(body.revision)){
  const [row]=await sql`select item->'document' as document from pace_backups cross join lateral jsonb_array_elements(history) as item where owner_id=${user.id} and item->>'revision'=${String(body.revision)}`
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
  await sql`update pace_backups set history=jsonb_build_array(jsonb_build_object('revision',revision,'saved_at',saved_at,'document',document)) || (history - 3),document=${data}::jsonb,revision=revision+1,saved_at=now() where owner_id=${user.id} and revision=${body.revision} returning revision,saved_at`
 return rows.length?reply(rows[0]):reply({error:"Backup changed. Review both copies."},409)
 }catch{return reply({error:"Cloud unavailable. Your local data stays on this device."},503)}
}
