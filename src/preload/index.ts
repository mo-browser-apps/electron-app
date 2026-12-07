import { contextBridge, ipcRenderer, type IpcRendererEvent } from "electron"

import type { Ipc, MenuCommand } from "../renderer/lib/ipc"

// The renderer's only way into the main process: one function per call, never ipcRenderer itself.
// Sandboxed, so this script can import nothing but `electron`.
const ipc: Ipc = {
  app: {
    getAppInfo: () => ipcRenderer.invoke("app:getAppInfo"),
    openSettings: (section) => ipcRenderer.invoke("app:openSettings", section),
    openFeedback: () => ipcRenderer.invoke("app:openFeedback"),
    sendFeedback: (feedback) => ipcRenderer.invoke("app:sendFeedback", feedback),
  },
  settings: {
    getSettings: () => ipcRenderer.invoke("settings:getSettings"),
    setCheckForUpdatesAutomatically: (enabled) =>
      ipcRenderer.invoke("settings:setCheckForUpdatesAutomatically", enabled),
    setTheme: (theme) => ipcRenderer.invoke("settings:setTheme", theme),
    checkForUpdates: () => ipcRenderer.invoke("settings:checkForUpdates"),
  },
  menu: {
    onCommand: (listener) => {
      const handler = (_event: IpcRendererEvent, command: MenuCommand) => listener(command)
      ipcRenderer.on("menu:command", handler)
      return () => {
        ipcRenderer.removeListener("menu:command", handler)
      }
    },
    setState: (state) => ipcRenderer.invoke("menu:setState", state),
    dispatch: (command) => ipcRenderer.invoke("menu:dispatch", command),
  },
}

contextBridge.exposeInMainWorld("ipc", ipc)
