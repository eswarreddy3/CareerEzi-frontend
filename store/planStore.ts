import { create } from "zustand"
import { fetchPlan, type StudyPlan } from "@/lib/ai"

/**
 * Saarthi's study plan — ONE copy for the whole dashboard.
 *
 * The right-edge panel lives in the dashboard layout, which stays mounted
 * across client-side navigation, and My Plan is a page under it. With a copy
 * each, finishing a lesson or changing the target on My Plan left the panel
 * showing the old plan until a full reload.
 *
 * Reading the plan is free (a stored row + cheap SQL re-ticks, no AI call),
 * so refreshing after activity costs nothing but a request. Refreshes are
 * debounced — a burst of MCQ answers becomes one request — and concurrent
 * fetches share a single in-flight promise.
 */
interface PlanState {
  plan: StudyPlan | null
  loadedAt: number
  /** Always hits the network. Rejects on failure so callers can read the status.
   *  `fresh` = something just changed: bypass the backend's short score cache. */
  fetch: (fresh?: boolean) => Promise<StudyPlan>
  /** Replace the plan with one an action already returned (rebuild, target, mode). */
  setPlan: (plan: StudyPlan) => void
  /** Refetch shortly after activity; repeated calls collapse into one request. */
  refreshSoon: () => void
  /** Refetch only if the copy is older than `maxAgeMs`. */
  refreshIfStale: (maxAgeMs?: number) => void
}

const SOON_MS = 3000
let inflight: Promise<StudyPlan> | null = null
let soonTimer: ReturnType<typeof setTimeout> | undefined

export const usePlanStore = create<PlanState>((set, get) => ({
  plan: null,
  loadedAt: 0,

  fetch: (fresh = false) => {
    if (inflight) return inflight
    inflight = fetchPlan(fresh)
      .then((plan) => {
        set({ plan, loadedAt: Date.now() })
        return plan
      })
      .finally(() => { inflight = null })
    return inflight
  },

  setPlan: (plan) => set({ plan, loadedAt: Date.now() }),

  refreshSoon: () => {
    // Never loaded (unlicensed college, AI off): nothing to keep fresh.
    if (!get().loadedAt) return
    clearTimeout(soonTimer)
    soonTimer = setTimeout(() => { get().fetch(true).catch(() => {}) }, SOON_MS)
  },

  refreshIfStale: (maxAgeMs = 30_000) => {
    const { loadedAt } = get()
    if (!loadedAt || Date.now() - loadedAt < maxAgeMs) return
    get().fetch().catch(() => {})
  },
}))
