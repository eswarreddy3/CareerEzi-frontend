"use client"

import { useEffect, useState, useMemo } from "react"
import { GlassCard } from "@/components/glass-card"
import { TimeSpentCard } from "@/components/time-spent-card"
import { cn } from "@/lib/utils"
import { FeedbackModal } from "@/components/feedback-modal"
import {
  Trophy, Star, Flame, Code2, Loader2, Quote, Zap,
  BookOpen, ClipboardList, BriefcaseBusiness, Newspaper, MessageSquare,
  ChevronRight, Target, Activity, CheckSquare, Square, Rocket, Sparkles, GraduationCap,
} from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"
import api from "@/lib/api"
import { usePageData } from "@/lib/page-data"
import { belowTop, getLeaderboard, type LeaderboardEntry } from "@/lib/leaderboard"
import { useAuthStore } from "@/store/authStore"
import { usePlanStore } from "@/store/planStore"
import type { Eligibility } from "@/lib/jobs"
import {
  motion, AnimatePresence, useMotionValue, useTransform, animate,
} from "framer-motion"
import { getDailyQuote } from "@/lib/quotes"
import { getLevelProgress } from "@/lib/levels"
import { getShield } from "@/lib/shields"
import { UserAvatar } from "@/components/user-avatar"
import { AdminStatCard, SectionHeading, SurfaceTexture, adminCardColor } from "@/components/admin-stat-card"
import { UpcomingExams } from "@/components/exams/upcoming-exams"
import { PathCard } from "@/components/saarthi/path-card"
import { StreakRestoreCard } from "@/components/streak-restore"
import { CodingProfileStats } from "@/components/coding-profile-stats"
import type { LucideIcon } from "lucide-react"

interface DashboardData {
  college_name?: string | null
  college_logo_url?: string | null
  points: number
  streak: number
  longest_streak: number
  rank: number
  total_in_college: number
  solved_count: number
  activity_map: Record<string, number>
  recent_activity: {
    id: number
    action: string
    details: Record<string, any> | null
    created_at: string
  }[]
  /** null = CGPA and backlog count on record. */
  academic?: { missing: boolean; drives_blocked: number; pending_request: boolean } | null
  mcq_week_count: number
  /** Days left in this Monday–Sunday IST week, today included (backend). */
  week_days_left?: number
  mcq_accuracy: number
  best_assignment_pct: number
  best_assignment_week_pct?: number
  coding_week_count?: number
  lesson_week_count: number
  course_progress: CourseProgress[]
}

interface CourseProgress {
  course_id: string
  course_title: string
  completed: number
  total: number
  percentage: number
}

/** GET /jobs/for-you — already filtered (not applied, not blocked, deadline
 *  not passed) and ranked by the backend. */
interface Job {
  id: number | string            // "ext-12" for aggregated jobs
  title: string
  company: string
  type: string
  deadline: string | null
  days_left: number | null
  eligibility: Pick<Eligibility, "status" | "blocking">
}
interface JobsForYou { jobs: Job[]; open: number; total: number }

const BACKEND = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, "") ?? "http://localhost:5000"
function resolveAvatarUrl(url: string | null | undefined): string | null {
  if (!url) return null
  if (url.startsWith("blob:") || url.startsWith("http")) return url
  return `${BACKEND}${url}`
}

function getActionMeta(action: string): { Icon: LucideIcon; color: string; bg: string } {
  const a = action.toLowerCase()
  if (a.includes("lesson"))                       return { Icon: BookOpen,          color: "text-primary",  bg: "bg-primary/15" }
  if (a.includes("assignment"))                   return { Icon: ClipboardList,     color: "text-warning",  bg: "bg-warning/15" }
  if (a.includes("code") || a.includes("coding")) return { Icon: Code2,             color: "text-coding",   bg: "bg-coding/15"  }
  if (a.includes("job"))                          return { Icon: BriefcaseBusiness, color: "text-primary",  bg: "bg-primary/15" }
  if (a.includes("post"))                         return { Icon: Newspaper,         color: "text-coral",    bg: "bg-coral/15"   }
  if (a.includes("comment"))                      return { Icon: MessageSquare,     color: "text-success",  bg: "bg-success/15" }
  return { Icon: Zap, color: "text-primary", bg: "bg-primary/15" }
}

// ── Animated counter ──────────────────────────────────────────────────────────
function AnimatedNumber({ value }: { value: number }) {
  const motionVal = useMotionValue(0)
  const rounded = useTransform(motionVal, (v) => Math.round(v).toLocaleString())
  const [display, setDisplay] = useState("0")

  useEffect(() => {
    const controls = animate(motionVal, value, { duration: 1.4, ease: "easeOut" })
    const unsub = rounded.on("change", setDisplay)
    return () => { controls.stop(); unsub() }
  }, [value]) // eslint-disable-line

  return <span>{display}</span>
}

// ── Combined Hero + XP Level card ────────────────────────────────────────────
function HeroLevelCard({ firstName, collegeName, data, rank }: { firstName: string; collegeName?: string; data: DashboardData; rank: number }) {
  const { current, next, progressPct, pointsNeeded } = getLevelProgress(data.points)
  const R = 34
  const circumference = 2 * Math.PI * R
  const shield = getShield(data.points)
  const greeting = (() => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening" })()

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative h-full overflow-hidden rounded-2xl p-5 text-white shadow-lg shadow-black/15 ring-1 ring-inset ring-white/10 flex flex-col justify-between"
      style={{ background: "linear-gradient(120deg, #312E81 0%, #1E1B4B 55%, #3B2C6B 100%)" }}
    >
      <SurfaceTexture />
      <div className="absolute -top-16 -right-10 w-56 h-56 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

      {/* ── Top: greeting + badges ── */}
      <div className="relative">
        <motion.h1 className="text-2xl sm:text-3xl font-bold font-serif leading-tight"
          initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1, duration: 0.4 }}>
          {greeting}, {firstName} 👋
        </motion.h1>

        {/* ── Single row: college + rank + active days ── */}
        <motion.div className="flex items-center gap-2 flex-wrap mt-3"
          initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          {collegeName && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-white/15 text-white border border-white/25">
              🏫 {collegeName}
            </span>
          )}
          {rank > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-white/15 text-white border border-white/25">
              🏆 Rank #{rank}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-white/15 text-white border border-white/25">
            📅 {activeDays(data.activity_map)} active days in last {ACTIVE_WINDOW}
          </span>
          {data.solved_count > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-white/15 text-white border border-white/25">
              💻 {data.solved_count} solved
            </span>
          )}
        </motion.div>
      </div>

      {/* ── Bottom: XP ring + level ── */}
      <motion.div className="relative flex items-center gap-4 mt-4 pt-4 border-t border-white/15"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
        <div className="relative flex-shrink-0">
          <svg width="88" height="88" className="-rotate-90">
            <circle cx="44" cy="44" r={R} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="7" />
            <motion.circle cx="44" cy="44" r={R} fill="none" stroke={current.barColor} strokeWidth="7" strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: circumference - (progressPct / 100) * circumference }}
              transition={{ duration: 1.4, ease: "easeOut", delay: 0.4 }}
              style={{ filter: `drop-shadow(0 0 6px ${current.barColor}aa)` }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <motion.span className="text-2xl leading-none" animate={{ rotate: [0, -12, 12, -6, 6, 0] }} transition={{ delay: 0.7, duration: 0.7 }}>
              {current.emoji}
            </motion.span>
            <span className="text-[9px] text-white/60 mt-0.5">Lv.{current.level}</span>
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] text-white/60 uppercase tracking-widest">Your Level</p>
          <div className="flex items-center gap-2 flex-wrap mt-0.5">
            <p className="text-2xl font-bold font-serif text-white">{current.name}</p>
            {shield.tier > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border text-white"
                style={{ borderColor: `${shield.gradientFrom}80`, background: `${shield.gradientFrom}30` }}>
                {shield.emoji} {shield.name}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-xl font-bold font-serif text-white"><AnimatedNumber value={data.points} /></span>
            <span className="text-sm text-white/70">XP</span>
          </div>
          {next ? (
            <div className="mt-2 space-y-1">
              <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
                <motion.div className="h-full rounded-full" style={{ background: current.barColor }}
                  initial={{ width: 0 }} animate={{ width: `${progressPct}%` }} transition={{ duration: 1.2, ease: "easeOut", delay: 0.45 }} />
              </div>
              <div className="flex items-center justify-between text-xs text-white/70">
                <span>{progressPct}%</span>
                <span>{next.emoji} {next.name} · {pointsNeeded} pts</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 mt-1">
              <motion.span animate={{ scale: [1, 1.25, 1] }} transition={{ repeat: Infinity, duration: 2.5 }}>👑</motion.span>
              <p className="text-sm font-semibold text-amber-300">Legend.</p>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}

// ── Typewriter quote banner ───────────────────────────────────────────────────
function QuoteBanner({ streak }: { streak: number }) {
  const quote = getDailyQuote(streak)
  const [visible, setVisible] = useState(true)
  const [typed, setTyped] = useState("")
  const [done, setDone] = useState(false)

  useEffect(() => {
    let i = 0
    setTyped("")
    setDone(false)
    const id = setInterval(() => {
      i++
      setTyped(quote.text.slice(0, i))
      if (i >= quote.text.length) { clearInterval(id); setDone(true) }
    }, 18)
    return () => clearInterval(id)
  }, [quote.text])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div initial={{ opacity: 0, y: -10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45 }}>
          <div className="relative overflow-hidden rounded-xl border border-primary/25 bg-gradient-to-r from-primary/10 via-coding/8 to-warning/8 px-5 py-4">
            <motion.div className="absolute top-0 left-0 h-px bg-gradient-to-r from-transparent via-primary to-coding w-full"
              initial={{ x: "-100%" }} animate={{ x: "100%" }} transition={{ duration: 2.5, repeat: Infinity, ease: "linear", repeatDelay: 4 }} />
            <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-primary/8 blur-2xl pointer-events-none" />
            <div className="flex items-start gap-3">
              <motion.div className="flex-shrink-0 p-2 rounded-lg bg-gradient-to-br from-primary/25 to-coding/15 mt-0.5 border border-primary/20"
                animate={{ rotate: [0, -6, 6, -3, 3, 0] }} transition={{ delay: 1.8, duration: 0.7 }}>
                <Quote className="h-4 w-4 text-primary" />
              </motion.div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground leading-relaxed">
                  &ldquo;{typed}
                  {!done && <motion.span className="inline-block w-0.5 h-3.5 bg-primary ml-0.5 align-middle rounded-sm" animate={{ opacity: [1, 0, 1] }} transition={{ duration: 0.6, repeat: Infinity }} />}
                  &rdquo;
                </p>
                <motion.p className="text-xs text-muted-foreground mt-1" initial={{ opacity: 0 }} animate={{ opacity: done ? 1 : 0 }} transition={{ duration: 0.5 }}>
                  — {quote.author}
                </motion.p>
              </div>
              <button onClick={() => setVisible(false)} className="flex-shrink-0 text-muted-foreground/40 hover:text-muted-foreground text-xs leading-none mt-0.5 transition-colors" aria-label="Dismiss">✕</button>
            </div>
            {streak >= 7 && (
              <motion.div className="absolute right-5 top-1/2 -translate-y-1/2 text-xl opacity-20 pointer-events-none"
                animate={{ scale: [1, 1.15, 1], rotate: [0, 6, -6, 0] }} transition={{ repeat: Infinity, duration: 3 }}>🔥</motion.div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ── Placement Readiness Card ──────────────────────────────────────────────────
type ReadinessCat = { label: string; pct: number | null; icon: string; barClass: string; barGlow: string; note?: string }

/** The page's own readiness, for colleges without Saarthi. Only real numbers:
 *  an area with no activity yet is 0, never a guess derived from points. */
function activityReadiness(data: DashboardData): { overall: number; cats: ReadinessCat[] } {
  const streakPct = Math.min(100, Math.round((data.streak / 30) * 100))
  const codingPct = Math.min(100, Math.round((data.solved_count / CODING_GOAL) * 100))
  const mcqPct    = Math.min(100, data.mcq_accuracy)
  const assignPct = Math.min(100, data.best_assignment_pct)
  const modulePct = data.course_progress.length > 0
    ? Math.round(data.course_progress.reduce((s, c) => s + c.percentage, 0) / data.course_progress.length)
    : 0
  return {
    overall: Math.round(modulePct * 0.25 + mcqPct * 0.25 + codingPct * 0.20 + assignPct * 0.15 + streakPct * 0.15),
    cats: [
      { label: "Modules",      pct: modulePct, icon: "📚", barClass: "bg-primary", barGlow: "var(--primary)" },
      { label: "MCQ Accuracy", pct: mcqPct,    icon: "❓", barClass: "bg-coding",  barGlow: "var(--coding)"  },
      { label: "Coding",       pct: codingPct, icon: "💻", barClass: "bg-success", barGlow: "var(--success)" },
      { label: "Assignments",  pct: assignPct, icon: "📋", barClass: "bg-warning", barGlow: "var(--warning)" },
      { label: "Streak",       pct: streakPct, icon: "🔥", barClass: "bg-streak",  barGlow: "var(--streak)"  },
    ],
  }
}

const SAARTHI_CAT: Record<string, Pick<ReadinessCat, "icon" | "barClass" | "barGlow">> = {
  academic: { icon: "🎓", barClass: "bg-primary", barGlow: "var(--primary)" },
  skills:   { icon: "🧠", barClass: "bg-coding",  barGlow: "var(--coding)"  },
  practice: { icon: "💻", barClass: "bg-success", barGlow: "var(--success)" },
  profile:  { icon: "👤", barClass: "bg-warning", barGlow: "var(--warning)" },
}

/** ONE readiness for the whole page. With Saarthi (AI pack) it is her score —
 *  the same number as the drawer and My Plan, live after every activity;
 *  otherwise the page's own activity score. */
function useReadiness(data: DashboardData | null) {
  const saarthi = usePlanStore((s) => s.plan?.readiness)
  return useMemo(() => {
    if (saarthi) {
      return {
        overall: saarthi.score,
        source: "saarthi" as const,
        next: saarthi.gaps?.[0]?.label ?? null,
        cats: saarthi.components.map((c): ReadinessCat => ({
          label: c.label,
          pct: c.counted === false ? null : Math.round((c.earned / Math.max(c.max, 1)) * 100),
          note: c.counted === false ? "not counted" : undefined,
          ...(SAARTHI_CAT[c.key] ?? SAARTHI_CAT.practice),
        })),
      }
    }
    if (!data) return null
    return { ...activityReadiness(data), source: "activity" as const, next: null }
  }, [saarthi, data])
}

function PlacementReadinessCard({ readiness }: { readiness: NonNullable<ReturnType<typeof useReadiness>> }) {
  const { overall, cats, source, next } = readiness

  const R = 62
  const circ = 2 * Math.PI * R
  const scoreGlow = overall >= 80 ? "#22c55e" : overall >= 60 ? "#f59e0b" : "#ef4444"
  const scoreClass = overall >= 80 ? "text-success" : overall >= 60 ? "text-warning" : "text-danger"
  const badgeClass = overall >= 80 ? "bg-success/15 text-success border border-success/25" : overall >= 60 ? "bg-warning/15 text-warning border border-warning/25" : "bg-danger/15 text-danger border border-danger/25"
  const label      = overall >= 80 ? "Excellent" : overall >= 60 ? "Good Progress" : overall >= 40 ? "Improving" : "Needs Work"


  return (
    <GlassCard className="h-full flex flex-col relative overflow-hidden">
      <div className="absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl pointer-events-none opacity-10" style={{ background: scoreGlow }} />

      {/* header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold font-serif text-foreground flex items-center gap-2">
          <Target className="h-4 w-4 text-primary" /> Placement Readiness
        </h3>
        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${badgeClass}`}>{label}</span>
      </div>

      {/* big centred donut */}
      <div className="flex justify-center mb-5">
        <div className="relative">
          <svg width="148" height="148" className="-rotate-90">
            <circle cx="74" cy="74" r={R} fill="none" stroke="currentColor" className="text-secondary/60" strokeWidth="12" />
            <motion.circle cx="74" cy="74" r={R} fill="none" stroke={scoreGlow} strokeWidth="12" strokeLinecap="round"
              strokeDasharray={circ}
              initial={{ strokeDashoffset: circ }}
              animate={{ strokeDashoffset: circ - (overall / 100) * circ }}
              transition={{ duration: 1.5, ease: "easeOut", delay: 0.4 }}
              style={{ filter: `drop-shadow(0 0 12px ${scoreGlow}aa)` }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-4xl font-bold font-serif ${scoreClass}`}>{overall}</span>
            <span className="text-[11px] text-muted-foreground">/ 100</span>
          </div>
        </div>
      </div>

      {/* category bars */}
      <div className="space-y-2.5">
        {cats.map((c, i) => (
          <div key={c.label}>
            <div className="flex justify-between items-center mb-1">
              <span className="text-[11px] text-muted-foreground">{c.icon} {c.label}</span>
              <span className="text-[11px] font-semibold text-foreground">{c.pct == null ? c.note : `${c.pct}%`}</span>
            </div>
            <div className="h-2 rounded-full bg-secondary/50 overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${c.barClass}`}
                initial={{ width: 0 }}
                animate={{ width: `${c.pct ?? 0}%` }}
                transition={{ duration: 1, ease: "easeOut", delay: 0.3 + i * 0.08 }}
                style={{ boxShadow: `0 0 6px ${c.barGlow}60` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* The old tip promised "+N pts this week → Elite badge" — no such badge or rule exists. */}
      {source === "saarthi" ? (
        <div className="mt-auto pt-3 text-xs text-muted-foreground bg-primary/8 border border-primary/15 rounded-lg px-3 py-2">
          {next ? <>💡 Next: <span className="text-primary font-semibold">{next}</span> · </> : null}
          Same score as Saarthi
        </div>
      ) : overall < 80 && (
        <div className="mt-auto pt-3 text-xs text-muted-foreground bg-primary/8 border border-primary/15 rounded-lg px-3 py-2">
          💡 Your weakest area above is the quickest way to raise this.
        </div>
      )}
    </GlassCard>
  )
}

// ── Activity Heatmap Card ─────────────────────────────────────────────────────
/** LOCAL calendar date. toISOString() is UTC — still yesterday in India until 5:30 a.m.;
 *  the backend keys `activity_map` by IST day. */
const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

/** Days counted by the banner and the heatmap card, today included. */
const ACTIVE_WINDOW = 31
const activeDays = (map: Record<string, number>) => {
  const now = new Date()
  return Array.from({ length: ACTIVE_WINDOW }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - i))
    .filter((d) => map[dayKey(d)] > 0).length
}

function ActivityHeatmapCard({ data }: { data: DashboardData }) {
  const now = new Date()

  const days = useMemo(() => Array.from({ length: 35 }, (_, i) => {
    const d = new Date(now)
    d.setDate(now.getDate() - (34 - i))
    const key = dayKey(d)
    return { key, count: data.activity_map[key] || 0 }
  }), [data.activity_map]) // eslint-disable-line

  const weeklyData = useMemo(() => Array.from({ length: 8 }, (_, w) => {
    let total = 0
    for (let d = 0; d < 7; d++) {
      const date = new Date(now)
      date.setDate(now.getDate() - ((7 - w) * 7 + d))
      total += data.activity_map[dayKey(date)] || 0
    }
    return total
  }), [data.activity_map]) // eslint-disable-line

  const maxW = Math.max(...weeklyData, 1)

  const activeCount = useMemo(() => activeDays(data.activity_map), [data.activity_map])

  const cellColor = (count: number) => {
    if (count === 0) return "bg-muted-foreground/20"
    if (count === 1) return "bg-success/50"
    if (count === 2) return "bg-success/70"
    if (count <= 4) return "bg-success/90"
    return "bg-success"
  }

  const barColor = (i: number) => {
    const colors = ["bg-primary", "bg-success", "bg-warning", "bg-coding", "bg-streak", "bg-coral", "bg-primary", "bg-success"]
    return colors[i % colors.length]
  }

  const miniStats = [
    { label: "Current Streak", value: data.streak,         icon: "🔥", colorClass: "text-streak",   bgClass: "bg-streak/20 border border-streak/30"   },
    { label: "Best Streak",    value: data.longest_streak, icon: "⚡", colorClass: "text-warning",  bgClass: "bg-warning/20 border border-warning/30"  },
    { label: "Days Active",    value: activeCount,         icon: "📅", colorClass: "text-primary",  bgClass: "bg-primary/20 border border-primary/30"  },
  ]

  return (
    <GlassCard className="h-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold font-serif text-foreground flex items-center gap-2">
          <Activity className="h-4 w-4 text-success" /> Activity Heatmap
        </h3>
        <span className="text-xs text-muted-foreground bg-secondary/40 px-2 py-0.5 rounded-full">{activeCount}/{ACTIVE_WINDOW} days</span>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4">
        {miniStats.map((s) => (
          <div key={s.label} className={`text-center rounded-xl py-2.5 px-1 ${s.bgClass}`}>
            <div className="text-base font-bold font-serif">
              <span>{s.icon} </span><span className={s.colorClass}>{s.value}</span>
            </div>
            <div className="text-[10px] text-muted-foreground leading-tight mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      <p className="text-[11px] leading-snug text-muted-foreground mb-4">
        🔥 To keep your streak, do one of these every day before midnight (IST): finish a lesson, answer a practice
        question, submit a coding or SQL solution, or complete an assessment, mock interview or exam. Missed a day? The first
        restore in 7 days is free, the second needs an extra task or points.
      </p>

      <div className="grid grid-cols-7 gap-1 mb-4">
        {days.map((d, i) => (
          <motion.div key={d.key}
            className={`aspect-square rounded-sm cursor-default transition-all hover:scale-125 hover:brightness-125 ${cellColor(d.count)}`}
            title={`${d.key}: ${d.count} activities`}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, delay: i * 0.008 }}
          />
        ))}
      </div>

      <div>
        <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">Weekly Activity</p>
        <div className="flex items-end gap-1" style={{ height: 52 }}>
          {weeklyData.map((val, i) => (
            <div key={i} className="flex-1 flex flex-col items-center justify-end gap-0.5" style={{ height: "100%" }}>
              <motion.div
                className={`w-full rounded-sm transition-opacity cursor-default hover:opacity-80 ${barColor(i)}`}
                style={{ height: `${Math.max(4, (val / maxW) * 100)}%` }}
                initial={{ scaleY: 0, originY: "100%" }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.5, delay: 0.4 + i * 0.05, ease: "easeOut" }}
                title={`${val} activities`}
              />
              <span className="text-[8px] text-muted-foreground/60">W{i + 1}</span>
            </div>
          ))}
        </div>
      </div>
    </GlassCard>
  )
}

// ── College Leaderboard Card ──────────────────────────────────────────────────
function CollegeLeaderboardCard({ leaderboard }: { leaderboard: LeaderboardEntry[] }) {
  const top3 = leaderboard.slice(0, 3)

  const listStudents = useMemo(() => {
    if (!leaderboard.length) return []
    // When podium shows top-3, exclude them from the row list to avoid duplication
    const base = leaderboard.length >= 3 ? leaderboard.slice(3) : leaderboard
    if (!base.length) return []
    const idx = base.findIndex(s => s.is_current_user)
    if (idx === -1) return base.slice(0, 6)
    const start = Math.max(0, Math.min(idx - 2, base.length - 6))
    return base.slice(start, start + 6)
  }, [leaderboard])

  const podiumOrder = top3.length >= 3 ? [top3[1], top3[0], top3[2]] : top3
  const podiumH = ["h-12", "h-20", "h-8"]
  const podiumLabel = ["#2", "#1", "#3"]
  const podiumMedal = ["🥈", "🥇", "🥉"]
  const podiumGrad = [
    "from-muted-foreground/20 to-muted-foreground/10 border-muted-foreground/20",
    "from-warning/30 to-warning/10 border-warning/30",
    "from-streak/20 to-streak/10 border-streak/20",
  ]
  const podiumAvatarStyle = [
    "ring-2 ring-muted-foreground/40 bg-secondary text-foreground",
    "ring-2 ring-warning/60 bg-warning/20 text-warning shadow-lg shadow-warning/20",
    "ring-2 ring-streak/40 bg-streak/15 text-streak",
  ]

  const rankBorderColor = (rank: number) => {
    if (rank === 1) return "border-l-2 border-l-warning"
    if (rank === 2) return "border-l-2 border-l-muted-foreground/40"
    if (rank === 3) return "border-l-2 border-l-streak"
    return ""
  }


  return (
    <GlassCard className="h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold font-serif text-foreground flex items-center gap-2">
          <Trophy className="h-4 w-4 text-warning" /> College Leaderboard
        </h3>
        <Link href="/leaderboard" className="text-xs text-primary hover:underline flex items-center gap-1">View all <ChevronRight className="h-3 w-3" /></Link>
      </div>

      {top3.length >= 3 && (
        <div className="flex items-end justify-center gap-3 mb-4">
          {podiumOrder.map((s, i) => (
            <div key={s.rank} className="flex flex-col items-center gap-1">
              <span className="text-base">{podiumMedal[i]}</span>
              <UserAvatar
                name={s.name}
                photoUrl={s.avatar}
                size="md"
                points={s.points}
                className={s.is_current_user ? "ring-2 ring-primary/60 shadow-lg shadow-primary/25" : ""}
              />
              <p className="text-[10px] text-muted-foreground font-medium truncate max-w-[60px] text-center">{s.is_current_user ? "You" : s.name.split(" ")[0]}</p>
              <div className={`w-14 rounded-t flex items-end justify-center pb-1 bg-gradient-to-t border-x border-t ${podiumH[i]} ${podiumGrad[i]}`}>
                <span className="text-[10px] font-bold text-muted-foreground">{podiumLabel[i]}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {leaderboard.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-4">No leaderboard data yet</p>
      ) : (
        // Fill whatever height the grid row gives the card (min 220px). The list is absolutely
        // positioned so its own length never stretches the row — it scrolls instead.
        <div className="relative flex-1 min-h-[220px]">
        <div className="absolute inset-0 space-y-1.5 overflow-y-auto pr-0.5">
          {listStudents.map((s, i) => (
            <motion.div key={s.rank}
              className={`flex items-center gap-2 px-2.5 py-2 rounded-lg ${s.is_current_user ? "bg-primary/10 border border-primary/25" : `bg-secondary/20 hover:bg-secondary/40 ${rankBorderColor(s.rank)}`} transition-colors`}
              initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}>
              <span className={`text-xs font-bold w-6 text-center flex-shrink-0 ${s.rank === 1 ? "text-warning" : s.rank === 2 ? "text-muted-foreground" : s.rank === 3 ? "text-streak" : "text-muted-foreground/60"}`}>#{s.rank}</span>
              <UserAvatar
                name={s.name}
                photoUrl={s.avatar}
                size="sm"
                points={s.points}
              />
              <span className={`flex-1 text-xs font-medium truncate ${s.is_current_user ? "text-primary" : "text-foreground"}`}>
                {s.is_current_user ? "You" : s.name}
              </span>
              <span className="text-xs text-warning font-semibold flex-shrink-0">⭐ {s.points.toLocaleString()}</span>
            </motion.div>
          ))}
        </div>
        </div>
      )}
    </GlassCard>
  )
}

// ── Active Courses ────────────────────────────────────────────────────────────
function ActiveCoursesCard({ courses }: { courses: CourseProgress[] }) {
  const courseStyles = [
    { bar: "bg-gradient-to-r from-primary/70 to-primary", border: "border-l-2 border-l-primary", glow: "hover:shadow-primary/15" },
    { bar: "bg-gradient-to-r from-success/70 to-success", border: "border-l-2 border-l-success",  glow: "hover:shadow-success/15" },
    { bar: "bg-gradient-to-r from-coding/70 to-coding",   border: "border-l-2 border-l-coding",   glow: "hover:shadow-coding/15"  },
  ]
  const activeCourses = courses.filter(c => c.percentage < 100).slice(0, 3)

  return (
    <GlassCard className="h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold font-serif text-foreground flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-primary" /> Active Courses
        </h3>
        <Link href="/learn" className="text-xs text-primary hover:underline flex items-center gap-1">All courses <ChevronRight className="h-3 w-3" /></Link>
      </div>
      {activeCourses.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-3">
          <p className="text-sm text-muted-foreground">No courses in progress yet</p>
          <Link href="/learn">
            <button className="text-xs text-primary border border-primary/30 px-3 py-1.5 rounded-lg hover:bg-primary/10 transition-colors">
              Browse Courses →
            </button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {activeCourses.map((c, i) => {
            const s = courseStyles[i % courseStyles.length]
            return (
              <motion.div key={c.course_id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }}>
                <Link href="/learn">
                  <div className={`p-3 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-all cursor-pointer group shadow-sm hover:shadow-md ${s.glow} ${s.border}`}>
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{c.course_title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{c.completed} of {c.total} lessons complete</p>
                      </div>
                      <span className="text-xs font-bold text-foreground ml-2 flex-shrink-0 bg-secondary/60 px-1.5 py-0.5 rounded-md">{c.percentage}%</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-secondary/60 overflow-hidden">
                        <motion.div className={`h-full rounded-full ${s.bar}`}
                          initial={{ width: 0 }} animate={{ width: `${c.percentage}%` }} transition={{ duration: 1, ease: "easeOut", delay: 0.2 + i * 0.1 }} />
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </div>
      )}
    </GlassCard>
  )
}

// ── Jobs for you ──────────────────────────────────────────────────────────────
// Was "X% Ready" per job — a number made from total points with fixed offsets,
// the same for every job. Now the backend's /jobs/for-you: jobs the student can
// actually apply to, eligible first, then the nearest deadline.
const ELIG_CHIP: Record<string, { label: string; cls: string }> = {
  eligible: { label: "Eligible", cls: "chip chip-success" },
  check:    { label: "Check eligibility", cls: "chip chip-warning" },
}

function UpcomingDrivesCard({ jobs }: { jobs: JobsForYou }) {
  const driveStyles = [
    { bg: "bg-primary/20",  text: "text-primary", border: "border border-primary/30" },
    { bg: "bg-success/20",  text: "text-success", border: "border border-success/30" },
    { bg: "bg-coding/20",   text: "text-coding",  border: "border border-coding/30"  },
    { bg: "bg-warning/20",  text: "text-warning", border: "border border-warning/30" },
  ]

  const drives = jobs.jobs
  const open = jobs.open

  const abbr = (company: string) =>
    company.split(" ").slice(0, 3).map(w => w[0]).join("").toUpperCase().slice(0, 4)

  return (
    <GlassCard className="h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold font-serif text-foreground flex items-center gap-2">
          <BriefcaseBusiness className="h-4 w-4 text-success" /> Jobs for you
        </h3>
        <Link href="/jobs" className="text-xs bg-warning/15 text-warning px-2 py-0.5 rounded-full font-semibold border border-warning/25 hover:bg-warning/25"
          title={`${open} you can apply to · ${jobs.total} on the Jobs page`}>
          {open} open →
        </Link>
      </div>
      {drives.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-3">
          <p className="text-sm text-muted-foreground">No open jobs you can apply to right now</p>
          <Link href="/jobs">
            <button className="text-xs text-primary border border-primary/30 px-3 py-1.5 rounded-lg hover:bg-primary/10 transition-colors">
              View Jobs →
            </button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {drives.map((d, i) => {
            const st = driveStyles[i % driveStyles.length]
            const daysAway = d.days_left
            const urgent = daysAway != null && daysAway <= 3
            const chip = ELIG_CHIP[d.eligibility?.status ?? ""]
            return (
              <motion.div key={d.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 * i }}>
                <Link href={`/jobs/${encodeURIComponent(String(d.id))}`}
                  className="flex items-center gap-3 p-3 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-all hover:shadow-md">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-[11px] font-bold flex-shrink-0 ${st.bg} ${st.text} ${st.border}`}>
                    {abbr(d.company)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{d.title}</p>
                    <p className="text-xs text-soft-foreground truncate">{d.company}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      {daysAway === 0
                        ? <span className="text-danger font-medium">Last day to apply</span>
                        : urgent
                          ? <span className="text-danger font-medium">{daysAway} day{daysAway === 1 ? "" : "s"} left</span>
                          : daysAway != null ? `${daysAway} days left` : "Applications open"}
                    </p>
                  </div>
                  {chip && <span className={`${chip.cls} flex-shrink-0`}>{chip.label}</span>}
                </Link>
              </motion.div>
            )
          })}
        </div>
      )}
    </GlassCard>
  )
}

// ── Weekly Missions ───────────────────────────────────────────────────────────
function WeeklyMissionsCard({ data }: { data: DashboardData }) {
  const missions = [
    // These two used LIFETIME counters (solved_count / best_assignment_pct) on a
    // card headed "Weekly Missions", so once a student had ever done them they
    // stayed ticked forever. Now read genuinely weekly fields.
    { label: "Solve 3 coding problems this week", done: (data.coding_week_count ?? 0) >= 3,        icon: "💻", doneClass: "bg-coding/10 border border-coding/25",   checkColor: "text-coding"  },
    { label: "Score 80%+ on an assignment",       done: (data.best_assignment_week_pct ?? 0) >= 80, icon: "📋", doneClass: "bg-warning/10 border border-warning/25",  checkColor: "text-warning" },
    { label: "Practice 20 MCQs this week",  done: data.mcq_week_count >= 20,      icon: "❓", doneClass: "bg-primary/10 border border-primary/25",  checkColor: "text-primary" },
    { label: "Complete 1 lesson this week", done: data.lesson_week_count >= 1,    icon: "📚", doneClass: "bg-success/10 border border-success/25",  checkColor: "text-success" },
    { label: "Maintain a daily streak",     done: data.streak >= 1,               icon: "🔥", doneClass: "bg-streak/10 border border-streak/25",    checkColor: "text-streak"  },
  ]
  const done = missions.filter(m => m.done).length
  const pct  = Math.round((done / missions.length) * 100)
  // Same week the backend counts (Monday–Sunday IST). getDay() counted to Sunday
  // while the counts were a rolling 7 days.
  const daysLeft = data.week_days_left ?? (7 - ((new Date().getDay() + 6) % 7))

  return (
    <GlassCard>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold font-serif text-foreground">🎯 Weekly Missions</h3>
        <span className="text-xs bg-secondary/50 border border-border px-2 py-0.5 rounded-full text-muted-foreground">{done} of {missions.length} done · {daysLeft}d left</span>
      </div>
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-2.5 rounded-full bg-secondary/50 overflow-hidden">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-primary/70 via-success/80 to-success relative overflow-hidden"
            initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, ease: "easeOut" }}>
            <motion.div className="absolute inset-0 bg-white/25"
              initial={{ x: "-100%" }} animate={{ x: "200%" }}
              transition={{ duration: 1.5, delay: 1.2, ease: "easeInOut" }} />
          </motion.div>
        </div>
        <span className="text-xs font-bold text-foreground flex-shrink-0">{pct}%</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {missions.map((m, i) => (
          <motion.div key={m.label}
            className={`flex items-center gap-2.5 p-2.5 rounded-lg transition-colors ${m.done ? m.doneClass : "bg-secondary/20 hover:bg-secondary/40 border border-transparent"}`}
            initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}>
            <span className="text-sm flex-shrink-0">{m.icon}</span>
            <span className={`flex-1 text-xs leading-snug ${m.done ? "text-muted-foreground line-through" : "text-foreground"}`}>{m.label}</span>
            {m.done && (
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, delay: 0.1 * i }}>
                <CheckSquare className={`h-4 w-4 flex-shrink-0 ${m.checkColor}`} />
              </motion.div>
            )}
          </motion.div>
        ))}
      </div>
    </GlassCard>
  )
}

/** Solved problems that count as 100% coding, and the score below which an area needs attention. */
const CODING_GOAL = 50
const ATTENTION_BELOW = 70

// ── Intelligence & Insights ───────────────────────────────────────────────────
function InsightsRow({ data }: { data: DashboardData }) {
  const pointItems = [
    { label: "Assignment due", pts: 30, icon: "📋" },
    { label: "5 MCQs",         pts: 15, icon: "❓" },
    { label: "1 Problem",      pts: 30, icon: "💻" },
    { label: "Streak bonus",   pts: 25, icon: "🔥" },
    ...(data.mcq_accuracy < 70 && data.mcq_accuracy > 0
      ? [{ label: "Weak area practice", pts: 40, icon: "⚠️" }]
      : [{ label: "Extra credit",       pts: 20, icon: "⭐" }]),
  ]
  const totalAvail = pointItems.reduce((s, p) => s + p.pts, 0)

  const codingPct = Math.min(100, Math.round((data.solved_count / CODING_GOAL) * 100))
  const weakerArea = codingPct <= data.mcq_accuracy ? "Coding Practice" : "MCQ Practice"
  const weakerPct  = codingPct <= data.mcq_accuracy ? codingPct : data.mcq_accuracy
  const needsAttention = weakerPct < ATTENTION_BELOW
  const problemsLeft = Math.ceil((CODING_GOAL * ATTENTION_BELOW) / 100) - data.solved_count

  const achievements = useMemo(() => {
    const list: { name: string; emoji: string; pts: number; desc: string }[] = []
    if (data.streak >= 7)               list.push({ name: `${data.streak}-Day Streak`,    emoji: "🔥", pts: 25,  desc: "Active streak" })
    if (data.streak >= 30)              list.push({ name: "30-Day Warrior",               emoji: "⚡", pts: 100, desc: "Monthly streak" })
    if (data.solved_count >= 1)         list.push({ name: "First Problem Solved",         emoji: "💻", pts: 30,  desc: `${data.solved_count} solved total` })
    if (data.solved_count >= 10)        list.push({ name: "10 Problems Solved",           emoji: "🧠", pts: 50,  desc: "Coding milestone" })
    if (data.best_assignment_pct >= 80) list.push({ name: "Assignment Star",              emoji: "📋", pts: 50,  desc: `${data.best_assignment_pct}% best score` })
    if (data.mcq_accuracy >= 80)        list.push({ name: "MCQ Master",                  emoji: "❓", pts: 40,  desc: `${data.mcq_accuracy}% accuracy` })
    if (list.length === 0)              list.push({ name: "Getting Started",              emoji: "🌱", pts: 0,   desc: "Keep going!" })
    return list.slice(0, 4)
  }, [data])

  const badgeGap = Math.max(0, 5000 - data.points)

  return (
    <div className="space-y-3">
      <SectionHeading icon={Sparkles} color={adminCardColor(1)} title="Intelligence & Insights" subtitle="Points to earn, weak spots & achievements" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

        {/* Points Available Today */}
        <GlassCard className="relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-warning/60 via-warning to-warning/60 rounded-t-xl" />
          <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-warning/10 blur-2xl pointer-events-none" />
          <h4 className="text-xs font-semibold text-foreground mb-3 flex items-center gap-1.5 mt-1">⚡ Points Available Today</h4>
          <motion.p className="text-3xl font-bold font-serif text-warning mb-1"
            initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3, type: "spring" }}>
            +{totalAvail}
          </motion.p>
          <p className="text-xs text-muted-foreground mb-3">pts waiting to be earned</p>
          <div className="space-y-1.5">
            {pointItems.map((p) => (
              <div key={p.label} className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">{p.icon} {p.label}</span>
                <span className="text-xs font-semibold text-warning bg-warning/10 px-1.5 py-0.5 rounded-md">+{p.pts}</span>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Needs Attention — or "On track" once both areas reach the mark */}
        <GlassCard className="relative overflow-hidden">
          <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r rounded-t-xl ${needsAttention ? "from-danger/60 via-danger to-danger/60" : "from-success/60 via-success to-success/60"}`} />
          <div className={`absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl pointer-events-none ${needsAttention ? "bg-danger/8" : "bg-success/8"}`} />
          <h4 className="text-xs font-semibold text-foreground mb-3 mt-1">{needsAttention ? "⚠️ Needs Attention" : "✅ On Track"}</h4>
          <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold mb-2 border ${needsAttention ? "bg-danger/15 text-danger border-danger/20" : "bg-success/15 text-success border-success/20"}`}>
            🎯 {needsAttention ? weakerArea : "MCQ & Coding"}
          </span>
          <motion.p className={`text-3xl font-bold font-serif mb-1 ${needsAttention ? "text-danger" : "text-success"}`}
            initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.35, type: "spring" }}>
            {weakerPct}%
          </motion.p>
          <p className="text-xs text-muted-foreground mb-3">
            {data.mcq_accuracy > 0 ? `MCQ accuracy: ${data.mcq_accuracy}%` : "No correct MCQs yet"}
            {" · "}Coding: {data.solved_count >= CODING_GOAL ? `${data.solved_count} solved` : `${data.solved_count} of ${CODING_GOAL} solved`}
          </p>
          <p className="text-xs text-muted-foreground mb-3">
            {!needsAttention
              ? `Both areas are at ${ATTENTION_BELOW}% or more. Keep practising to stay there.`
              : weakerArea === "Coding Practice"
                ? `Solve ${problemsLeft} more problem${problemsLeft === 1 ? "" : "s"} to reach ${ATTENTION_BELOW}%.`
                : `Practise MCQs to bring your accuracy up to ${ATTENTION_BELOW}%.`}
          </p>
          <Link href={weakerArea === "Coding Practice" ? "/coding" : "/practice-mcq"}>
            <button className={`w-full py-2 rounded-lg bg-gradient-to-r border text-xs font-semibold transition-all ${needsAttention
              ? "from-danger/20 to-danger/10 hover:from-danger/30 hover:to-danger/20 border-danger/25 text-danger"
              : "from-success/20 to-success/10 hover:from-success/30 hover:to-success/20 border-success/25 text-success"}`}>
              Practice Now · +{data.mcq_accuracy < 70 && data.mcq_accuracy > 0 ? 40 : 30} pts
            </button>
          </Link>
        </GlassCard>

        {/* Recent Activity */}
        <GlassCard className="relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary/60 via-primary to-primary/60 rounded-t-xl" />
          <div className="flex items-center justify-between mb-3 mt-1">
            <h4 className="text-xs font-semibold text-foreground">📋 Recent Activity</h4>
            <span className="text-xs bg-primary/15 text-primary px-2 py-0.5 rounded-full border border-primary/20">{data.recent_activity.length} events</span>
          </div>
          {data.recent_activity.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">No activity yet — start learning!</p>
          ) : (
            <div className="space-y-2.5 mb-3">
              {data.recent_activity.slice(0, 4).map((a) => {
                const { Icon, color, bg } = getActionMeta(a.action)
                const timeAgo = (() => {
                  const diff = Date.now() - new Date(a.created_at).getTime()
                  const mins = Math.floor(diff / 60000)
                  if (mins < 60) return `${mins}m ago`
                  const hrs = Math.floor(mins / 60)
                  if (hrs < 24) return `${hrs}h ago`
                  return `${Math.floor(hrs / 24)}d ago`
                })()
                return (
                  <div key={a.id} className="flex items-center gap-2.5">
                    <div className={`w-7 h-7 rounded-full ${bg} flex items-center justify-center flex-shrink-0`}>
                      <Icon className={`h-3.5 w-3.5 ${color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">{a.action}</p>
                      <p className="text-[10px] text-muted-foreground">{timeAgo}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </GlassCard>

        {/* Achievements */}
        <GlassCard className="relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-success/60 via-success to-success/60 rounded-t-xl" />
          <div className="flex items-center justify-between mb-3 mt-1">
            <h4 className="text-xs font-semibold text-foreground">🏅 Achievements</h4>
            <span className="text-xs text-success bg-success/15 border border-success/20 px-2 py-0.5 rounded-full cursor-pointer">{achievements.length} earned</span>
          </div>
          <div className="space-y-2.5 mb-3">
            {achievements.map((b, i) => (
              <motion.div key={b.name} className="flex items-center gap-2.5"
                initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: i * 0.05 }}>
                <span className="text-lg flex-shrink-0">{b.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">{b.name}</p>
                  <p className="text-[10px] text-muted-foreground">{b.desc}</p>
                </div>
                {b.pts > 0 && <span className="text-xs text-success font-semibold bg-success/10 px-1.5 py-0.5 rounded-md">+{b.pts}</span>}
              </motion.div>
            ))}
          </div>
          {badgeGap > 0 && (
            <div className="text-[10px] text-muted-foreground bg-primary/8 border border-primary/15 rounded-lg px-2 py-1.5">
              Next: <span className="text-primary font-semibold">Placement Warrior</span> at 5,000 pts — {badgeGap.toLocaleString()} away
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  )
}

/** Holds a card's place while its own data loads. */
function LoadingCard() {
  return (
    <GlassCard className="h-full min-h-48 flex items-center justify-center">
      <Loader2 className="h-6 w-6 text-primary animate-spin" />
    </GlassCard>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { user, updateUser } = useAuthStore()
  // Saarthi no longer lives on this page — she is the right-edge drawer
  // mounted by SaarthiMount in the dashboard layout, on every route.
  const { data = null, loading } = usePageData<DashboardData>(
    ["dashboard"], () => api.get("/student/dashboard").then((r) => r.data), { error: "Failed to load dashboard" })
  // Undefined = still loading. The page shows as soon as `data` is in; these cards fill in on their own.
  // The first 10 and the places around the student: all this card shows
  const board = usePageData(["leaderboard", "college", 10], () => getLeaderboard({ scope: "college", top: 10 }))
  const leaderboard = useMemo<LeaderboardEntry[] | null>(
    () => (board.data ? [...board.data.top, ...belowTop(board.data)] : board.failed ? [] : null), [board.data, board.failed])
  // Not the whole /jobs/ feed: that eligibility-checks ~500 jobs to show 3.
  const forYou = usePageData<JobsForYou>(
    ["jobs-for-you"], () => api.get("/jobs/for-you", { params: { limit: 3 } }).then((r) => r.data))
  const jobs = forYou.data ?? (forYou.failed ? { jobs: [], open: 0, total: 0 } : null)
  const readiness = useReadiness(data)

  // The sidebar shows these too
  useEffect(() => {
    if (!data) return
    updateUser({
      points: data.points,
      streak: data.streak,
      college_name: data.college_name ?? undefined,
      college_logo_url: data.college_logo_url ?? undefined,
    })
  }, [data, updateUser])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    )
  }

  const firstName = (() => {
    const n = user?.name?.split(" ")[0] ?? "Student"
    return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase()
  })()

  const readinessScore = readiness?.overall ?? 0

  const STAT_CARDS = [
    { title: "Readiness Score", value: readinessScore, suffix: "", icon: Target, bar: readinessScore },
    { title: "Total Points", value: data?.points ?? 0, suffix: "", icon: Star, bar: undefined as number | undefined },
    { title: "Day Streak", value: data?.streak ?? 0, suffix: "d", icon: Flame, bar: undefined as number | undefined },
    { title: "Problems Solved", value: data?.solved_count ?? 0, suffix: "", icon: Code2, bar: undefined as number | undefined },
  ]

  return (
    <div className="space-y-6">

      {/* ── Hero + Stat cards row ── */}
      {data && (
        <motion.div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-stretch"
          initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
          <div className="lg:col-span-3">
            <HeroLevelCard firstName={firstName} collegeName={user?.college_name} data={data} rank={data.rank} />
          </div>
          <div className="lg:col-span-2 grid grid-cols-2 gap-3">
            {STAT_CARDS.map((s, i) => (
              <AdminStatCard
                key={s.title}
                index={i}
                icon={s.icon}
                label={s.title}
                value={<><AnimatedNumber value={s.value} />{s.suffix}</>}
                bar={s.bar}
                delay={0.08 * i + 0.15}
              />
            ))}
          </div>
        </motion.div>
      )}

      {/* ── A missed day to win back before midnight (only renders then) ── */}
      <StreakRestoreCard />

      {/* ── Exams to write now or soon (only renders when there are any) ── */}
      <UpcomingExams />

      {/* ── Today on the daily path (only renders once a goal is set) ── */}
      <PathCard />

      {/* ── Academic details missing ──
          Drives that filter on CGPA / backlogs stay closed without them (same rule as
          the drive pages). For every student, not just Saarthi's: she only raises it
          for a drive in the next 3 weeks. */}
      {data?.academic?.missing && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-warning/30 bg-warning/10 px-5 py-4">
          <div className="flex items-start gap-2.5">
            <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div>
              <p className="text-sm font-semibold text-foreground">
                {data.academic.pending_request ? "Your academic details are awaiting approval" : "Add your CGPA and backlog count"}
              </p>
              <p className="text-xs text-soft-foreground mt-0.5">
                {data.academic.pending_request
                  ? "Your placement cell is reviewing them. Drives that check CGPA or backlogs open up once they're approved."
                  : data.academic.drives_blocked > 0
                    ? `${data.academic.drives_blocked} upcoming drive${data.academic.drives_blocked === 1 ? " is" : "s are"} closed to you until they're on record.`
                    : "Placement drives that check CGPA or backlogs stay closed until they're on record."}
              </p>
            </div>
          </div>
          {!data.academic.pending_request && (
            <Link href="/profile?tab=academic" className="flex-shrink-0">
              <button className="px-3 py-1.5 rounded-lg border border-warning/30 bg-warning/15 hover:bg-warning/25 text-xs font-semibold text-warning transition-colors">
                Add my details
              </button>
            </Link>
          )}
        </motion.div>
      )}

      {/* ── Rank alert banner ── */}
      {data && data.rank > 1 && (
        <motion.div className="relative overflow-hidden rounded-xl border border-warning/25 bg-gradient-to-r from-warning/10 via-warning/6 to-primary/8 px-5 py-4"
          initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <motion.div className="absolute top-0 left-0 h-px bg-gradient-to-r from-transparent via-warning to-primary w-full"
            initial={{ x: "-100%" }} animate={{ x: "100%" }} transition={{ duration: 3, repeat: Infinity, ease: "linear", repeatDelay: 5 }} />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-foreground">
                You&apos;re ranked <span className="text-primary">#{data.rank}</span> in your college 👀
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Keep solving problems — every point counts toward climbing the leaderboard!
              </p>
            </div>
            <Link href="/leaderboard" className="flex-shrink-0">
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-warning/30 bg-warning/10 hover:bg-warning/20 text-xs font-semibold text-warning transition-colors">
                <Trophy className="h-3.5 w-3.5" /> View Leaderboard
              </button>
            </Link>
          </div>
        </motion.div>
      )}

      {/* ── Quote banner ── */}
      {data && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
          <QuoteBanner streak={data.streak} />
        </motion.div>
      )}

      {/* ── 3-col: Placement Readiness | Heatmap | Leaderboard ── */}
      {data && (
        <motion.div className="space-y-3"
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
          <SectionHeading icon={Target} color={adminCardColor(0)} title="Placement Snapshot" subtitle="Your readiness, activity & college standing" />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* Same number as the stat card above and, with the AI pack, as Saarthi. */}
            {readiness && <PlacementReadinessCard readiness={readiness} />}
            <ActivityHeatmapCard data={data} />
            {leaderboard ? <CollegeLeaderboardCard leaderboard={leaderboard} /> : <LoadingCard />}
          </div>
        </motion.div>
      )}

      {/* ── Time spent per day ── */}
      {data && <TimeSpentCard endpoint="/student/time-spent" title="Your time on CareerEzi" />}

      {/* ── 2-col: Active Courses | Upcoming Drives ── */}
      {data && (
        <motion.div className="space-y-3"
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <SectionHeading icon={Rocket} color={adminCardColor(2)} title="Keep Learning" subtitle="Courses in progress & jobs to apply for" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ActiveCoursesCard courses={data.course_progress} />
            {jobs ? <UpcomingDrivesCard jobs={jobs} /> : <LoadingCard />}
          </div>
        </motion.div>
      )}

      {/* ── Coding Profiles (only renders when something is connected) ── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}>
        <CodingProfileStats withHeading singleRow />
      </motion.div>

      {/* ── This week ──
          The personalised version of this lives in Saarthi's drawer now, so
          the page always shows the static missions. */}
      {data && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
          <WeeklyMissionsCard data={data} />
        </motion.div>
      )}

      {/* ── Intelligence & Insights ── */}
      {data && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
          <InsightsRow data={data} />
        </motion.div>
      )}

    </div>
  )
}
