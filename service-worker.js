/* AUTOS CHOKONES · service worker 4
   Con Internet: siempre los archivos publicados. Sin Internet: la última copia guardada.
   No usa ni toca localStorage o IndexedDB. */
const CACHE = 'chokones-app-v4';   // versión 2.0; version.json nunca se guarda en caché
const FONTS = 'chokones-fonts';
const url = p => new URL(p, self.registration.scope).href;   // relativo a /autos-chokones/
const HTML = url('index.html');
const EXTRA = ['manifest.json', 'iconos/icon-192.png', 'iconos/icon-512.png',
  'iconos/maskable-512.png', 'iconos/apple-180.png'].map(url);
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@600;900&display=swap';

async function download(key) {
  const res = await fetch(key, { cache: 'reload' });
  if (!res.ok || res.redirected) throw new Error(res.status + ' ' + key);
  await (await caches.open(CACHE)).put(key, res);
}
async function saveFonts() {
  const c = await caches.open(FONTS);
  if (await c.match(FONT_CSS)) return;
  const res = await fetch(FONT_CSS), text = await res.clone().text();
  await c.addAll(text.match(/https:\/\/fonts\.gstatic\.com[^)]+/g) || []);
  await c.put(FONT_CSS, res);
}

self.addEventListener('install', e => e.waitUntil((async () => {
  await download(HTML);                              // obligatorio
  const page = await (await (await caches.open(CACHE)).match(HTML)).text();
  if (!/const APP='([2-9]|\d\d)\./.test(page)) throw new Error('index.html antiguo');
  await Promise.allSettled([...EXTRA.map(download), saveFonts()]);
  await self.skipWaiting();                          // no recarga partidas abiertas
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k.startsWith('chokones-app') && k !== CACHE);
  for (const k of old) await caches.delete(k);
  await self.clients.claim();
  // Solo al venir de una versión anterior: recarga una vez las pestañas abiertas.
  // Sin await: la navegación espera a que termine la activación.
  if (old.length) for (const c of await self.clients.matchAll({ type: 'window' }))
    c.navigate(c.url).catch(() => {});
})()));

// Botón "Actualizar ahora" del juego (se muestra fuera de combate y guarda antes).
self.addEventListener('message', e => {
  if (e.data !== 'actualizar' || !e.source) return;
  e.waitUntil(self.skipWaiting().then(() => e.source.navigate(e.source.url)));
});

// Red primero; si falla, tarda demasiado o responde con error, copia guardada.
function fresh(e, key) {
  const net = fetch(key, { cache: 'no-cache' }).then(async res => {
    if (!res.ok || res.redirected) throw new Error(res.status);
    await (await caches.open(CACHE)).put(key, res.clone()).catch(() => {});
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  const saved = () => caches.open(CACHE).then(c => c.match(key));
  return Promise.race([net, new Promise((_, no) => setTimeout(no, 5000))])
    .catch(async () => (await saved()) || net);
}

self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET') return;
  const clean = q.url.split(/[?#]/)[0];
  if (q.mode === 'navigate' && (clean === url('./') || clean === HTML)) e.respondWith(fresh(e, HTML));
  else if (EXTRA.includes(clean)) e.respondWith(fresh(e, clean));
  else if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(q.url))
    e.respondWith(caches.open(FONTS).then(async c => (await c.match(q, { ignoreVary: true })) || fetch(q)));
});
