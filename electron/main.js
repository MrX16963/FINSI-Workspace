const { app, BrowserWindow, ipcMain, shell } = require("electron");
const { autoUpdater } = require("electron-updater");
const { spawn } = require("child_process");
const fs = require("fs");
const http = require("http");
const net = require("net");
const path = require("path");

let mainWindow;
let nextServer;
let desktopPort;

function loadDesktopEnv() {
  const candidates = [
    path.join(app.getPath("userData"), "finsi.env"),
    path.join(process.resourcesPath || app.getAppPath(), ".env.local"),
  ];
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
      if (!match) continue;
      const value = match[2].replace(/^["']|["']$/g, "");
      if (!process.env[match[1]]) process.env[match[1]] = value;
    }
  }
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

function waitForServer(url, attempts = 100) {
  return new Promise((resolve, reject) => {
    const tryRequest = (remaining) => {
      const request = http.get(url, (response) => {
        response.resume();
        resolve();
      });
      request.on("error", () => {
        if (remaining <= 0) reject(new Error("FINSI local server did not start"));
        else setTimeout(() => tryRequest(remaining - 1), 100);
      });
      request.setTimeout(1000, () => request.destroy());
    };
    tryRequest(attempts);
  });
}

async function startNextServer() {
  loadDesktopEnv();
  desktopPort = await getFreePort();
  const nextRoot = app.isPackaged
    ? path.join(process.resourcesPath, "nextjs")
    : path.join(app.getAppPath(), ".next", "standalone");
  const serverScript = path.join(nextRoot, "server.js");
  if (!fs.existsSync(serverScript)) {
    throw new Error("Desktop backend is missing. Run npm run desktop:prepare.");
  }
  nextServer = spawn(process.execPath, [serverScript], {
    cwd: nextRoot,
    env: {
      ...process.env,
      HOSTNAME: "127.0.0.1",
      PORT: String(desktopPort),
    },
    stdio: "pipe",
  });
  nextServer.on("error", (error) => console.error("Local server error:", error.message));
  nextServer.stderr.on("data", (data) => console.error(String(data).trim()));
  await waitForServer(`http://127.0.0.1:${desktopPort}/`);
  return `http://127.0.0.1:${desktopPort}/`;
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    title: "FINSI",
    icon: app.isPackaged ? undefined : path.join(app.getAppPath(), "build", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const startUrl = app.isPackaged
    ? await startNextServer()
    : "http://127.0.0.1:3000";
  await mainWindow.loadURL(startUrl);
  mainWindow.on("closed", () => { mainWindow = null; });
}

function sendUpdateStatus(status) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("desktop:update-status", status);
  }
}

function configureUpdates() {
  if (!app.isPackaged) {
    autoUpdater.autoDownload = false;
    return;
  }
  autoUpdater.autoDownload = true;
  autoUpdater.on("checking-for-update", () => sendUpdateStatus({ state: "checking" }));
  autoUpdater.on("update-available", (info) => sendUpdateStatus({ state: "available", version: info.version }));
  autoUpdater.on("update-not-available", (info) => sendUpdateStatus({ state: "current", version: info.version }));
  autoUpdater.on("download-progress", (progress) => sendUpdateStatus({ state: "downloading", percent: progress.percent }));
  autoUpdater.on("update-downloaded", (info) => sendUpdateStatus({ state: "downloaded", version: info.version }));
  autoUpdater.on("error", (error) => sendUpdateStatus({ state: "error", message: error.message }));
  setTimeout(() => autoUpdater.checkForUpdates().catch(() => undefined), 5000);
}

ipcMain.handle("desktop:get-status", () => ({
  isDesktop: true,
  version: app.getVersion(),
}));

ipcMain.handle("desktop:check-for-update", async () => {
  if (!app.isPackaged) return { state: "unavailable", message: "Updates are disabled in development." };
  try {
    await autoUpdater.checkForUpdates();
    return { state: "checking" };
  } catch (error) {
    return { state: "error", message: error instanceof Error ? error.message : "Update check failed." };
  }
});

ipcMain.handle("desktop:install-update", () => {
  if (app.isPackaged) autoUpdater.quitAndInstall(false, true);
});

ipcMain.on("desktop:open-external", (_event, url) => {
  if (typeof url === "string" && /^https?:\/\//.test(url)) shell.openExternal(url);
});

app.whenReady().then(async () => {
  configureUpdates();
  await createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}).catch((error) => {
  console.error(error);
  app.quit();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
  if (nextServer && !nextServer.killed) nextServer.kill();
});
