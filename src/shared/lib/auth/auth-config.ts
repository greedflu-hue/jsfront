/**
 * App 1 (the identity provider) is the only login path for this app — there is
 * no local login form. These values aren't known yet, so they're read from env
 * placeholders (see .env.example) until App 1's OAuth client is registered.
 */
export const authConfig = {
  enabled: import.meta.env.VITE_AUTH_ENABLED === "true",
  authorizeUrl: import.meta.env.VITE_OAUTH_AUTHORIZE_URL ?? "",
  tokenUrl: import.meta.env.VITE_OAUTH_TOKEN_EXCHANGE_URL ?? "",
  logoutUrl: import.meta.env.VITE_OAUTH_LOGOUT_URL ?? "",
  // The password-check step of the password+PKCE hybrid login (see
  // loginWithPasswordPKCE in oauth-client.ts) — same Django backend as
  // App 1's own /auth/api/v1/signin/.
  passwordLoginUrl: import.meta.env.VITE_OAUTH_PASSWORD_LOGIN_URL ?? "",
  clientId: import.meta.env.VITE_OAUTH_CLIENT_ID ?? "",
  // Falls back to window.location.origin in the browser; TanStack Start's
  // build-time static-shell prerender runs this module in Node, where
  // window doesn't exist, so an unset env var resolves to "" there instead.
  redirectUri:
    import.meta.env.VITE_OAUTH_REDIRECT_URI ||
    (typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : ""),
  scope: import.meta.env.VITE_OAUTH_SCOPE ?? "openid profile email",
}

/** True once App 1 has actually issued the endpoints/client_id this app needs. */
export function isAuthConfigured(): boolean {
  return Boolean(authConfig.authorizeUrl && authConfig.tokenUrl && authConfig.clientId)
}
