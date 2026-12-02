import { join } from "node:path"
import { app, BrowserWindow, type BrowserWindowConstructorOptions } from "electron"

const isMac = process.platform === "darwin"

/**
 * A window showing the renderer at `route` (`/` or `/settings/<section>`), with the app's security
 * defaults. On macOS the titlebar is hidden and the traffic lights sit on the renderer's 48px
 * toolbar baseline: y = (48 − 14) / 2 = 17. The renderer reserves their box with
 * --titlebar-inset and --titlebar-traffic-width in src/renderer/index.css; change them together.
 */
export function createWindow(route: string, options: BrowserWindowConstructorOptions): BrowserWindow {
  const win = new BrowserWindow({
    show: false,
    useContentSize: true,
    ...(isMac ? { titleBarStyle: "hidden", trafficLightPosition: { x: 19, y: 17 } } : {}),
    ...options,
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  })
  // The main process names each window (`options.title`); the page has no <title>.
  win.on("page-title-updated", (event) => event.preventDefault())
  win.once("ready-to-show", () => win.show())
  loadRoute(win, route)
  return win
}

export function loadRoute(win: BrowserWindow, route: string): void {
  // `electron-vite dev` serves the renderer with hot reload; builds load it from out/renderer.
  const devServer = process.env.ELECTRON_RENDERER_URL
  if (!app.isPackaged && devServer) void win.loadURL(`${devServer}#${route}`)
  else void win.loadFile(join(__dirname, "../renderer/index.html"), { hash: route })
}
