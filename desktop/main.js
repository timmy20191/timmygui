// Timmy GUI: de Windows-app.
// Opent je website in een eigen venster en verbindt met Roblox Studio via de plugin.
const { app, BrowserWindow, ipcMain, shell, Menu } = require("electron");
const path = require("path");
const fs = require("fs");
const os = require("os");
const http = require("http");

const CONFIG = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8"));
const APP_URL = CONFIG.appUrl;
const APP_ORIGIN = new URL(APP_URL).origin;
const PORT = 34999;

let win = null;
let pendingOAuth = null;

// Eén venster tegelijk; inlog-links (timmygui://) komen bij dat venster terecht.
if (!app.requestSingleInstanceLock()) app.quit();
if (process.defaultApp && process.argv.length >= 2) {
  app.setAsDefaultProtocolClient("timmygui", process.execPath, [path.resolve(process.argv[1])]);
} else {
  app.setAsDefaultProtocolClient("timmygui");
}
function handleDeepLink(url) {
  if (!url || !url.startsWith("timmygui://")) return;
  if (win && !win.webContents.isLoading()) win.webContents.send("oauth", url);
  else pendingOAuth = url;
  if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
}
app.on("second-instance", (_e, argv) => handleDeepLink(argv.find((a) => a.startsWith("timmygui://"))));
app.on("open-url", (e, url) => { e.preventDefault(); handleDeepLink(url); });

// ---------- Roblox Studio-brug ----------
let job = '{"id":0}';
let lastHit = 0;
let seen = null;
let bridgeError = "";
function serve(host) {
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, "http://localhost");
    if (u.pathname === "/job") {
      lastHit = Date.now();
      const s = u.searchParams.get("seen");
      if (s) seen = s;
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(job);
      return;
    }
    res.writeHead(404); res.end();
  });
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") bridgeError = "Poort 34999 is al bezet. Staat de app misschien twee keer open?";
  });
  server.listen(PORT, host);
}

function pluginFolder() {
  if (process.platform === "win32") return path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"), "Roblox", "Plugins");
  return path.join(os.homedir(), "Documents", "Roblox", "Plugins");
}

ipcMain.handle("bridge:job", (_e, json) => {
  if (typeof json !== "string" || json.length > 3_000_000) throw new Error("bad job");
  JSON.parse(json);
  job = json;
  return true;
});
ipcMain.handle("bridge:status", () => ({ lastHit, seen, error: bridgeError }));
ipcMain.handle("plugin:install", (_e, source) => {
  if (typeof source !== "string" || !source.includes("Timmy GUI") || source.length > 500_000) throw new Error("bad plugin");
  const dir = pluginFolder();
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "TimmyGui.lua");
  fs.writeFileSync(file, source, "utf8");
  return { path: file };
});
ipcMain.handle("open:external", (_e, url) => {
  if (typeof url === "string" && /^https:\/\//.test(url)) return shell.openExternal(url);
});

// ---------- venster ----------
function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 760,
    minHeight: 560,
    title: "Timmy GUI",
    backgroundColor: "#0b0b0c",
    icon: path.join(__dirname, "build", "icon.png"),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: true,
    },
  });
  Menu.setApplicationMenu(null);
  // Alleen je eigen website in het venster; andere links openen in je browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e, url) => {
    if (new URL(url).origin !== APP_ORIGIN) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); }
  });
  win.webContents.on("did-finish-load", () => {
    if (pendingOAuth) { win.webContents.send("oauth", pendingOAuth); pendingOAuth = null; }
  });
  win.webContents.on("did-fail-load", (_e, code, desc, url, isMain) => {
    if (!isMain) return;
    win.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(
      '<body style="font-family:system-ui;background:#0b0b0c;color:#eee;display:grid;place-items:center;height:100vh;margin:0;text-align:center">' +
      '<div><h2>Geen verbinding</h2><p>Timmy GUI heeft internet nodig. Controleer je verbinding.</p>' +
      '<p><a style="color:#fff" href="' + APP_URL + '">Opnieuw proberen</a></p></div></body>'));
  });
  win.loadURL(APP_URL);
}

app.whenReady().then(() => {
  serve("127.0.0.1");
  serve("::1");
  createWindow();
  handleDeepLink(process.argv.find((a) => a.startsWith("timmygui://")));
});
app.on("window-all-closed", () => app.quit());
