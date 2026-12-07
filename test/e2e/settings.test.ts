import type { ElectronApplication, Page } from "@playwright/test"

import packageJson from "../../package.json"
import { expect, test } from "./app"

// Opens the Settings window the way a user does: ⌘, (Ctrl+, on Windows and Linux) in the main
// window. A key press sent to the page never reaches the native menu, but the page handles the
// same shortcut (src/renderer/components/home/home-app.tsx).
async function openSettings(app: ElectronApplication, window: Page): Promise<Page> {
  // A shortcut pressed before the main window has rendered reaches no handler.
  await expect(window.getByRole("main")).toBeVisible()
  const opened = app.waitForEvent("window")
  await window.keyboard.press("ControlOrMeta+,")
  const settings = await opened
  await expect(settings).toHaveURL(/#\/settings\/general$/)
  await expect(settings.getByRole("heading", { level: 1, name: "General" })).toBeVisible()
  return settings
}

// The main process applies the theme natively; pages get it as `prefers-color-scheme`.
function prefersDark(page: Page): Promise<boolean> {
  return page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches)
}

test("a theme picked in Settings applies to both windows and is kept after a relaunch", async ({ launch }) => {
  const { app, window } = await launch()
  const settings = await openSettings(app, window)
  await expect(settings.getByRole("radio", { name: "System" })).toBeChecked()

  // The cards are labels around visually hidden radios: clicking the card's caption selects it.
  await settings.getByText("Dark", { exact: true }).click()
  await expect(settings.getByRole("radio", { name: "Dark" })).toBeChecked()
  for (const page of [settings, window]) await expect.poll(() => prefersDark(page)).toBe(true)

  // The keyboard moves the choice too, and Light really turns both windows light.
  await settings.getByRole("radio", { name: "Dark" }).focus()
  await settings.keyboard.press("ArrowLeft")
  await expect(settings.getByRole("radio", { name: "Light" })).toBeChecked()
  for (const page of [settings, window]) await expect.poll(() => prefersDark(page)).toBe(false)

  await settings.getByText("Dark", { exact: true }).click()
  await expect(settings.getByRole("radio", { name: "Dark" })).toBeChecked()
  await app.close()

  const relaunched = await launch()
  await expect(relaunched.window.getByRole("main")).toBeVisible()
  expect(await prefersDark(relaunched.window)).toBe(true)
})

test("the Settings sidebar switches sections and About shows the app's name and version", async ({ launch }) => {
  const { app, window } = await launch()
  const settings = await openSettings(app, window)

  await settings.getByRole("link", { name: "About" }).click()
  await expect(settings.getByRole("heading", { level: 1, name: "About" })).toBeVisible()
  // Read from package.json by the main process, not written in the page.
  await expect(settings.getByRole("heading", { level: 2, name: packageJson.productName })).toBeVisible()
  await expect(settings.getByText(`Version ${packageJson.version}`)).toBeVisible()
  // A development build can't update or take feedback, so it offers neither.
  await expect(settings.getByRole("button", { name: /Check for Updates/ })).toHaveCount(0)
  await expect(settings.getByRole("button", { name: "Send Feedback" })).toHaveCount(0)

  await settings.getByRole("link", { name: "General" }).click()
  await expect(settings.getByRole("heading", { level: 1, name: "General" })).toBeVisible()
})
