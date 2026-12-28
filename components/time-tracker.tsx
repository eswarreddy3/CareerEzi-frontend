"use client"

import { useEffect } from "react"
import api from "@/lib/api"
import { TIME_SAVED_EVENT } from "@/lib/time-spent"
import { useAuthStore } from "@/store/authStore"

const TICK_MS = 5_000
const SEND_EVERY_S = 60
const ACTIVITY_EVENTS = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "scroll"] as const

/**
 * Reports a student's active seconds to POST /student/heartbeat about once a
 * minute. Time counts only while the tab is visible and was used within
 * `idleAfterMin`, so a forgotten tab stops counting. Several open tabs are fine:
 * the server never credits more than the real time between two beats.
 */
export function TimeTracker({ idleAfterMin = 5 }: { idleAfterMin?: number }) {
  const enabled = useAuthStore((s) => s.user?.role === "student" && !s.user.first_login)

  useEffect(() => {
    if (!enabled) return
    let active = 0 // seconds not sent yet
    let lastTick = Date.now()
    let lastUsed = Date.now()

    const tick = () => {
      const now = Date.now()
      // Capped: after the laptop sleeps, the gap since the last tick isn't study time
      const elapsed = Math.min(now - lastTick, TICK_MS * 2) / 1000
      lastTick = now
      if (document.visibilityState === "visible" && now - lastUsed < idleAfterMin * 60_000) active += elapsed
    }
    const send = () => {
      const seconds = Math.floor(active)
      if (seconds < 1) return
      active -= seconds
      // Put it back if it didn't arrive; the server caps a late, larger beat
      api.post("/student/heartbeat", { seconds }, { adapter: "fetch", fetchOptions: { keepalive: true } })
        .then(() => { window.dispatchEvent(new Event(TIME_SAVED_EVENT)) })
        .catch(() => { active = Math.min(active + seconds, SEND_EVERY_S * 2) })
    }

    const timer = setInterval(() => {
      tick()
      if (active >= SEND_EVERY_S) send()
    }, TICK_MS)
    const onUse = () => { lastUsed = Date.now() }
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        // Count up to now (the tab is already "hidden" here), then send: it may never come back
        const now = Date.now()
        if (now - lastUsed < idleAfterMin * 60_000) active += Math.min(now - lastTick, TICK_MS * 2) / 1000
        lastTick = now
        send()
      } else {
        lastTick = lastUsed = Date.now()
      }
    }

    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, onUse, { passive: true, capture: true }))
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      clearInterval(timer)
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, onUse, { capture: true }))
      document.removeEventListener("visibilitychange", onVisibility)
      tick()
      // Moving to another layout (e.g. the interview room); after sign-out there's no one to credit
      if (useAuthStore.getState().user) send()
    }
  }, [enabled, idleAfterMin])

  return null
}
