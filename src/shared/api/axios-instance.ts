import axios from "axios"
import { refreshAccessToken } from "@/shared/lib/auth/oauth-client"
import { tokenStorage } from "@/shared/lib/auth/token-storage"

export const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
})

axiosInstance.interceptors.request.use((config) => {
  // jsw-sales-ops/core's JwtVerifyGuard validates a JWT — that's the
  // id_token, not access_token (which is opaque; App 1's OAuth provider
  // was never configured to mint JWT access tokens). See
  // token-storage.ts's ID_TOKEN_KEY note for how this was confirmed.
  const token = tokenStorage.getIdToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Ported from App 1's client.ts: a 401 despite having a token might just
// mean it expired between requests — try the httpOnly refresh_token cookie
// once before giving up, so a live session doesn't get logged out on a
// blip. `_retried` stops a still-401-after-refresh response from looping.
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error
    if (response?.status === 401 && tokenStorage.getIdToken() && !config._retried) {
      config._retried = true
      const refreshed = await refreshAccessToken()
      if (refreshed) {
        config.headers.Authorization = `Bearer ${tokenStorage.getIdToken()}`
        return axiosInstance(config)
      }
    }
    if (response?.status === 401) {
      tokenStorage.clear()
      window.location.href = "/login"
    }
    return Promise.reject(error)
  },
)
