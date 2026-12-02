import * as React from "react"

import { HomeApp } from "@/components/home/home-app"
import { SettingsApp } from "@/components/settings/settings-app"
import { isMac } from "@/lib/platform"

// Gates the macOS-only titlebar insets and drag regions in index.css.
if (isMac) document.documentElement.dataset.platform = "mac"

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange)
  return () => window.removeEventListener("hashchange", onChange)
}

// Two windows load this renderer: the main window at `#/`, and the Settings window
// (src/main/settings.ts) at `#/settings/<section>`.
export default function App() {
  const hash = React.useSyncExternalStore(subscribe, () => window.location.hash)
  const [screen, section] = hash.replace(/^#\/?/, "").split("/")
  return screen === "settings" ? <SettingsApp section={section} /> : <HomeApp />
}
