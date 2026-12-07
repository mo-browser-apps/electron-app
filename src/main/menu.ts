import { app, BrowserWindow, Menu, type MenuItemConstructorOptions } from "electron"

import type { MenuCommand, MenuState } from "../renderer/lib/ipc"
import { FEEDBACK_ENABLED } from "./feedback"
import { openSettings } from "./settings"
import { checkForUpdates, UPDATES_ENABLED } from "./updates"

const isMac = process.platform === "darwin"

/**
 * The application menu. On macOS, About, Check for Updates, Send Feedback and Settings… are in the
 * app menu; on Windows and Linux, Settings… is in File and the others in Help. About opens
 * Settings on its About page. Reload and DevTools exist only in development.
 *
 * A command the renderer runs gets a `Command` value in src/renderer/lib/ipc.ts, an item here that
 * passes it to `runCommand` (src/main/index.ts sends it to the main window), and its enabled state
 * from `updateMenu`, which receives what the renderer reports through `ipc.menu.setState`.
 */
export function installAppMenu(runCommand: (command: MenuCommand) => void): void {
  const about: MenuItemConstructorOptions = {
    label: `About ${app.name}`,
    click: () => openSettings("about"),
  }
  const settings: MenuItemConstructorOptions = {
    label: "Settings…",
    accelerator: "CommandOrControl+,",
    click: () => openSettings("general"),
  }
  const updates: MenuItemConstructorOptions[] = UPDATES_ENABLED
    ? [
        {
          label: "Check for Updates…",
          click: () => void checkForUpdates(BrowserWindow.getFocusedWindow() ?? undefined, true),
        },
      ]
    : []
  const feedback: MenuItemConstructorOptions[] = FEEDBACK_ENABLED
    ? [{ label: "Send Feedback…", click: () => runCommand({ command: "sendFeedback" }) }]
    : []
  const help = [...updates, ...feedback]
  const view: MenuItemConstructorOptions[] = [
    { role: "resetZoom" },
    { role: "zoomIn" },
    { role: "zoomOut" },
    { type: "separator" },
    { role: "togglefullscreen" },
    ...(app.isPackaged
      ? []
      : [
          { type: "separator" } as const,
          { role: "reload" } as const,
          { role: "forceReload" } as const,
          { role: "toggleDevTools" } as const,
        ]),
  ]

  const template: MenuItemConstructorOptions[] = isMac
    ? [
        {
          role: "appMenu",
          submenu: [
            about,
            ...help,
            { type: "separator" },
            settings,
            { type: "separator" },
            { role: "services" },
            { type: "separator" },
            { role: "hide" },
            { role: "hideOthers" },
            { role: "unhide" },
            { type: "separator" },
            { role: "quit" },
          ],
        },
        { role: "fileMenu" },
        { role: "editMenu" },
        { label: "View", submenu: view },
        { role: "windowMenu" },
      ]
    : [
        { label: "File", submenu: [settings, { type: "separator" }, { role: "close" }] },
        { role: "editMenu" },
        { label: "View", submenu: view },
        { role: "help", submenu: [...help, ...(help.length ? [{ type: "separator" } as const] : []), about] },
      ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

/** Enables and labels the renderer's menu commands. Send Feedback… needs no guard. */
export function updateMenu(_state: MenuState): void {}
