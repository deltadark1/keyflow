import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const list = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((it) => it.isFile() && it.name !== 'sw.js')
  .map((it) => it.parentPath.replaceAll('\\', '/').slice(4) + '/' + it.name)
const hash = createHash('sha256')
for (const f of list) hash.update(readFileSync('dist' + f))
writeFileSync(
  'dist/sw.js',
  `
const id='keyflow-${hash.digest('hex').slice(0, 16)}'
self.addEventListener('install',e=>e.waitUntil(caches.open(id).then(c=>c.addAll(${JSON.stringify([...list, '/'])})).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(a=>Promise.all(a.filter(k=>k.startsWith('keyflow-')&&k!==id).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin===location.origin&&e.request.method==='GET'&&!u.pathname.startsWith('/api/'))
 e.respondWith(caches.open(id).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})
`,
)
