import { readFileSync, renameSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { app, ipcMain, nativeTheme, type BrowserWindow } from "electron"

import type { Settings, SettingsSection, Theme } from "../renderer/lib/ipc"
import { FEEDBACK_ENABLED } from "./feedback"
import { checkForUpdates, UPDATES_ENABLED } from "./updates"
import { createWindow, loadRoute } from "./window"

/**
 * The app-level settings, kept in settings.json in the user data folder, and the Settings window
 * that edits them. The renderer draws the window at `#/settings/<section>`
 * (src/renderer/components/settings).
 */

type Stored = { theme: Theme; checkForUpdatesAutomatically: boolean }

let stored: Stored = { theme: "system", checkForUpdatesAutomatically: true }

const isTheme = (value: unknown): value is Theme =>
  value === "system" || value === "light" || value === "dark"

const settingsFile = () => join(app.getPath("userData"), "settings.json")

/** Reads the saved settings and applies the theme; call once the app is ready. */
export function loadSettings(): void {
  try {
    const saved = JSON.parse(readFileSync(settingsFile(), "utf8"))
    if (isTheme(saved.theme)) stored.theme = saved.theme
    if (typeof saved.checkForUpdatesAutomatically === "boolean")
      stored.checkForUpdatesAutomatically = saved.checkForUpdatesAutomatically
  } catch {
    // No file yet (first launch) or an unreadable one: the defaults apply.
  }
  // Every window follows it as `prefers-color-scheme`, and so do native menus and dialogs.
  nativeTheme.themeSource = stored.theme
}

function save(change: Partial<Stored>): void {
  stored = { ...stored, ...change }
  // Written whole, then renamed, so a crash mid-write can't leave a truncated file.
  const file = settingsFile()
  writeFileSync(`${file}.tmp`, JSON.stringify(stored, null, 2))
  renameSync(`${file}.tmp`, file)
}

export function checkForUpdatesAutomatically(): boolean {
  return UPDATES_ENABLED && stored.checkForUpdatesAutomatically
}

function currentSettings(): Settings {
  return {
    checkForUpdatesAutomatically: checkForUpdatesAutomatically(),
    updatesEnabled: UPDATES_ENABLED,
    feedbackEnabled: FEEDBACK_ENABLED,
    theme: stored.theme,
  }
}

let settingsWindow: BrowserWindow | null = null

/** Opens the Settings window on `section`, or brings the open one forward and switches to it. */
export function openSettings(section: SettingsSection): void {
  const route = `/settings/${section}`
  if (settingsWindow) {
    loadRoute(settingsWindow, route)
    if (settingsWindow.isMinimized()) settingsWindow.restore()
    settingsWindow.show()
    settingsWindow.focus()
    return
  }
  // A compact preferences window, resizable down to the size where every section still lays out.
  const win = createWindow(route, {
    title: "Settings",
    width: 560,
    height: 600,
    minWidth: 520,
    minHeight: 400,
  })
  // Windows and Linux: the menu bar belongs to the main window.
  win.removeMenu()
  win.on("closed", () => {
    settingsWindow = null
  })
  settingsWindow = win
}

export function closeSettings(): void {
  settingsWindow?.close()
}

export function registerSettingsIpc(): void {
  ipcMain.handle("settings:getSettings", () => currentSettings())
  ipcMain.handle("settings:setCheckForUpdatesAutomatically", (_event, enabled: unknown) => {
    if (typeof enabled !== "boolean") throw new Error("Invalid setting")
    save({ checkForUpdatesAutomatically: enabled })
    return currentSettings()
  })
  ipcMain.handle("settings:setTheme", (_event, theme: unknown) => {
    if (!isTheme(theme)) throw new Error("Invalid theme")
    save({ theme })
    nativeTheme.themeSource = theme
    return currentSettings()
  })
  ipcMain.handle("settings:checkForUpdates", () => checkForUpdates(settingsWindow ?? undefined, true))
}
