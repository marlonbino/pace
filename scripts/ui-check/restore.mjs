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

 await click('You')
 if(register)await click('Create a Pace account')
 await page.getByPlaceholder('Email address').fill(email)
 await page.getByLabel('Password',{exact:true}).fill(pass)
 await Promise.all([page.waitForEvent('domcontentloaded'),click(register?'Create account & back up':'Sign in')])
 await click('You')
 await page.getByText('Sign out',{exact:true}).waitFor()
 return page
}
try{
 const one=await session(true)
 await one.getByText(/Last backup/).waitFor()
 await one.context().setOffline(true)
 await one.getByRole('textbox',{name:'Name',exact:true}).fill('Offline transfer test')
 await one.getByRole('textbox',{name:'Name',exact:true}).blur()
 await one.getByText(/Offline ·/).waitFor()
 await one.context().setOffline(false)
 await one.getByRole('button',{name:'Sync now'}).click()
 await one.getByText(/Backed up/).waitFor()
 const two=await session(false)
 await two.getByRole('heading',{name:'Offline transfer test',exact:true}).waitFor()
 console.log('Restored an offline edit in an independent browser session')
 for(const p of [one,two]){
  p.on('dialog',d=>d.accept())
  await Promise.all([p.waitForEvent('domcontentloaded'),p.getByText('Sign out',{exact:true}).click()])
 }
}finally{await browser.close()}
