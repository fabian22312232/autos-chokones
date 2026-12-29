// Cambia VERSION cada vez que publiques cambios.
const VERSION='1.37-pwa1', CACHE='chokones-app-'+VERSION, FONTS='chokones-fonts';
const FILES=['./','index.html','manifest.json','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-180.png'];
const CSS='https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@600;900&display=swap';
async function fonts(){const c=await caches.open(FONTS);if(await c.match(CSS))return;
 const r=await fetch(CSS),t=await r.clone().text();
 await c.addAll(t.match(/https:\/\/fonts\.gstatic\.com[^)]+/g)||[]);await c.put(CSS,r)}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);await c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})));
 await fonts().catch(()=>{})})()));
// Solo borra cachés viejas de la app. La partida (localStorage/IndexedDB) no se toca.
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('chokones-app-')&&k!==CACHE)await caches.delete(k);
 await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data==='actualizar')self.skipWaiting()});
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;
 e.respondWith((async()=>{const c=await caches.open(CACHE);
  const hit=await c.match(q,{ignoreSearch:q.mode==='navigate'})||await (await caches.open(FONTS)).match(q,{ignoreVary:true});
  if(hit)return hit;
  try{return await fetch(q)}catch(err){if(q.mode==='navigate')return c.match('index.html');throw err}})())});
