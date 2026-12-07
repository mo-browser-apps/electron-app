/**
 * The renderer's calls into the main process. src/preload/index.ts implements `Ipc` over Electron
 * IPC and exposes it as `window.ipc`; src/main registers a handler per call. To add a call, extend
 * `Ipc` here, then add it to the preload script and register its handler in src/main.
 */

export type Theme = "system" | "light" | "dark"

export type SettingsSection = "general" | "about"

/** The app's identity, read by the main process at runtime (package.json `productName` and `version`). */
export type AppInfo = {
  name: string
  version: string
  /** "Apple Silicon", "Intel", "64-bit" or "ARM64"; empty when unknown. */
  architecture: string
}

/** The app-level settings the main process owns (it needs them before any window loads). */
export type Settings = {
  checkForUpdatesAutomatically: boolean
  /** Whether this build can update: a packaged release build. Without it, Settings hides the update controls. */
  updatesEnabled: boolean
  /** Whether this build takes feedback: a Drover release of an app with feedback on. Without it, Send Feedback is hidden. */
  feedbackEnabled: boolean
  theme: Theme
}

export type FeedbackCategory = "bug" | "feature" | "question" | "other"

/** What the user entered in the feedback form. The main process adds the app version and system. */
export type Feedback = {
  /** Up to 5,000 characters. */
  text: string
  category?: FeedbackCategory
  /** Only what the user typed in the optional email field. */
  email?: string
}

/** How sending went: `refused` when Drover answered but didn't take it, `offline` without an answer. */
export type FeedbackResult = "sent" | "refused" | "offline"

/** A command the application menu sends to the main window. The template has none yet. */
export type Command = never

export type MenuCommand = { command: Command }

/** What the renderer is showing, so the menu can enable its items. Add one field per guard. */
export type MenuState = {
  /** The main screen has loaded and can run commands. */
  ready: boolean
  /** A dialog is open; no command runs behind it. */
  modal: boolean
}

export interface Ipc {
  app: {
    getAppInfo(): Promise<AppInfo>
    /** Opens the Settings window (or focuses it) on `section`. */
    openSettings(section: SettingsSection): Promise<void>
    /** Opens the Send Feedback window (or focuses it, with its draft). */
    openFeedback(): Promise<void>
    /** Sends the feedback to Drover. */
    sendFeedback(feedback: Feedback): Promise<FeedbackResult>
  }
  settings: {
    getSettings(): Promise<Settings>
    setCheckForUpdatesAutomatically(enabled: boolean): Promise<Settings>
    setTheme(theme: Theme): Promise<Settings>
    /** Checks now and reports the outcome in native dialogs. */
    checkForUpdates(): Promise<void>
  }
  menu: {
    /** Calls `listener` for each command chosen from the menu; returns a function that stops it. */
    onCommand(listener: (command: MenuCommand) => void): () => void
    setState(state: MenuState): Promise<void>
    /** Runs a command in the main window as if it were chosen from the menu, and brings it forward. */
    dispatch(command: MenuCommand): Promise<void>
  }
}

declare global {
  interface Window {
    ipc: Ipc
  }
}

export const ipc = window.ipc
