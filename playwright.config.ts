import { defineConfig } from "@playwright/test"

// The tests launch the built app (out/), so run them with `npm test`, which builds first.
export default defineConfig({
  testDir: "test/e2e",
  // Each test's output folder holds its app's user data; keep it only when the test fails.
  preserveOutput: "failures-only",
  reporter: "list",
})
