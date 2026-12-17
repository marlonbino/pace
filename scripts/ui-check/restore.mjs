import {TOTP,Secret} from "otpauth"
let gen,last
import {chromium} from 'playwright-core'
import {randomUUID} from 'node:crypto'
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']})
const email='pace-qa-'+randomUUID()+'@example.com',pass=randomUUID()
async function session(register){
 const page=await browser.newPage({viewport:{width:375,height:812}})
 page.setDefaultTimeout(16000)
 page.on('pageerror',e=>console.log(e.name))
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 await page.goto('https://pace-sigma-ten.vercel.app/',{waitUntil:'domcontentloaded'})

 await click("Sign in to an existing account")
 if(register)await click('Create a Pace account')
 await page.getByPlaceholder('Email address').fill(email)
 await page.getByLabel('Password',{exact:true}).fill(pass)
 await click(register?'Create account':'Sign in')
 if(register){
   const seed=await page.locator('[data-setup-key]').textContent()
   gen=new TOTP({secret:Secret.fromBase32(seed)})
   await page.getByLabel("I saved my recovery code").check()
 }
 await page.getByLabel("Authenticator code").waitFor()
 while(gen.generate()===last)await new Promise(r=>setTimeout(r,600))
 last=gen.generate()
 await page.getByLabel("Authenticator code").fill(last)
 await Promise.all([page.waitForEvent('domcontentloaded'),click("Verify")])
 await click("Profile")
 await page.getByText('Sign out',{exact:true}).waitFor()
 return page
}
try{
 const one=await session(true)
 await one.getByText(/Last sync|Synced/).waitFor()
 await one.getByRole('button',{name:'Save backup'}).click()
 await one.getByText(/Backup saved/).waitFor()
 const version=(await one.getByText(/Backup saved/).textContent()).match(/v[0-9]+/)[0]
 await one.waitForFunction(async()=>!!(await caches.match('/')))
 await one.context().setOffline(true)
 await one.reload({waitUntil:"domcontentloaded"})
 await one.getByRole("button",{name:"Profile",exact:true}).click()
 console.log("Signed-in offline reload passed")
 await one.getByRole("button",{name:"Edit profile"}).click()
 await one.getByRole('textbox',{name:'Name',exact:true}).fill('Offline transfer test')
 await one.getByRole('button',{name:'Save profile'}).click()
 await one.getByText(/Offline ·/).waitFor()
 await one.context().setOffline(false)

 await one.getByText(/Synced/).waitFor()
 await one.getByText("Previous backups").click()
 await one.getByText("Restore "+version+" ").waitFor()
 const [file]=await Promise.all([one.waitForEvent("download"),one.getByRole("button",{name:"Export backup"}).click()])
 const two=await session(false)
 await two.getByRole('heading',{name:'Offline transfer test',exact:true}).waitFor()
 const [importer]=await Promise.all([two.waitForEvent("filechooser"),two.getByRole("button",{name:"Import backup"}).click()])
 await importer.setFiles({name:"transfer.json",mimeType:"application/json",buffer:(await import("node:fs")).readFileSync(await file.path())})
 await two.getByText(/Verified for your account/).waitFor()
 await two.getByRole("button",{name:"Cancel",exact:true}).click()
 console.log('Verified a signed file in a separate browser')
 console.log('Restored an offline edit in an independent browser session')
 for(const p of [one,two]){
  p.on('dialog',d=>d.accept())
  await Promise.all([p.waitForEvent('domcontentloaded'),p.getByText('Sign out',{exact:true}).click()])
 }
}finally{await browser.close()}
