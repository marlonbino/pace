const name='pace-shell-0.3.1-1'
const staticFile=url=>url.origin===location.origin&&/^\/(assets|_build|fonts)\/.*\.(css|js|woff2?|svg|webp|png)$/.test(url.pathname)
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim()
 for(const key of await caches.keys())if(key.startsWith('pace-shell-')&&key!==name)await caches.delete(key)
})()))
self.addEventListener('message',e=>{
 if(!Array.isArray(e.data))return
 e.waitUntil((async()=>{
  const cache=await caches.open(name)
  const files=[...new Set(e.data.filter(s=>staticFile(new URL(s))))]
  await Promise.allSettled(files.map(async s=>{if(!await cache.match(s))await cache.add(s)}))
  const home=await fetch('/',{cache:'no-cache'})
  if(home.ok&&!home.redirected)await cache.put('/',home)
 })())
})
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==location.origin)return
 if(req.mode==='navigate'&&url.pathname==='/'&&!url.search){
  e.respondWith(fetch(req).catch(()=>caches.match('/')))
 }else if(staticFile(url)){
  e.respondWith((async()=>{
   const cache=await caches.open(name)
   const hit=await cache.match(req)
   if(hit)return hit
   const res=await fetch(req)
   if(res.ok)await cache.put(req,res.clone())
   return res
  })())
 }
})