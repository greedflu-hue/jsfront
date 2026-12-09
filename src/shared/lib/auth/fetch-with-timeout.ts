// Without this, an unreachable/hanging auth or registration endpoint leaves
// fetch pending indefinitely (a stalled connection never rejects on its
// own) — the caller's loading state (e.g. a "Submitting…" button) would
// never resolve. Matches App 1's axios REQUEST_TIMEOUT_MS (12s) on every
// auth-service call.
const REQUEST_TIMEOUT_MS = 12_000

export async function fetchWithTimeout(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("Request timed out. Please try again.")
    }
    throw err
  } finally {
    clearTimeout(timeout)
  }
}
