import * as React from "react"

import { ThemePicker } from "@/components/settings/theme-picker"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"
import { ipc, type Settings, type Theme } from "@/lib/ipc"

/** A settings section's surface: a borderless card on the --settings-section tint (index.css). */
function SectionCard({ children }: { children: React.ReactNode }) {
  return (
    <Card size="sm" className="border-none bg-settings-section">
      <CardContent className="select-none">{children}</CardContent>
    </Card>
  )
}

export function GeneralSettings() {
  const [settings, setSettings] = React.useState<Settings | null>(null)

  React.useEffect(() => {
    ipc.settings
      .getSettings()
      .then(setSettings)
      .catch((error: unknown) => console.warn("Couldn't load the settings:", error))
  }, [])

  function save(change: Promise<Settings>) {
    change.then(setSettings).catch((error: unknown) => console.warn("Couldn't save the setting:", error))
  }

  return (
    <div className="flex flex-col gap-8 px-4 py-5">
      {/* Only a build that can update (a packaged release) shows its update setting. */}
      {settings?.updatesEnabled && (
        <section className="flex flex-col gap-3">
          <SectionCard>
            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor="check-for-updates">Check for updates automatically</FieldLabel>
                <FieldDescription>Look for a newer version when the app starts.</FieldDescription>
              </FieldContent>
              <Switch
                id="check-for-updates"
                checked={settings.checkForUpdatesAutomatically}
                onCheckedChange={(checked) => save(ipc.settings.setCheckForUpdatesAutomatically(checked))}
              />
            </Field>
          </SectionCard>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="px-3 text-sm font-medium">Appearance</h2>
        <SectionCard>
          {/* The label on the left, the cards against the right edge. `flex-wrap`: the cards move
              below the label only once they no longer fit beside it. */}
          <Field
            orientation="horizontal"
            className="flex-wrap items-start justify-between gap-x-4 gap-y-3 *:data-[slot=field-label]:flex-none"
          >
            <FieldTitle id="theme-label" className="w-auto shrink-0">
              Theme
            </FieldTitle>
            <ThemePicker
              labelledBy="theme-label"
              theme={settings?.theme ?? null}
              onThemeChange={(theme: Theme) => save(ipc.settings.setTheme(theme))}
            />
          </Field>
        </SectionCard>
      </section>
    </div>
  )
}
