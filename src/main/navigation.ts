import { app, shell } from "electron"

function isExternalUrl(url: string): boolean {
  return /^(https?|mailto):/i.test(url)
}

/** Links open in the user's browser; no window navigates away from the app or opens another one. */
export function guardNavigation(): void {
  app.on("web-contents-created", (_event, contents) => {
    contents.setWindowOpenHandler(({ url }) => {
      if (isExternalUrl(url)) void shell.openExternal(url)
      return { action: "deny" }
    })
    contents.on("will-navigate", (event) => {
      // Reloading the app's own page (Vite does on some edits in development) is allowed.
      if (event.url.split("#")[0] === contents.getURL().split("#")[0]) return
      event.preventDefault()
      if (isExternalUrl(event.url)) void shell.openExternal(event.url)
    })
  })
}
