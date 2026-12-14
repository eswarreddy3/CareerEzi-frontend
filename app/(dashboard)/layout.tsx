"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Sidebar } from "@/components/sidebar"
import { SaarthiMount } from "@/components/saarthi/saarthi-mount"
import { TimeTracker } from "@/components/time-tracker"
import { useUIStore } from "@/store/uiStore"
import { useAuthStore } from "@/store/authStore"
import { cn } from "@/lib/utils"
import api from "@/lib/api"
import { homeFor, outsideOwnPages } from "@/lib/permissions"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const isCollapsed = useUIStore((s) => s.sidebarCollapsed)
  // Login only redirects once — without this, typing any dashboard URL skips onboarding.
  const needsOnboarding = useAuthStore((s) => s.user?.role === "student" && !!s.user.first_login)

  useEffect(() => {
    if (needsOnboarding) router.replace("/onboarding")
  }, [needsOnboarding, router])

  // Staff open only the pages ticked for them, exam managers the exam ones, vendors only /vendor. A staff
  // member's saved login may hold old permissions, so read the current ones
  // whenever the app is opened.
  const pathname = usePathname()
  const isStaff = useAuthStore((s) => s.user?.role === "staff")
  const ownHome = useAuthStore((s) => (outsideOwnPages(s.user, pathname) ? homeFor(s.user) : null))

  useEffect(() => {
    if (!isStaff) return
    api.get("/auth/me")
      .then((r) => useAuthStore.getState().updateUser({ permissions: r.data.permissions }))
      .catch(() => {})
  }, [isStaff])

  useEffect(() => {
    if (ownHome) router.replace(ownHome)
  }, [ownHome, router])

  if (needsOnboarding || ownHome) return null

  return (
    <div className="min-h-screen mesh-bg">
      <TimeTracker />
      <Sidebar />

      {/* On mobile the sidebar is a full-screen overlay — no margin needed.
          On lg+ we shift right by the sidebar width with a smooth transition. */}
      <main
        className={cn(
          "min-h-screen transition-[padding] duration-300 ease-in-out",
          isCollapsed ? "lg:pl-[68px]" : "lg:pl-64"
        )}
      >
        <div className="p-4 sm:p-6 lg:p-8 pt-20 lg:pt-8 max-w-[1600px] mx-auto w-full">
          {children}
        </div>
      </main>

      {/* Floating Saarthi — students at AI-licensed colleges only.
          Renders nothing for anyone else. */}
      <SaarthiMount />
    </div>
  )
}
