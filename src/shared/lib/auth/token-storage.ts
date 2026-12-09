// Key names match src/shared/api/axios-instance.ts, which already reads
// "auth_token" from localStorage and redirects to /login on a 401.
const ACCESS_TOKEN_KEY = "auth_token"
const ACCESS_TOKEN_EXPIRES_AT_KEY = "auth_token_expires_at"

// AuthProvider reads this during render (its initial useState), which also
// runs in Node during TanStack Start's build-time static-shell prerender —
// where localStorage doesn't exist.
const hasStorage = typeof window !== "undefined"
// The id_token (a JWT) — this is what jsw-sales-ops/core's JwtVerifyGuard
// actually validates, NOT access_token (opaque, since App 1's OAuth
// provider was never configured to mint JWT access tokens). Confirmed
// against App 1's own frontend (src/shared/lib/oauth.ts): "the core API
// validates this JWT itself rather than the opaque access_token, even
// though both are minted (and expire) together." This file previously
// only ported the access_token/refresh_token half of that pattern, which
// is why every real API call 401'd — there was no JWT being sent at all.
const ID_TOKEN_KEY = "auth_id_token"

export const tokenStorage = {
  getAccessToken: () => (hasStorage ? localStorage.getItem(ACCESS_TOKEN_KEY) : null),
  getIdToken: () => (hasStorage ? localStorage.getItem(ID_TOKEN_KEY) : null),
  // expiresIn is relative seconds (as returned by the token endpoint) —
  // converted to an absolute timestamp up front, ported from App 1's
  // storeTokens (src/shared/lib/oauth.ts), so isAccessTokenExpired just
  // compares against Date.now(). idToken shares that same expiry — both
  // are minted together by the same token-endpoint response. There's no
  // refreshToken param: App 1's backend sets that as an httpOnly cookie,
  // never in the JSON body, so there's nothing here for JS to store — the
  // browser resends it automatically via `credentials: "include"`.
  set: (accessToken: string, expiresIn?: number, idToken?: string) => {
    if (!hasStorage) return
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
    if (idToken) localStorage.setItem(ID_TOKEN_KEY, idToken)
    if (expiresIn) {
      localStorage.setItem(ACCESS_TOKEN_EXPIRES_AT_KEY, String(Date.now() + expiresIn * 1000))
    } else {
      localStorage.removeItem(ACCESS_TOKEN_EXPIRES_AT_KEY)
    }
  },
  // A 10s safety margin so a request doesn't leave with a token that
  // expires mid-flight — same idea as App 1's isAccessTokenExpired, but
  // diverges on the "no recorded expiry" case: App 1 can treat that as
  // "trust it" because it re-verifies via a real GET /me on every mount
  // regardless. This app has no such endpoint to fall back on, so a
  // missing expiry (a legacy session from before this was tracked, or a
  // token response that omitted expires_in) is treated as expired instead
  // — forcing one refresh attempt against the server rather than trusting
  // a token that's never actually been checked.
  isAccessTokenExpired: (): boolean => {
    if (!hasStorage) return true
    const token = localStorage.getItem(ACCESS_TOKEN_KEY)
    if (!token) return true
    const expiresAt = localStorage.getItem(ACCESS_TOKEN_EXPIRES_AT_KEY)
    if (!expiresAt) return true
    return Date.now() >= Number(expiresAt) - 10_000
  },
  clear: () => {
    if (!hasStorage) return
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(ACCESS_TOKEN_EXPIRES_AT_KEY)
    localStorage.removeItem(ID_TOKEN_KEY)
  },
}

// Round-trips the browser leaves App 1 for, so these live in sessionStorage
// (short-lived, tab-scoped) rather than alongside the tokens above.
const VERIFIER_KEY = "pkce_code_verifier"
const STATE_KEY = "pkce_state"
const RETURN_TO_KEY = "pkce_return_to"

function takeItem(key: string): string | null {
  const value = sessionStorage.getItem(key)
  sessionStorage.removeItem(key)
  return value
}

export const pkceStorage = {
  save: (verifier: string, state: string, returnTo: string) => {
    sessionStorage.setItem(VERIFIER_KEY, verifier)
    sessionStorage.setItem(STATE_KEY, state)
    sessionStorage.setItem(RETURN_TO_KEY, returnTo)
  },
  takeVerifier: () => takeItem(VERIFIER_KEY),
  takeState: () => takeItem(STATE_KEY),
  takeReturnTo: () => takeItem(RETURN_TO_KEY),
}
