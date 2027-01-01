// Saving the whole campus on the device, so that it opens without the internet; and the buttons for installing, updating and full screen.
// precache.json (tools/make_precache.py) lists every file the program needs, with its size and SHA-256. Each file is fetched, checked against that list and stored; only when every single one
// is stored and right is the copy called ready, and only then does the service worker (rhul-sw.js) serve it. A download that was interrupted goes on where it stopped.
// In the desktop application (window.rhulDesktop) the files are already on the computer, and none of this runs.
const $ = id => document.getElementById(id), META = 'rhul-meta', PAGE = new URL('../../rhul.html', import.meta.url), ROOT = new URL('./', PAGE);
const state = { kind: 'idle', text: '' };
const key = n => new URL('rhul/~' + n, ROOT).href; // not real files: notes in the cache
async function note(n) { const r = await (await caches.open(META)).match(key(n)); return r ? r.json() : null; }
function say(kind, text, share) { state.kind = kind; state.text = text; const t = $('offText'), b = $('offBar'); if (t) t.textContent = text; if (b) { b.hidden = share === undefined; if (share !== undefined) b.firstElementChild.style.width = Math.round(share * 100) + '%'; } const s = $('offSave'); if (s) s.hidden = !['idle', 'failed', 'space'].includes(kind); const u = $('offUpdate'); if (u) u.hidden = kind !== 'update'; }

let worker = null; const ask = go => { if (!worker) { worker = new Worker(new URL('./offlinestore.js', import.meta.url)); worker.onmessage = e => { if (e.data.reload) location.reload(); else say(e.data.kind, e.data.text, e.data.share); }; worker.onerror = () => say('failed', 'The offline copy could not be made in this browser.'); } worker.postMessage({ root: ROOT.href, go }); }; // offlinestore.js does the work
export const save = () => ask('save');
const useNext = () => ask('use');

export function setUpOffline({ toast = () => {}, closeMore = () => {} } = {}) {
  const D = window.rhulDesktop, full = $('fullBtn'), box = $('offBox');
  // full screen
  const isFull = () => D ? D.isFullScreen() : Promise.resolve(!!(document.fullscreenElement || document.webkitFullscreenElement)), can = D || document.fullscreenEnabled || document.webkitFullscreenEnabled, show = async () => { const f = await isFull(); full.textContent = f ? 'Leave full screen' : 'Full screen'; full.setAttribute('aria-pressed', String(!!f)); };
  if (!can) full.hidden = true; else { full.onclick = async () => { closeMore(); if (D) await D.setFullScreen(!await D.isFullScreen()); else if (await isFull()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const r = document.documentElement, p = (r.requestFullscreen || r.webkitRequestFullscreen).call(r); if (p && p.catch) p.catch(() => toast('This browser does not allow full screen here.')); } setTimeout(show, 250); }; for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, show); if (D) D.onFullScreen(show); show(); }
  if (D) { // the desktop application
    document.body.classList.add('app'); box.hidden = true; for (const id of ['quitBtn', 'pauseQuit']) { $(id).hidden = false; $(id).onclick = () => D.quit(); } $('appVersion').textContent = 'Desktop application, version ' + D.version + '. Everything is on this computer; no connection is used.'; document.querySelector('.brand').removeAttribute('href'); return;
  }
  const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true; if (standalone) document.body.classList.add('installed');
  if (!('serviceWorker' in navigator) || !window.caches || !(window.crypto && crypto.subtle)) { say('none', 'This browser cannot keep a copy for use without the internet.'); return; }
  // installing: most browsers offer it by themselves; iPhone and iPad have it in the Share menu
  let offer = null; const inst = $('offInstall'), how = $('offHow'), apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; inst.hidden = false; }); addEventListener('appinstalled', () => { offer = null; inst.hidden = true; toast('Installed. You can open RHUL Digital Campus from your device now.'); });
  inst.onclick = async () => { if (!offer) return; offer.prompt(); await offer.userChoice; offer = null; inst.hidden = true; if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); };
  if (apple && !standalone) { how.hidden = false; how.textContent = 'To install on iPhone or iPad: in Safari press Share, then “Add to Home Screen”.'; }
  $('offSave').onclick = () => { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); save(); }; $('offUpdate').onclick = useNext;
  navigator.serviceWorker.register(new URL('rhul-sw.js', ROOT), { scope: PAGE.pathname, updateViaCache: 'none' }).then(async () => {
    const a = await note('active'), c = navigator.connection; if (a) say('ready', `Ready to use without the internet. Version ${a.name}.`);
    if (!a && c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) { say('idle', 'Not saved yet: your connection is set to save data.'); return; } // about five megabytes: not without asking on such a connection
    setTimeout(save, 4000); // after the campus is running, so that it does not slow the start
  }).catch(() => say('none', 'This browser does not allow an offline copy here.'));
  addEventListener('online', () => { if (['failed', 'idle'].includes(state.kind)) save(); });
}
export const offlineState = () => ({ ...state });
