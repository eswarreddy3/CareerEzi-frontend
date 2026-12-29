"use client"

import { TimeTracker } from "@/components/time-tracker"
import { usePageAccess } from "@/hooks/usePageAccess"

/**
 * Immersive layout — no sidebar, no top bar, no distractions.
 *
 * Separate from (dashboard) on purpose: the interview room opens in its own
 * tab and goes fullscreen, so any surrounding chrome would break the illusion
 * that you're sitting in front of an interviewer.
 *
 * Still authenticated, and students only: proxy.ts needs a login, usePageAccess checks the role.
 */
export default function ImmersiveLayout({ children }: { children: React.ReactNode }) {
  if (!usePageAccess()) return <div className="min-h-screen bg-background" />

  return (
    <div className="min-h-screen bg-background">
      {/* Longer idle limit: a student speaking their answers may not touch the mouse for minutes */}
      <TimeTracker idleAfterMin={15} />
      {children}
    </div>
  )
}
