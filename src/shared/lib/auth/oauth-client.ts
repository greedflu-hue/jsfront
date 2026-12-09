import { authConfig } from "./auth-config"
import { fetchWithTimeout } from "./fetch-with-timeout"
import { generateCodeChallenge, generateCodeVerifier, generateState } from "./pkce"
import { pkceStorage, tokenStorage } from "./token-storage"

interface TokenResponse {
  access_token: string
  expires_in?: number
  token_type?: string
  /** A JWT — jsw-sales-ops/core validates this, not the opaque access_token. */
  id_token?: string
}

// Auth-flow pages themselves are never a valid place to land back on after
// login — saving one of these as returnTo (e.g. a bookmark straight to
// /login defaults returnTo to window.location.pathname, which IS /login)
// sends /auth/callback back to /login on success, which immediately calls
// login() again and loops forever.
const AUTH_FLOW_PATHS = ["/login", "/auth/callback"]

/** Starts the Authorization Code + PKCE flow by leaving for App 1's authorize endpoint. */
export async function redirectToLogin(returnTo: string = window.location.pathname) {
  const safeReturnTo = AUTH_FLOW_PATHS.includes(returnTo) ? "/" : returnTo
  const verifier = generateCodeVerifier()
  const challenge = await generateCodeChallenge(verifier)
  const state = generateState()
  pkceStorage.save(verifier, state, safeReturnTo)

  const params = new URLSearchParams({
    response_type: "code",
    client_id: authConfig.clientId,
    redirect_uri: authConfig.redirectUri,
    scope: authConfig.scope,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  })

  window.location.href = `${authConfig.authorizeUrl}?${params.toString()}`
}

interface PasswordLoginResult {
  authentication?: boolean
  error?: string
  // Confirmed live on App 1: a disabled/pending account's signin attempt
  // 403s here directly — `{ authenticated: false, message: "Account is not
  // active" }` — rather than the password check succeeding and only
  // failing later against jsw-sales-ops/core. Both cases need handling;
  // see LoginBlockedError below.
  message?: string
}

/**
 * Thrown when the signin step itself rejects an inactive/pending account
 * directly, instead of the generic "Sign in failed" fallback. Ported from
 * App 1's LoginBlockedError (src/shared/lib/oauth.ts).
 */
export class LoginBlockedError extends Error {
  reason: "disabled" | "pending"

  constructor(reason: "disabled" | "pending") {
    super("Account is not active")
    this.reason = reason
  }
}

/**
 * Password + PKCE hybrid — ported from App 1's loginWithPasswordPKCE
 * (src/shared/lib/oauth.ts). The email/password form authenticates
 * directly against the shared Django backend (no redirect to App 1's
 * hosted login page); that signin call only sets a session cookie
 * (`{ authentication: true }`, no code), so every sign-in still completes
 * the OAuth code+PKCE dance below to get a real access/id token pair:
 *  - Because the session cookie from signin already authenticates the
 *    browser, redirectToLogin()'s hit on /authorize auto-approves (no
 *    login prompt from App 1) and redirects straight to /auth/callback.
 *  - /auth/callback does the rest (exchangeCodeForToken, tokenStorage.set).
 * On success this always navigates the browser away, so there's nothing
 * left for the caller to do; on failure it throws for the form to show.
 */
export async function loginWithPasswordPKCE(email: string, password: string, returnTo?: string) {
  if (!authConfig.passwordLoginUrl) {
    throw new Error("Password login isn't configured yet.")
  }

  const response = await fetchWithTimeout(authConfig.passwordLoginUrl, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  })

  if (!response.ok) {
    // Bad credentials come back as 401 {"authenticated": false} (no error
    // field), and 400 means the form data didn't validate — both are "you
    // typed it wrong", not a system fault.
    if (response.status === 400 || response.status === 401) {
      throw new Error("Invalid email or password.")
    }
    const data = (await response.json().catch(() => undefined)) as PasswordLoginResult | undefined
    const message = data?.error || data?.message
    // 403 + a message here means the account itself was rejected
    // (disabled/pending), not a credentials problem.
    if (response.status === 403 && message) {
      throw new LoginBlockedError(message.toLowerCase().includes("pending") ? "pending" : "disabled")
    }
    throw new Error(message || `Sign in failed (${response.status})`)
  }

  await redirectToLogin(returnTo)
}

/** Called from the /auth/callback route once App 1 redirects back with ?code&state. */
export async function exchangeCodeForToken(code: string, state: string) {
  const expectedState = pkceStorage.takeState()
  const verifier = pkceStorage.takeVerifier()

  if (!expectedState || state !== expectedState) {
    throw new Error("Login state mismatch — please try signing in again.")
  }
  if (!verifier) {
    throw new Error("Missing PKCE verifier — the login flow may have expired. Please try again.")
  }

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: authConfig.redirectUri,
    client_id: authConfig.clientId,
    code_verifier: verifier,
  })

  const response = await fetchWithTimeout(authConfig.tokenUrl, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  })

  if (!response.ok) {
    throw new Error(`Token exchange failed (${response.status})`)
  }

  return (await response.json()) as TokenResponse
}

let refreshInFlight: Promise<string | null> | null = null

/**
 * Redeems the httpOnly refresh_token cookie (sent automatically via
 * `credentials: "include"` — there's no JS-visible value to pass in the
 * body) for a new access_token. Ported from App 1's refreshAccessToken
 * (src/shared/lib/oauth.ts). Clears local token state on failure — an
 * invalid/expired refresh cookie means there's nothing left to retry with,
 * so the caller's next check finds no valid session.
 */
export async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight

  refreshInFlight = (async () => {
    try {
      const response = await fetchWithTimeout(authConfig.tokenUrl, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          client_id: authConfig.clientId,
        }).toString(),
      })
      if (!response.ok) throw new Error(`Refresh failed (${response.status})`)
      const tokens = (await response.json()) as TokenResponse
      tokenStorage.set(tokens.access_token, tokens.expires_in, tokens.id_token)
      return tokens.access_token
    } catch {
      tokenStorage.clear()
      return null
    }
  })()

  try {
    return await refreshInFlight
  } finally {
    refreshInFlight = null
  }
}

/**
 * Ensures the stored access token is fresh — refreshing via the httpOnly
 * refresh_token cookie first if it's expired or missing entirely. Ported
 * from App 1's getValidAccessToken: this is what makes a stale/dead
 * refresh_token actually force a fresh login here too, instead of trusting
 * whatever's sitting in localStorage indefinitely.
 */
export async function getValidAccessToken(): Promise<string | null> {
  if (tokenStorage.isAccessTokenExpired()) {
    return refreshAccessToken()
  }
  return tokenStorage.getAccessToken()
}

/**
 * Same freshness check as getValidAccessToken, but returns the id_token —
 * the JWT jsw-sales-ops/core actually validates (see token-storage.ts's
 * note on ID_TOKEN_KEY). Both tokens are minted and expire together, so
 * refreshAccessToken() (which stores both) is reused here too; only the
 * value returned differs.
 */
export async function getValidIdToken(): Promise<string | null> {
  if (tokenStorage.isAccessTokenExpired()) {
    await refreshAccessToken()
  }
  return tokenStorage.getIdToken()
}

/**
 * Best-effort server-side logout — ported from App 1's logoutServerSession
 * (src/shared/lib/oauth.ts): revokes the access token and clears the shared
 * session cookie. Failures are swallowed; an unreachable backend must not
 * trap the user in a signed-in UI, since local state gets cleared either way.
 */
export async function logoutServerSession() {
  if (!authConfig.logoutUrl) return
  const token = tokenStorage.getAccessToken()
  try {
    await fetchWithTimeout(authConfig.logoutUrl, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ token, client_id: authConfig.clientId }),
    })
  } catch {
    // Best-effort — an unreachable backend just means the session outlives this attempt.
  }
}
