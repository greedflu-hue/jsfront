import * as React from "react"

// Two switches for the playful extras (confetti, quips, mascots, easter
// eggs — see docs/handover.md section 12):
//
// 1. Language. The jokes are written for the Thai team, so Thai is the
//    default for everyone. Profile → Preferences → Language switches to an
//    English version (for e.g. the Korean partners) — rewritten, not
//    translated, and toned down where a joke only works between colleagues.
//    Stored per browser, like the on/off switch.
// 2. On/off. Each person can turn the extras off from their Profile
//    ("Fun Extras"). Stored per browser; on by default. Off means no
//    confetti, no fun toasts, no quips, and the plain icon instead of each
//    mascot — the app's normal behaviour is untouched either way.

export type FunLang = "th" | "en"

// Fired on either switch, so one subscription covers both.
const CHANGE_EVENT = "fun:enabled-change"

const LANG_KEY = "fun:lang"

export function funLang(): FunLang {
  try {
    return localStorage.getItem(LANG_KEY) === "en" ? "en" : "th"
  } catch {
    return "th"
  }
}

export function setFunLang(lang: FunLang) {
  try {
    localStorage.setItem(LANG_KEY, lang)
  } catch {
    // storage blocked — the choice just won't stick past this page
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

/** Picks the copy for the viewer's language: tf({ th: "…", en: "…" }). */
export function tf<T>(copy: { th: T; en: T }): T {
  return copy[funLang()]
}

const STORAGE_KEY = "fun:enabled"

export function isPlayful(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off"
  } catch {
    return true
  }
}

export function setPlayful(on: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off")
  } catch {
    // storage blocked — the switch just won't stick past this page
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

function subscribe(onChange: () => void) {
  // Same tab (setPlayful) and other tabs (storage event) both count.
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener("storage", onChange)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener("storage", onChange)
  }
}

/**
 * Whether the playful extras are on for this viewer — re-renders when
 * toggled, and when the language changes, so anything calling tf() during
 * render next to it picks up the new language without a reload.
 */
export function usePlayful(): boolean {
  React.useSyncExternalStore(subscribe, funLang, () => "th" as FunLang)
  return React.useSyncExternalStore(subscribe, isPlayful, () => true)
}

/** The viewer's joke language — re-renders when it changes. */
export function useFunLang(): FunLang {
  return React.useSyncExternalStore(subscribe, funLang, () => "th" as FunLang)
}
