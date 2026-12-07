import { app, ipcMain, type BrowserWindow } from "electron"

import type { AppInfo, MenuCommand, SettingsSection } from "../renderer/lib/ipc"
import { isFeedback, sendFeedback } from "./feedback"
import { installAppMenu, updateMenu } from "./menu"
import { guardNavigation } from "./navigation"
import {
  checkForUpdatesAutomatically,
  closeSettings,
  loadSettings,
  openSettings,
  registerSettingsIpc,
} from "./settings"
import { checkForUpdates } from "./updates"
import { createWindow } from "./window"

// One resizable main window and the Settings window (src/main/settings.ts). The window titles and
// About read the app's name and version from package.json at runtime (`app.name`, `app.getVersion()`).

guardNavigation()

let mainWindow: BrowserWindow | null = null

function createMainWindow(): BrowserWindow {
  // A small starter window for the "Hello, world!" screen. Change both sizes when the app gets
  // real content: the minimum is the smallest size the renderer still lays out at.
  const win = createWindow("/", {
    title: app.name,
    width: 540,
    height: 360,
    minWidth: 360,
    minHeight: 240,
  })
  // A single-window app: closing the main window quits, Settings included.
  win.on("closed", () => {
    mainWindow = null
    closeSettings()
    app.quit()
  })
  return win
}

/** "Version 1.0.0 (Apple Silicon)" on the About page. */
function architectureLabel(): string {
  if (process.platform === "darwin") return process.arch === "arm64" ? "Apple Silicon" : "Intel"
  if (process.arch === "arm64") return "ARM64"
  return process.arch === "x64" ? "64-bit" : ""
}

ipcMain.handle(
  "app:getAppInfo",
  (): AppInfo => ({ name: app.name, version: app.getVersion(), architecture: architectureLabel() }),
)
ipcMain.handle("app:openSettings", (_event, section: unknown) => {
  openSettings(section === "about" ? "about" : ("general" satisfies SettingsSection))
})
ipcMain.handle("app:sendFeedback", (_event, feedback: unknown) => {
  if (!isFeedback(feedback)) throw new Error("Invalid feedback")
  return sendFeedback(feedback)
})
ipcMain.handle("menu:setState", (_event, state) => updateMenu(state))

/** Runs a menu command in the main window, brought forward. */
function runInMainWindow(command: MenuCommand): void {
  if (!mainWindow) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
  mainWindow.webContents.send("menu:command", command)
}
// From a window without the app's data (Settings).
ipcMain.handle("menu:dispatch", (_event, command: MenuCommand) => runInMainWindow(command))
registerSettingsIpc()

void app.whenReady().then(() => {
  loadSettings()
  installAppMenu(runInMainWindow)
  mainWindow = createMainWindow()
  if (checkForUpdatesAutomatically()) {
    // Not during launch: give the window time to load first.
    setTimeout(() => void checkForUpdates(mainWindow ?? undefined, false), 10_000)
  }
})
