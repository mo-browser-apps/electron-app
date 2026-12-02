export const isMac = navigator.userAgent.includes("Mac")

/** The shortcut modifier as shown in hints: ⌘ on macOS, Ctrl+ elsewhere. */
export const MOD = isMac ? "⌘" : "Ctrl+"

/** ⌘ on macOS, Ctrl on Windows/Linux — and not both, so Ctrl+key on a Mac stays an editing key. */
export function hasModKey(event: KeyboardEvent): boolean {
  return isMac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey
}
