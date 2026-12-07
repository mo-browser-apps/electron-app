import * as React from "react"

import { FeedbackDialog } from "@/components/feedback/feedback-dialog"
import { Kbd } from "@/components/ui/kbd"
import { ipc } from "@/lib/ipc"
import { hasModKey, MOD } from "@/lib/platform"

function openSettings() {
  ipc.app.openSettings("general").catch((error: unknown) => {
    console.warn("Couldn't open Settings:", error)
  })
}

/**
 * The main window (`#/`): an empty 48px toolbar on the traffic lights' baseline, and
 * "Hello, world!" in the middle, with a hint for opening Settings. Replace the content with the
 * app; keep the toolbar's drag region and the Settings shortcut.
 */
export function HomeApp() {
  const [feedbackOpen, setFeedbackOpen] = React.useState(false)

  React.useEffect(
    () =>
      ipc.menu.onCommand(({ command }) => {
        if (command === "sendFeedback") setFeedbackOpen(true)
      }),
    [],
  )

  // Settings: the menu binds ⌘, too, but a key press sent to the page (an e2e test) never reaches
  // a native menu. Opening Settings twice only focuses it.
  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "," && hasModKey(event) && !event.shiftKey && !event.altKey) {
        event.preventDefault()
        openSettings()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <div className="flex h-svh flex-col bg-background">
      {/* Flush to the top, under the macOS traffic lights; the empty bar drags the window. Put
          toolbar controls here, right of --titlebar-traffic-width. */}
      <header className="app-drag-region flex h-12 shrink-0 items-center gap-2 px-2 pl-[max(0.5rem,calc(var(--titlebar-traffic-width)+0.5rem))]" />

      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 overflow-y-auto p-6 text-center">
        <p className="text-sm">Hello, world!</p>
        {/* ⌘, on macOS, Ctrl+, on Windows and Linux: the shortcut the menu and the handler above bind. */}
        <p className="text-xs text-muted-foreground">
          Press <Kbd>{MOD},</Kbd> to open Settings
        </p>
      </main>
      <FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </div>
  )
}
