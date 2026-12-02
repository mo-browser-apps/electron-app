import { _electron as electron, test as base, type ElectronApplication, type Page } from "@playwright/test"

export { expect } from "@playwright/test"

type Launched = { app: ElectronApplication; window: Page }

/**
 * `launch()` starts the built app with a fresh user data folder for the test; a second call in the
 * same test starts it again on the same folder, as a relaunch does. Every launched app is closed.
 */
export const test = base.extend<{ launch: () => Promise<Launched> }>({
  launch: async ({}, use, testInfo) => {
    const apps: ElectronApplication[] = []
    await use(async () => {
      const app = await electron.launch({
        args: [".", `--user-data-dir=${testInfo.outputPath("user-data")}`],
        // The app sets the theme itself (nativeTheme); Playwright would otherwise emulate light.
        colorScheme: null,
      })
      apps.push(app)
      return { app, window: await app.firstWindow() }
    })
    for (const app of apps) await app.close()
  },
})
