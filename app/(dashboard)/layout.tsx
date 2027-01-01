"use client"

import { useEffect } from "react"
import { Sidebar } from "@/components/sidebar"
import { QueryProvider } from "@/components/query-provider"
import { SaarthiMount } from "@/components/saarthi/saarthi-mount"
import { TimeTracker } from "@/components/time-tracker"
import { useUIStore } from "@/store/uiStore"
import { useAuthStore } from "@/store/authStore"
import { cn } from "@/lib/utils"
import api from "@/lib/api"
import { usePageAccess } from "@/hooks/usePageAccess"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const isCollapsed = useUIStore((s) => s.sidebarCollapsed)
  const allowed = usePageAccess()

  // A staff member's saved login may hold old permissions, so read the current ones
  // whenever the app is opened.
  const isStaff = useAuthStore((s) => s.user?.role === "staff")

  useEffect(() => {
    if (!isStaff) return
    api.get("/auth/me")
      .then((r) => useAuthStore.getState().updateUser({ permissions: r.data.permissions }))
      .catch(() => {})
  }, [isStaff])

  if (!allowed) return <div className="min-h-screen mesh-bg" />

  return (
    <div className="min-h-screen mesh-bg">
      <TimeTracker />
      <QueryProvider><Sidebar /></QueryProvider>

      {/* On mobile the sidebar is a full-screen overlay — no margin needed.
          On lg+ we shift right by the sidebar width with a smooth transition. */}
      <main
        className={cn(
          "min-h-screen transition-[padding] duration-300 ease-in-out",
          isCollapsed ? "lg:pl-[68px]" : "lg:pl-64"
        )}
      >
        <div className="p-4 sm:p-6 lg:p-8 pt-20 lg:pt-8 max-w-[1600px] mx-auto w-full">
          <QueryProvider>{children}</QueryProvider>
        </div>
      </main>

      {/* Floating Saarthi — students at AI-licensed colleges only.
          Renders nothing for anyone else. */}
      <SaarthiMount />
    </div>
  )
}
