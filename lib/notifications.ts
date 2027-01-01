import { useQuery, type InfiniteData } from "@tanstack/react-query"
import {
  BookOpen, BriefcaseBusiness, ClipboardCheck, Code2, FileCheck2, Flame, Newspaper, Trophy, type LucideIcon,
} from "lucide-react"
import api from "@/lib/api"
import { getQueryClient, pageKey } from "@/lib/page-data"
import { useAuthStore } from "@/store/authStore"

// The bell: /api/notifications (backend: app/services/inbox.py)

export type Topic = "exams" | "jobs" | "feed" | "courses" | "coding" | "leaderboard" | "streak" | "approvals"

export interface Notification {
  id: number
  topic: Topic
  title: string
  body: string
  data: { screen?: string; [key: string]: unknown }
  created_at: string
  is_read: boolean
}
export interface NotificationPage { items: Notification[]; next: number | null; unread: number }

export const TOPICS: Record<Topic, { label: string; icon: LucideIcon; color: string }> = {
  exams:       { label: "Exams",         icon: FileCheck2,        color: "icon-box-primary" },
  jobs:        { label: "Jobs & drives", icon: BriefcaseBusiness, color: "icon-box-success" },
  feed:        { label: "College feed",  icon: Newspaper,         color: "icon-box-coral"   },
  courses:     { label: "Courses",       icon: BookOpen,          color: "icon-box-warning" },
  coding:      { label: "Coding",        icon: Code2,             color: "icon-box-coding"  },
  leaderboard: { label: "Leaderboard",   icon: Trophy,            color: "icon-box-streak"  },
  streak:      { label: "Streak",        icon: Flame,             color: "icon-box-streak"  },
  approvals:   { label: "Approvals",     icon: ClipboardCheck,    color: "icon-box-primary" },
}

/** The bell is for these roles; nothing is sent to the others. */
export const hasBell = (role?: string) => role === "student" || role === "college_admin" || role === "branch_admin"

export const topicsFor = (role?: string): Topic[] =>
  role === "student" ? ["exams", "jobs", "feed", "courses", "coding", "leaderboard", "streak"] : ["approvals", "exams", "jobs", "feed"]

/** The page a notification is about. `data.screen` is the app's screen name, set by the backend. */
export function linkOf({ data }: Notification, role?: string): string {
  const at = (path: string, id: unknown) => (id == null ? path : `${path}/${encodeURIComponent(String(id))}`)
  if (data.screen === "post") return data.post_id == null ? "/feed" : at("/feed/post", data.post_id)
  if (data.screen === "feed") return "/feed"
  if (role !== "student") {
    const home = role === "branch_admin" ? "/branch-admin" : "/admin"
    switch (data.screen) {
      case "inbox":        return `${home}/placements/${data.offers ? "off-campus" : "corrections"}`
      case "exam_results": return `${at(`${home}/exams/conduct`, data.exam_id)}/results`
      case "drives":       return at(`${home}/placements`, data.drive_id)
      default:             return home
    }
  }
  switch (data.screen) {
    case "exams":        return at("/exams", data.exam_id) + (data.exam_id != null && data.result ? "/result" : "")
    case "drives":       return at("/placements", data.drive_id)
    case "jobs":         return at("/jobs", data.job_id)
    case "applications": return "/jobs"
    case "course":       return at("/learn", data.course_id)
    case "learn":        return "/learn"
    case "coding":       return at("/coding", data.module)
    case "leaderboard":  return "/leaderboard"
    default:             return "/dashboard"
  }
}

// ── Reading ───────────────────────────────────────────────────────────────────
// `ownUpdates`: other writes on the site change nothing here

const meta = { ownUpdates: true }

export const loadNotifications = async (params: { topic?: Topic; before?: number | null; limit?: number }) => {
  const { data } = await api.get<NotificationPage>("/notifications/", { params })
  setUnread(data.unread)
  return data
}

const setUnread = (unread: number) => getQueryClient().setQueryData(pageKey("bell", "unread"), { unread })

/** How many are unread (100 = 100 or more). Asked once a minute while the tab is visible. */
export function useUnread() {
  const user = useAuthStore((s) => s.user)
  const { data } = useQuery({
    queryKey: [user?.id, "bell", "unread"],
    enabled: hasBell(user?.role),
    queryFn: async () => (await api.get<{ unread: number }>("/notifications/unread")).data,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    meta,
  })
  return data?.unread ?? 0
}

/** The latest few, for the bell's list. */
export function useLatest() {
  const uid = useAuthStore((s) => s.user?.id)
  return useQuery({
    queryKey: [uid, "bell", "latest"],
    queryFn: () => loadNotifications({ limit: 6 }),
    staleTime: 0,
    meta,
  })
}

// ── Marking as read ───────────────────────────────────────────────────────────

/** Show it at once in every list that is loaded, then tell the server. */
async function mark(which: { id: number } | { up_to: number }) {
  const client = getQueryClient()
  const read = (page: NotificationPage): NotificationPage => ({
    ...page,
    items: page.items.map((n) => (("id" in which ? n.id === which.id : n.id <= which.up_to) ? { ...n, is_read: true } : n)),
  })
  client.setQueryData<NotificationPage>(pageKey("bell", "latest"), (old) => old && read(old))
  client.setQueriesData<InfiniteData<NotificationPage>>({ queryKey: pageKey("bell", "list") }, (old) =>
    old && { ...old, pages: old.pages.map(read) })
  const { data } = await api.post<{ unread: number }>("/notifications/read", which)
  setUnread(data.unread)
}

/** Opening one. It must never hold the student back, so a failure only leaves it unread. */
export const markRead = (n: Notification) => { if (!n.is_read) mark({ id: n.id }).catch(() => {}) }

/** All up to the newest one on screen: what came in meanwhile stays unread. */
export const markAllRead = (newest: number) => mark({ up_to: newest })
