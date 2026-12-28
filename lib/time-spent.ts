// Time a student actively spends on CareerEzi, per day (IST).
// Backend: app/services/time_spent.py

export interface TimeSpent {
  days: { date: string; seconds: number }[] // oldest first, zeros included
  today_seconds: number
  total_seconds: number
  active_days: number
  avg_seconds_per_active_day: number
  lifetime_mins: number
  tracked_since: string | null
}

/** Fired on `window` by TimeTracker once the server has saved more of the student's time. */
export const TIME_SAVED_EVENT = "careerezi:time-saved"

/** 45 → "<1m", 1500 → "25m", 4800 → "1h 20m" */
export function formatDuration(seconds: number): string {
  if (!seconds) return "0m"
  if (seconds < 60) return "<1m"
  const mins = Math.floor(seconds / 60)
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (!h) return `${m}m`
  return m ? `${h}h ${m}m` : `${h}h`
}
