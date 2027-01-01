// The part of offline.js that fetches, checks and stores the files. It runs in a thread of its own, so that it neither waits for the drawing nor disturbs it.
// Messages in: { root, go: 'save' | 'use' }. Messages out: { kind, text, share, version }.
const META = 'rhul-meta', STORE = 'rhul-files-', MB = n => (n / 1048576).toFixed(n < 1e7 ? 1 : 0) + ' MB'; let ROOT = '', LIST = '';
const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''), key = n => new URL('rhul/~' + n, ROOT).href, say = (kind, text, share) => postMessage({ kind, text, share }); // ~: not real files, but notes in the cache
const limit = s => AbortSignal.timeout ? AbortSignal.timeout(s * 1000) : undefined; // a connection that has gone quiet counts as broken
async function note(n) { const r = await (await caches.open(META)).match(key(n)); return r ? r.json() : null; }
async function write(n, v) { const c = await caches.open(META); if (v === null) await c.delete(key(n)); else await c.put(key(n), new Response(JSON.stringify(v), { headers: { 'content-type': 'application/json' } })); }
async function complete(version, files) { const c = await caches.open(STORE + version), have = new Set((await c.keys()).map(r => r.url)); return files.every(f => have.has(new URL(f.path, ROOT).href)); }

// every file of this version into its own store; those that an older version has already, with the same contents, are copied from there
async function download(list) {
  const total = list.files.reduce((s, f) => s + f.size, 0), store = await caches.open(STORE + list.version), old = []; for (const n of await caches.keys()) if (n.startsWith(STORE) && n !== STORE + list.version) old.push(await caches.open(n));
  const have = new Set((await store.keys()).map(r => r.url)); let done = list.files.reduce((s, f) => s + (have.has(new URL(f.path, ROOT).href) ? f.size : 0), 0);
  if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(), free = (e.quota || 0) - (e.usage || 0), need = (total - done) * 1.15; if (e.quota && free < need) { const x = new Error(`This device has too little room: the campus needs ${MB(need)}, and ${MB(Math.max(0, free))} are free for this site. It still works with the internet.`); x.space = true; throw x; } }
  const todo = list.files.filter(f => !have.has(new URL(f.path, ROOT).href)); let at = 0, wrong = null;
  const one = async () => { while (at < todo.length && !wrong) {
    const f = todo[at++], url = new URL(f.path, ROOT).href; let buf = null, type = '';
    for (const c of old) { const r = await c.match(url); if (!r) continue; const b = await r.arrayBuffer(); if (hex(await crypto.subtle.digest('SHA-256', b)) === f.sha256) { buf = b; type = r.headers.get('content-type'); break; } }
    if (!buf) { const r = await fetch(url + '?save=' + f.sha256.slice(0, 12), { cache: 'no-cache', signal: limit(60) }); if (!r.ok) throw new Error(f.path + ' ' + r.status); buf = await r.arrayBuffer(); type = r.headers.get('content-type'); if (hex(await crypto.subtle.digest('SHA-256', buf)) !== f.sha256) { const x = new Error('The website is being updated just now. The offline copy will be made at the next visit.'); x.changing = true; throw x; } }
    await store.put(url, new Response(buf, { headers: { 'content-type': type || 'application/octet-stream', 'content-length': String(buf.byteLength) } })); done += f.size; if (!wrong) say('saving', `Saving for offline use: ${MB(done)} of ${MB(total)}`, done / total);
  } };
  const lane = () => one().catch(e => { wrong = wrong || e; }); await Promise.all([lane(), lane(), lane(), lane()]); if (wrong) throw wrong; // the first failure stops all four
  if (!await complete(list.version, list.files)) throw new Error('some files are missing');
}
let busy = false;
async function save() {
  if (busy) return; busy = true;
  try {
    let list; try { const r = await fetch(LIST, { cache: 'no-cache', signal: limit(20) }); if (!r.ok) throw new Error('list ' + r.status); list = await r.json(); } catch (e) { const a = await note('active'); if (a) say('ready', `Ready to use without the internet. Version ${a.name}.`); else say('failed', 'No offline copy yet, and no connection to make one.'); return; }
    const active = await note('active');
    if (active && active.version === list.version && await complete(list.version, list.files)) { say('ready', `Ready to use without the internet. Version ${list.name}, ${MB(list.files.reduce((s, f) => s + f.size, 0))}.`); return; }
    if (active && active.version === list.version) await write('active', null); // the browser has thrown some of it away: not ready until it is whole again
    await download(list); const now = await note('active'), entry = { version: list.version, name: list.name, files: list.files.length, saved: new Date().toISOString() };
    if (now) { await write('next', entry); say('update', `Version ${list.name} is ready. It is used from the next start, or at once:`); }
    else { await write('active', entry); await write('next', null); say('ready', `Ready to use without the internet. Version ${list.name}, ${MB(list.files.reduce((s, f) => s + f.size, 0))}.`); }
  } catch (e) { if (e.space || e.name === 'QuotaExceededError') say('space', e.space ? e.message : 'This device has too little room for the offline copy. The campus still works with the internet.'); else say('failed', e.changing ? e.message : 'The offline copy is not complete: the connection was interrupted. It goes on from here when you try again.'); }
  finally { busy = false; tidy().catch(() => {}); }
}
// stores of versions that are neither in use nor next
async function tidy() { const a = await note('active'), n = await note('next'), keep = [a, n].filter(Boolean).map(v => STORE + v.version); if (a) for (const k of await caches.keys()) if (k.startsWith(STORE) && !keep.includes(k)) await caches.delete(k); }
async function useNext() { const n = await note('next'); if (n) { await write('active', n); await write('next', null); } postMessage({ reload: true }); }

onmessage = e => { ROOT = e.data.root; LIST = new URL('rhul/precache.json', ROOT).href; if (e.data.go === 'use') useNext(); else save(); };
