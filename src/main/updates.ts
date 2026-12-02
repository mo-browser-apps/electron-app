import { existsSync } from "node:fs"
import { join } from "node:path"
import { app, dialog, type BrowserWindow, type MessageBoxOptions } from "electron"
import { autoUpdater } from "electron-updater"

/**
 * electron-builder writes app-update.yml into a packaged app when its config has `publish`. The
 * repository has none: Drover adds it to each release build. Development and local builds
 * therefore have no updates, and Settings hides the update controls.
 */
export const UPDATES_ENABLED =
  app.isPackaged && existsSync(join(process.resourcesPath, "app-update.yml"))

let checking = false

function show(parent: BrowserWindow | undefined, options: MessageBoxOptions) {
  return parent && !parent.isDestroyed()
    ? dialog.showMessageBox(parent, options)
    : dialog.showMessageBox(options)
}

/**
 * Checks the update server and offers to download and install a newer version. `interactive`
 * (the menu item and the About button) also reports "up to date" and errors; the background
 * check stays silent unless there is an update.
 */
export async function checkForUpdates(
  parent: BrowserWindow | undefined,
  interactive: boolean,
): Promise<void> {
  if (!UPDATES_ENABLED || checking) return
  checking = true
  let failure = "Couldn't check for updates"
  try {
    autoUpdater.autoDownload = false
    const result = await autoUpdater.checkForUpdates()
    if (!result?.isUpdateAvailable) {
      if (interactive)
        await show(parent, {
          type: "info",
          message: `${app.name} is up to date`,
          detail: `Version ${app.getVersion()} is the latest version.`,
        })
      return
    }
    const { version } = result.updateInfo
    const offer = await show(parent, {
      type: "info",
      message: `${app.name} ${version} is available`,
      detail: `You have version ${app.getVersion()}. Download and install the update now?`,
      buttons: ["Download", "Later"],
      defaultId: 0,
      cancelId: 1,
    })
    if (offer.response !== 0) return

    interactive = true
    failure = "Couldn't download the update"
    await autoUpdater.downloadUpdate()
    const restart = await show(parent, {
      type: "info",
      message: `${app.name} ${version} is ready to install`,
      detail: `Restart ${app.name} to finish updating.`,
      buttons: ["Restart Now", "Later"],
      defaultId: 0,
      cancelId: 1,
    })
    // "Later" installs it when the app quits.
    if (restart.response === 0) autoUpdater.quitAndInstall()
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    if (interactive) await show(parent, { type: "error", message: failure, detail })
    else console.warn("Background update check failed:", detail)
  } finally {
    checking = false
  }
}
