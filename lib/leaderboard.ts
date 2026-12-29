import api from "@/lib/api"

export interface LeaderboardEntry {
  rank: number
  id: number
  name: string
  branch: string | null
  section: string | null
  points: number
  streak: number
  is_current_user: boolean
  avatar?: string | null
}

export interface Leaderboard {
  /** Students in the list (all matches when searching) */
  total: number
  top: LeaderboardEntry[]
  /** The rows just before and after the student, own row included; empty when searching */
  around: LeaderboardEntry[]
}

/** The first `top` students, plus the student's own place. `q` searches by name instead. */
export async function getLeaderboard(params: { scope: string; top: number; q?: string }): Promise<Leaderboard> {
  const { data } = await api.get("/student/leaderboard", { params: { ...params, q: params.q || undefined } })
  // A backend without ?top= sends everybody
  if (Array.isArray(data)) {
    const q = params.q?.toLowerCase()
    const rows: LeaderboardEntry[] = q ? data.filter((e) => e.name.toLowerCase().includes(q)) : data
    const me = q ? -1 : rows.findIndex((e) => e.is_current_user)
    return { total: rows.length, top: rows.slice(0, params.top), around: me < 0 ? [] : rows.slice(Math.max(0, me - 5), me + 6) }
  }
  return { total: data.total, top: data.top, around: data.around ?? [] }
}

/** The rows of `around` that the top list doesn't show already */
export const belowTop = (b: Leaderboard) => b.around.filter((e) => e.rank > b.top.length)
