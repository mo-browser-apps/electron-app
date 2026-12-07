import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "electron-vite"

// Builds src/main, src/preload and src/renderer into out/ (electron-vite's default layout).
export default defineConfig({
  main: {
    // Feedback is on only when both are set (src/main/feedback.ts).
    define: {
      __DROVER_FEEDBACK_URL__: JSON.stringify(process.env.DROVER_FEEDBACK_URL ?? ""),
      __DROVER_FEEDBACK_KEY__: JSON.stringify(process.env.DROVER_FEEDBACK_KEY ?? ""),
    },
  },
  preload: {},
  renderer: {
    resolve: { alias: { "@": resolve("src/renderer") } },
    plugins: [react(), tailwindcss()],
  },
})
