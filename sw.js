
const prefix='keyflow:'+self.registration.scope+':'
const id=prefix+'0b022651fb591ba4'
const files=["./app.webmanifest","./cat.svg","./icon-192.png","./icon-512.png","./index.html","./jam.svg","./licenses.txt","./logo.svg","./assets/index-CujR3d7m.css","./assets/index-CYvy8rLl.js","./"]
self.addEventListener('install',e=>e.waitUntil(caches.open(id).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(a=>Promise.all(a.filter(k=>k.startsWith(prefix)&&k!==id).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.href.startsWith(self.registration.scope)&&e.request.method==='GET'&&!u.href.startsWith(self.registration.scope+'api/'))
 e.respondWith(caches.open(id).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})
