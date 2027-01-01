// RHUL Digital Campus as a desktop application. It opens the same program as the website, from files inside the application, and uses no connection at all.
//
// * The program is served under its own address, app://campus/, straight from the package: no web server, no port, no file://.
// * Every request to anything else is refused here, in the main process, whatever the page asks for.
// * The page runs in the sandbox, without Node. It can ask for four things only: full screen on or off, whether it is, its version, and to close.
// * Links to sources open in the computer's own browser, and only addresses on the list below.
const { app, BrowserWindow, protocol, session, ipcMain, shell, Menu } = require('electron'), path = require('path'), fs = require('fs'), { createHash } = require('crypto');
const ROOT = path.join(__dirname, 'app'), HOME = 'app://campus/rhul.html', TEST = process.argv.includes('--rhul-test'); // --rhul-test: a window instead of the full screen, for the automated tests
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.bin': 'application/octet-stream' };
const MAY_OPEN = ['github.com', 'alexphilip01.github.io', 'commons.wikimedia.org', 'creativecommons.org', 'www.royalholloway.ac.uk', 'royalholloway.ac.uk', 'venue.royalholloway.ac.uk', 'weddings.royalholloway.ac.uk', 'intranet.royalholloway.ac.uk', 'virtualexperience.royalholloway.ac.uk', 'www.accessable.co.uk', 'www.openstreetmap.org', 'historicengland.org.uk', 'britishlistedbuildings.co.uk', 'victorianweb.org', 'en.wikipedia.org', 'www.linkedin.com', 'www.firstbus.co.uk', 'bustimes.org', 'www.greenspace.co.uk', 'chrismitchell.net'];
let win = null, refused = [];

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
app.enableSandbox(); app.commandLine.appendSwitch('disable-features', 'SpareRendererForSitePerProcess'); app.commandLine.appendSwitch('ignore-gpu-blocklist');
if (!app.requestSingleInstanceLock()) app.quit(); else app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

// what the page may load: its own files, and what it makes itself. The two inline scripts of rhul.html are named by their checksums
const page = fs.readFileSync(path.join(ROOT, 'rhul.html'), 'utf8'), inline = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
const CSP = `default-src 'none'; script-src 'self' ${inline.join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; font-src 'self'; connect-src 'self' blob:; worker-src 'self' blob:; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
async function serve(req) {
  const u = new URL(req.url); if (u.host !== 'campus' || req.method !== 'GET') return new Response('', { status: 403 });
  const file = path.normalize(path.join(ROOT, decodeURIComponent(u.pathname))); if (!file.startsWith(ROOT + path.sep)) return new Response('', { status: 403 }); // nothing outside the package
  try { const b = await fs.promises.readFile(file); return new Response(b, { headers: { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'cache-control': 'no-cache' } }); } catch (e) { return new Response('', { status: 404 }); }
}
const outside = url => { try { const u = new URL(url); if (u.protocol === 'https:' && MAY_OPEN.includes(u.hostname)) shell.openExternal(u.href); } catch (e) { /* not an address */ } };
const fromPage = e => win && e.senderFrame && e.senderFrame === win.webContents.mainFrame && e.senderFrame.url.startsWith('app://campus/'); // only the page itself may ask
const handle = (name, f) => ipcMain.handle(name, (e, v) => { if (!fromPage(e)) throw new Error('not allowed'); return f(v); });

function open() {
  win = new BrowserWindow({ width: 1280, height: 800, minWidth: 800, minHeight: 500, show: false, fullscreen: !TEST || process.argv.includes('--rhul-full'), autoHideMenuBar: true, backgroundColor: '#fbfaf6', title: 'RHUL Digital Campus', icon: process.platform === 'linux' ? path.join(ROOT, 'rhul', 'icons', 'icon-512.png') : undefined,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, nodeIntegrationInWorker: false, sandbox: true, webSecurity: true, webviewTag: false, spellcheck: false, devTools: TEST, backgroundThrottling: true, additionalArguments: ['--rhul-version=' + app.getVersion()] } });
  const w = win.webContents; win.once('ready-to-show', () => win.show()); win.on('closed', () => { win = null; }); for (const e of ['enter-full-screen', 'leave-full-screen']) win.on(e, () => { if (win) w.send('rhul:full', win.isFullScreen()); });
  w.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; }); w.on('will-navigate', (e, url) => { if (url.split(/[?#]/)[0] !== HOME) { e.preventDefault(); outside(url); } }); w.on('will-attach-webview', e => e.preventDefault());
  w.on('before-input-event', (e, k) => { if (k.type !== 'keyDown') return; if (k.key === 'F11' || (process.platform === 'darwin' && k.control && k.meta && k.key.toLowerCase() === 'f')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } else if (/^[qw]$/i.test(k.key) && (process.platform === 'darwin' ? k.meta : k.control)) { e.preventDefault(); app.quit(); } });
  w.on('render-process-gone', (e, d) => { if (d.reason !== 'clean-exit' && win) win.loadURL(HOME); }); win.loadURL(HOME + (TEST ? '?nointro' : ''));
}
app.whenReady().then(() => {
  const s = session.defaultSession; s.protocol.handle('app', serve);
  s.webRequest.onBeforeRequest((d, cb) => { const ok = /^(app|blob|data|devtools):/.test(d.url); if (!ok) refused.push(d.url); cb({ cancel: !ok }); }); // no connection, whatever is asked
  s.setPermissionRequestHandler((w, p, cb) => cb(['fullscreen', 'pointerLock'].includes(p))); s.setPermissionCheckHandler((w, p) => ['fullscreen', 'pointerLock'].includes(p)); s.on('will-download', e => e.preventDefault());
  handle('rhul:get-full', () => win.isFullScreen()); handle('rhul:set-full', v => { if (typeof v === 'boolean') win.setFullScreen(v); return win.isFullScreen(); }); handle('rhul:quit', () => { setImmediate(() => app.quit()); });
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ label: 'RHUL Digital Campus', submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'togglefullscreen' }, { role: 'quit' }] }]) : null);
  open(); app.on('activate', () => { if (!win) open(); });
});
app.on('window-all-closed', () => app.quit());
if (TEST) global.rhulRefused = () => refused; // for the automated test: what the page tried to reach
