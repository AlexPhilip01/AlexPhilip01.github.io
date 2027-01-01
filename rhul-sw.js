// RHUL Digital Campus without the internet. This worker looks after rhul.html and nothing else on this website: its scope is that one page (see rhul/js/offline.js).
// The page saves the files and checks them; this worker only hands them out, always from one complete version, never a mixture of two. Until a version is complete everything comes from the network.
const META = 'rhul-meta', STORE = 'rhul-files-', HERE = new URL('./', self.location).href, PAGE = HERE + 'rhul.html', FALLBACK = HERE + 'rhul/offline.html', note = n => HERE + 'rhul/~' + n;
const read = async n => { const r = await (await caches.open(META)).match(note(n)); return r ? r.json() : null; };
self.addEventListener('install', e => e.waitUntil((async () => { await (await caches.open(META)).add(new Request(FALLBACK, { cache: 'reload' })); await self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// a new version that has been saved is used from the next start: when the page is opened and no other window shows it
async function version(opening, id) {
  const c = await caches.open(META); let a = await read('active'); if (!opening) return a;
  const n = await read('next'); if (n) { const others = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(w => w.url.split(/[?#]/)[0] === PAGE && w.id !== id); if (!others.length) { a = n; await c.put(note('active'), new Response(JSON.stringify(n))); await c.delete(note('next')); } }
  return a;
}
self.addEventListener('fetch', e => {
  const q = e.request, url = q.url.split(/[?#]/)[0]; if (q.method !== 'GET' || !url.startsWith(HERE)) return; const nav = q.mode === 'navigate'; if (nav ? url !== PAGE : !(url === PAGE || url.startsWith(HERE + 'rhul/') || url === HERE + 'rhul-icon.png' || url === HERE + 'apple-touch-icon.png')) return;
  if (url.endsWith('/rhul/precache.json')) return; // the list of the newest version always comes from the network
  if (q.url.includes('?save=')) return; // offlinestore.js is saving a new version
  e.respondWith((async () => {
    const a = await version(nav, e.resultingClientId); if (a) { const r = await (await caches.open(STORE + a.version)).match(url); if (r) return r; }
    try { return await fetch(q); } catch (x) { if (nav) { const f = await (await caches.open(META)).match(FALLBACK); if (f) return f; } throw x; }
  })());
});
