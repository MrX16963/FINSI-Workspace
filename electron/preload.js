const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("finsiDesktop", {
  getStatus: () => ipcRenderer.invoke("desktop:get-status"),
  checkForUpdates: () => ipcRenderer.invoke("desktop:check-for-update"),
  installUpdate: () => ipcRenderer.invoke("desktop:install-update"),
  openExternal: (url) => ipcRenderer.send("desktop:open-external", url),
  onUpdateStatus: (callback) => {
    const listener = (_event, status) => callback(status);
    ipcRenderer.on("desktop:update-status", listener);
    return () => ipcRenderer.removeListener("desktop:update-status", listener);
  },
});
