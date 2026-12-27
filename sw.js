const CACHE='levelbande-8'
const root=self.registration.scope
const assets=['./','index.html','manifest.webmanifest','style.css','app.mjs','alerts.mjs','icons.mjs','model.mjs','views.mjs',
  ...['star.png','icon192.png','icon512.png','Nunito_400Regular.woff','Nunito_700Bold.woff',
    ...['adventure','land0','land1','hero00','hero01','hero02','hero10','hero11','hero12',...Array.from({length:9},(_,i)=>'task'+i)].map(a=>a+'.webp')].map(a=>'assets/'+a)]
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('levelbande-')&&key!==CACHE)await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(root))return
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE)
    const saved=await cache.match(e.request,{ignoreSearch:true})
    if(saved && e.request.url.includes('/assets/'))return saved
    try{
      const response=await fetch(e.request)
      if(saved&&response.ok)await cache.put(e.request,response.clone())
      return response
    }catch{ return saved || Response.error() }
  })())
})
self.addEventListener('notificationclick',e=>{
  e.notification.close()
  e.waitUntil((async()=>{
    const clients=await self.clients.matchAll({type:'window'})
    const app=clients.find(c=>c.url.startsWith(root))
    return app ? app.focus() : self.clients.openWindow(root)
  })())
})
