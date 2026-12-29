"use client"

import { useEffect, useSyncExternalStore } from "react"
import { usePathname, useRouter } from "next/navigation"
import { homeFor, outsideOwnPages } from "@/lib/permissions"
import { useAuthStore } from "@/store/authStore"

const never = () => () => {}

/**
 * May the signed-in user see this page? While it returns false the layout must not render the page:
 * either the login isn't known yet (it lives in localStorage, which the server can't read), or the
 * user is on their way to /login, /onboarding or their own home page.
 */
export function usePageAccess(): boolean {
  const router = useRouter()
  const pathname = usePathname()
  const inBrowser = useSyncExternalStore(never, () => true, () => false)
  const redirect = useAuthStore((s) => {
    if (!s.user) return "/login"
    if (s.user.role === "student" && s.user.first_login) return "/onboarding"
    return outsideOwnPages(s.user, pathname) ? homeFor(s.user) : null
  })

  useEffect(() => {
    if (!inBrowser || !redirect) return
    // proxy.ts sends anyone who still has the cookie from /login to /dashboard, so drop it first
    if (redirect === "/login") useAuthStore.getState().clearAuth()
    router.replace(redirect)
  }, [inBrowser, redirect, router])

  return inBrowser && !redirect
}
