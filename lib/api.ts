import axios from "axios"
import { useAuthStore } from "@/store/authStore"

const TOKEN_KEY = "careerezi_access_token"
const AUTH_KEY = "careerezi-auth"
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"

function getToken(): string | null {
  if (typeof window !== "undefined") {
    return localStorage.getItem(TOKEN_KEY)
  }
  return null
}

function getRefreshToken(): string | null {
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem(AUTH_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        return parsed?.state?.refreshToken ?? null
      }
    } catch { return null }
  }
  return null
}

function updateTokens(accessToken: string, refreshToken: string) {
  if (typeof window === "undefined") return
  localStorage.setItem(TOKEN_KEY, accessToken)
  try {
    const stored = localStorage.getItem(AUTH_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      if (parsed?.state) {
        parsed.state.token = accessToken
        parsed.state.refreshToken = refreshToken
        localStorage.setItem(AUTH_KEY, JSON.stringify(parsed))
      }
    }
  } catch { /* ignore */ }
  const expires = new Date(Date.now() + 7 * 864e5).toUTCString()
  document.cookie = `careerezi_token=${encodeURIComponent(accessToken)};expires=${expires};path=/;SameSite=Lax`
}

function clearAuth() {
  if (typeof window === "undefined") return
  // Clear through the store so in-memory state is wiped too — otherwise any
  // later store write (e.g. updateUser) re-persists the old token.
  useAuthStore.getState().clearAuth()
  localStorage.removeItem(AUTH_KEY)
  if (window.location.pathname !== "/login") window.location.href = "/login"
}

const api = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  // FormData requires multipart/form-data with a browser-generated boundary.
  // The instance-level "Content-Type: application/json" default overrides it,
  // so we delete it here and let the browser set the correct header.
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    delete config.headers["Content-Type"]
  }
  return config
})

// ── Mutation listeners ──────────────────────────────────────────────────────
// Lets a long-lived component (the Saarthi panel) learn that something it
// depends on changed — a profile saved, a drive registered — without every page
// having to remember to tell it. Called after each SUCCESSFUL write.
type MutationListener = (method: string, url: string) => void
const mutationListeners = new Set<MutationListener>()

export function onApiMutation(listener: MutationListener): () => void {
  mutationListeners.add(listener)
  return () => { mutationListeners.delete(listener) }
}

/** For work that is saved after its request has answered (a coding submission in the queue). */
export function announceMutation(method: string, url: string) {
  mutationListeners.forEach((l) => {
    try { l(method, url) } catch { /* a listener must never break a request */ }
  })
}

const WRITE_METHODS = new Set(["post", "put", "patch", "delete"])

let isRefreshing = false
// Requests waiting for the new token; null = it could not be renewed
let refreshQueue: ((token: string | null) => void)[] = []

api.interceptors.response.use(
  (res) => {
    const method = (res.config?.method ?? "").toLowerCase()
    if (WRITE_METHODS.has(method)) announceMutation(method, res.config?.url ?? "")
    return res
  },
  async (error) => {
    const url = error.config?.url ?? ""
    const status = error.response?.status

    // Backend refuses every student route until onboarding is done (covers
    // stale persisted user state that still says first_login: false).
    if (status === 403 && error.response?.data?.error === "onboarding_required") {
      if (typeof window !== "undefined" && window.location.pathname !== "/onboarding") {
        useAuthStore.getState().updateUser({ first_login: true })
        window.location.href = "/onboarding"
      }
      return Promise.reject(error)
    }

    if (status === 401 && !url.includes("/auth/login") && !url.includes("/auth/refresh")) {
      const refreshToken = getRefreshToken()

      if (!refreshToken) {
        clearAuth()
        return Promise.reject(error)
      }

      // If a refresh is already in flight, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshQueue.push((newToken) => {
            if (!newToken) return reject(error)
            error.config.headers.Authorization = `Bearer ${newToken}`
            resolve(api(error.config))
          })
        })
      }

      isRefreshing = true

      try {
        const res = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken })
        const { token: newAccess, refreshToken: newRefresh } = res.data
        // User logged out while the refresh was in flight — don't resurrect the session
        if (!getRefreshToken()) {
          refreshQueue.forEach((cb) => cb(null))
          refreshQueue = []
          return Promise.reject(error)
        }
        updateTokens(newAccess, newRefresh)

        // Flush queued requests
        refreshQueue.forEach((cb) => cb(newAccess))
        refreshQueue = []

        // Retry the original request with the new token
        error.config.headers.Authorization = `Bearer ${newAccess}`
        return api(error.config)
      } catch (refreshError) {
        refreshQueue.forEach((cb) => cb(null))
        refreshQueue = []
        // No answer at all means the internet dropped, not that the session ended:
        // signing out here would throw a student out of a running exam
        if (axios.isAxiosError(refreshError) && !refreshError.response) return Promise.reject(refreshError)
        clearAuth()
        return Promise.reject(error)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default api
