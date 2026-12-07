import { app } from "electron"

import type { Feedback, FeedbackCategory } from "../renderer/lib/ipc"

// Built in from the environment by electron.vite.config.ts.
declare const __DROVER_FEEDBACK_URL__: string
declare const __DROVER_FEEDBACK_KEY__: string

/**
 * Drover's release workflow sets DROVER_FEEDBACK_URL and DROVER_FEEDBACK_KEY when the app takes
 * feedback. Development and local builds have neither, so the menu and Settings hide Send Feedback.
 */
export const FEEDBACK_ENABLED = Boolean(__DROVER_FEEDBACK_URL__ && __DROVER_FEEDBACK_KEY__)

const MAX_TEXT = 5000
const MAX_EMAIL = 254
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
    (email === undefined || (typeof email === "string" && email.length <= MAX_EMAIL))
  )
}

/**
 * Sends what the user entered, with the app version, system and runtime and nothing else.
 * Resolves true when Drover accepted it.
 */
export async function sendFeedback({ text, category, email }: Feedback): Promise<boolean> {
  if (!FEEDBACK_ENABLED) return false
  try {
    const response = await fetch(__DROVER_FEEDBACK_URL__, {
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
    return response.status === 202
  } catch (error) {
    console.warn("Couldn't send feedback:", error)
    return false
  }
}
