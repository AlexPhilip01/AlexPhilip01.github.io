// The only bridge between the page and the application. It runs in the sandbox.
const { contextBridge, ipcRenderer } = require('electron');
const version = (process.argv.find(a => a.startsWith('--rhul-version=')) || '').slice(15);
contextBridge.exposeInMainWorld('rhulDesktop', Object.freeze({
  version, isFullScreen: () => ipcRenderer.invoke('rhul:get-full'), setFullScreen: v => ipcRenderer.invoke('rhul:set-full', v === true), quit: () => ipcRenderer.invoke('rhul:quit'),
  onFullScreen: f => { ipcRenderer.on('rhul:full', (e, v) => f(v === true)); }
}));
