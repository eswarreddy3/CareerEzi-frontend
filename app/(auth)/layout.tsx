"use client"

/**
 * Sign-in pages (login, forgot / reset password, activate) wear the public
 * home page's look: white by default, the same sun/moon button for navy
 * (hooks/use-home-look.ts). Onboarding runs after sign-in and keeps the app theme.
 */

import { usePathname } from "next/navigation"
import { TopNav } from "@/components/top-nav"
import { useHomeLook } from "@/hooks/use-home-look"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { look, toggle, wrapper } = useHomeLook()

  if (pathname === "/onboarding") {
    return <>{children}</>
  }

  // The login page is a full-height split of its own; the other pages sit centred.
  if (pathname === "/login") {
    return (
      <div className={`${wrapper} min-h-screen bg-background text-foreground`}>
        <TopNav landing={look} onToggleLook={toggle} />
        <main className="pt-16">{children}</main>
      </div>
    )
  }

  return (
    <div className={`${wrapper} flex min-h-screen flex-col bg-background text-foreground`}>
      <TopNav landing={look} onToggleLook={toggle} />
      <div className="relative flex flex-1 items-center justify-center px-4 pb-10 pt-24 sm:px-6">
        <div className="relative z-10 flex w-full justify-center">
          {children}
        </div>
      </div>
    </div>
  )
}
