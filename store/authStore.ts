import { create } from "zustand"
import { persist } from "zustand/middleware"

export type UserRole = "student" | "college_admin" | "branch_admin" | "super_admin" | "staff" | "exam_manager" | "vendor"

export interface User {
  id: string | number
  name: string
  email: string
  role: UserRole
  /** staff only — see lib/permissions.ts */
  permissions?: string[]
  /** vendor logins only: the vendor they belong to */
  vendor_name?: string
  college_id?: string | number
  college_name?: string
  college_logo_url?: string | null
  first_login: boolean
  username?: string | null
  is_public?: boolean
  branch?: string
  section?: string
  roll_number?: string
  passout_year?: string | number
  phone?: string
  avatar?: string | null
  linkedin?: string
  github?: string
  points: number
  streak: number
  email_notifications?: boolean
  assignment_reminders?: boolean
  leaderboard_updates?: boolean
}

interface AuthState {
  token: string | null
  refreshToken: string | null
  user: User | null
  setAuth: (token: string, refreshToken: string, user: User) => void
  clearAuth: () => void
  updateUser: (partial: Partial<User>) => void
}

const TOKEN_KEY = "careerezi_access_token"

function setCookie(name: string, value: string, days = 7) {
  if (typeof document === "undefined") return
  const expires = new Date(Date.now() + days * 864e5).toUTCString()
  document.cookie = `${name}=${encodeURIComponent(value)};expires=${expires};path=/;SameSite=Lax`
}

function deleteCookie(name: string) {
  if (typeof document === "undefined") return
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;SameSite=Lax`
}

function hasCookie(name: string): boolean {
  if (typeof document === "undefined") return true
  return document.cookie.split("; ").some((c) => c.startsWith(`${name}=`) && c.length > name.length + 1)
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      refreshToken: null,
      user: null,

      setAuth: (token, refreshToken, user) => {
        // Store token as plain string for reliable cross-navigation access
        if (typeof window !== "undefined") {
          localStorage.setItem(TOKEN_KEY, token)
        }
        setCookie("careerezi_token", token)
        set({ token, refreshToken, user })
      },

      clearAuth: () => {
        if (typeof window !== "undefined") {
          localStorage.removeItem(TOKEN_KEY)
        }
        deleteCookie("careerezi_token")
        set({ token: null, refreshToken: null, user: null })
      },

      updateUser: (partial) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...partial } : null,
        })),
    }),
    {
      name: "careerezi-auth",
      partialize: (state) => ({
        token: state.token,
        refreshToken: state.refreshToken,
        user: state.user,
      }),
      // The proxy trusts the cookie, so the cookie is the source of truth.
      // If it's gone (expired / cleared) but localStorage still holds a token,
      // drop the stale session — otherwise "/" redirects to /dashboard, the
      // proxy bounces to /login, and the user can never reach the landing page.
      onRehydrateStorage: () => (state) => {
        if (state?.token && !hasCookie("careerezi_token")) {
          state.clearAuth()
        }
      },
    }
  )
)
