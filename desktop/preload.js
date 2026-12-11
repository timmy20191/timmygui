// Timmy GUI: wat de website mag gebruiken van de Windows-app.
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("timmyDesktop", {
  platform: process.platform,
  installPlugin: (source) => ipcRenderer.invoke("plugin:install", source),
  sendJob: (json) => ipcRenderer.invoke("bridge:job", json),
  status: () => ipcRenderer.invoke("bridge:status"),
  openExternal: (url) => ipcRenderer.invoke("open:external", url),
  onOAuth: (cb) => ipcRenderer.on("oauth", (_e, url) => cb(url)),
});
