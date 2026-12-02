import * as React from "react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { ipc, type AppInfo } from "@/lib/ipc"

/**
 * Settings → About: the app's name and version, read by the main process from package.json, and
 * Check for Updates in a build that can update.
 */
export function AboutSettings() {
  const [info, setInfo] = React.useState<AppInfo | null>(null)
  const [updatesEnabled, setUpdatesEnabled] = React.useState(false)
  const [checking, setChecking] = React.useState(false)

  React.useEffect(() => {
    ipc.app
      .getAppInfo()
      .then(setInfo)
      .catch((error: unknown) => console.warn("Couldn't read the app info:", error))
    ipc.settings
      .getSettings()
      .then((settings) => setUpdatesEnabled(settings.updatesEnabled))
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
      {updatesEnabled && (
        <Button variant="secondary" size="sm" disabled={checking} onClick={checkForUpdates}>
          {checking && <Spinner data-icon="inline-start" />}
          Check for Updates…
        </Button>
      )}
    </div>
  )
}
