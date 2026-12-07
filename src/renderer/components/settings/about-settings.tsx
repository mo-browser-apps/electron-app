import * as React from "react"

import { FeedbackDialog } from "@/components/feedback/feedback-dialog"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { ipc, type AppInfo, type Settings } from "@/lib/ipc"

/**
 * Settings → About: the app's name and version, read by the main process from package.json, Check
 * for Updates in a build that can update, and Send Feedback in a build that takes feedback.
 */
export function AboutSettings() {
  const [info, setInfo] = React.useState<AppInfo | null>(null)
  const [settings, setSettings] = React.useState<Settings | null>(null)
  const [checking, setChecking] = React.useState(false)
  const [feedbackOpen, setFeedbackOpen] = React.useState(false)

  React.useEffect(() => {
    ipc.app
      .getAppInfo()
      .then(setInfo)
      .catch((error: unknown) => console.warn("Couldn't read the app info:", error))
    ipc.settings
      .getSettings()
      .then(setSettings)
      .catch((error: unknown) => console.warn("Couldn't load the settings:", error))
  }, [])

  function checkForUpdates() {
    setChecking(true)
    // The main process reports the outcome (up to date, update available, error) in dialogs.
    ipc.settings
      .checkForUpdates()
      .catch((error: unknown) => console.warn("Couldn't check for updates:", error))
      .finally(() => setChecking(false))
  }

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 px-4 py-5 text-center">
      {info ? (
        <div className="flex flex-col items-center gap-1">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">{info.name}</h2>
          <p className="text-xs text-muted-foreground">
            Version {info.version}
            {info.architecture && ` (${info.architecture})`}
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-3 w-28" />
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-2 empty:hidden">
        {settings?.updatesEnabled && (
          <Button variant="secondary" size="sm" disabled={checking} onClick={checkForUpdates}>
            {checking && <Spinner data-icon="inline-start" />}
            Check for Updates…
          </Button>
        )}
        {settings?.feedbackEnabled && (
          <Button variant="secondary" size="sm" onClick={() => setFeedbackOpen(true)}>
            Send Feedback
          </Button>
        )}
      </div>
      <FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </div>
  )
}
