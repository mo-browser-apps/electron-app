import { app, net, type BrowserWindow } from "electron"

import { isFeedbackEmail } from "../renderer/lib/email"
import type { Feedback, FeedbackCategory, FeedbackResult } from "../renderer/lib/ipc"
import { createWindow } from "./window"

// Built in from the environment by electron.vite.config.ts.
declare const __DROVER_FEEDBACK_URL__: string
declare const __DROVER_FEEDBACK_KEY__: string

/**
 * Drover's release workflow sets DROVER_FEEDBACK_URL and DROVER_FEEDBACK_KEY when the app takes
 * feedback. Development and local builds have neither, so the menu and Settings hide Send Feedback.
 *
 * The window (`#/feedback`, src/renderer/components/feedback) collects the message; this module
 * sends it with the app version, system and runtime, and nothing else.
 */
export const FEEDBACK_ENABLED = Boolean(__DROVER_FEEDBACK_URL__ && __DROVER_FEEDBACK_KEY__)

const MAX_TEXT = 5000
const CATEGORIES: unknown[] = ["bug", "feature", "question", "other"] satisfies FeedbackCategory[]
const OS = { darwin: "macos", win32: "windows", linux: "linux" } as const
const ARCH = { x64: "x64", arm64: "arm64" } as const

export function isFeedback(value: unknown): value is Feedback {
  if (typeof value !== "object" || value === null) return false
  const { text, category, email } = value as Record<string, unknown>
  return (
    typeof text === "string" &&
    text.trim() !== "" &&
    text.length <= MAX_TEXT &&
    (category === undefined || CATEGORIES.includes(category)) &&
    (email === undefined || (typeof email === "string" && isFeedbackEmail(email)))
  )
}

let feedbackWindow: BrowserWindow | null = null

/** Opens the Send Feedback window, or brings the open one forward with its draft. */
export function openFeedback(): void {
  if (!FEEDBACK_ENABLED) return
  if (feedbackWindow) {
    if (feedbackWindow.isMinimized()) feedbackWindow.restore()
    feedbackWindow.show()
    feedbackWindow.focus()
    return
  }
  // A small fixed-size form with the native titlebar on every platform; centered by default.
  const win = createWindow("/feedback", {
    title: "Send Feedback",
    width: 440,
    height: 560,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    titleBarStyle: "default",
  })
  // Windows and Linux: the menu bar belongs to the main window.
  win.removeMenu()
  win.on("closed", () => {
    feedbackWindow = null
  })
  feedbackWindow = win
}

/** Sends one message to Drover, which takes it with a 202. */
export async function sendFeedback({ text, category, email }: Feedback): Promise<FeedbackResult> {
  if (!FEEDBACK_ENABLED) return "refused"
  try {
    // Chromium's network stack, like the updater: it uses the system's proxy and certificates.
    const response = await net.fetch(__DROVER_FEEDBACK_URL__, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        type: "feedback",
        key: __DROVER_FEEDBACK_KEY__,
        version: app.getVersion(),
        system: {
          os: OS[process.platform as keyof typeof OS],
          arch: ARCH[process.arch as keyof typeof ARCH],
          // Drover refuses empty values; leave out what the system doesn't report.
          version: process.getSystemVersion() || undefined,
          locale: app.getLocale() || undefined,
        },
        runtime: { electron: process.versions.electron, chromium: process.versions.chrome },
        text,
        category,
        email: email?.trim() || undefined,
      }),
      signal: AbortSignal.timeout(30_000),
    })
    return response.status === 202 ? "sent" : "refused"
  } catch (error) {
    console.warn("Couldn't send feedback:", error)
    return "offline"
  }
}
