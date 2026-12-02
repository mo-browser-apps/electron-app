import packageJson from "../../package.json"
import { expect, test } from "./app"

test("the main window says hello and how to open Settings", async ({ launch }) => {
  const { app, window } = await launch()
  await expect(window.getByRole("main").getByText("Hello, world!", { exact: true })).toBeVisible()
  // The shortcut differs by platform (⌘, or Ctrl+,), so only the action is checked.
  await expect(window.getByRole("main").getByText(/to open Settings$/)).toBeVisible()
  // The window is named after package.json's productName at runtime.
  const title = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getTitle())
  expect(title).toBe(packageJson.productName)
})
