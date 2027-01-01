"use client"

/**
 * The student's roadmap on the dashboard: today's topics, the next step and the road.
 * Shows nothing without a path. The plan itself is loaded by Saarthi's panel, in the layout.
 */

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowRight, CheckCircle2, Route } from "lucide-react"

import { GlassCard } from "@/components/glass-card"
import { PathRoute } from "@/components/saarthi/path-route"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchPath, type StudyPath } from "@/lib/ai"
import { studyTime } from "@/lib/study-time"
import { usePlanStore } from "@/store/planStore"

export function PathCard() {
  const reduced = useReducedMotion()
  const router = useRouter()
  const today = usePlanStore((s) => s.plan?.path_today)
  const target = usePlanStore((s) => s.plan?.target?.name)
  const loadedAt = usePlanStore((s) => s.loadedAt)
  const [path, setPath] = useState<StudyPath | null>(null)
  const [failed, setFailed] = useState(false)
  const has = !!today

  useEffect(() => {
    if (!has) return
    let alive = true
    fetchPath()
      .then((p) => { if (alive) { setPath(p); setFailed(false) } })
      .catch(() => { if (alive) setFailed(true) })          // today's topics still show
    return () => { alive = false }
  }, [has, loadedAt])

  if (!today) return null

  const next = today.steps.find((s) => !s.done)
  const done = today.steps.filter((s) => s.done).length
  const finished = today.status === "done"

  return (
    <motion.div initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <GlassCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex min-w-0 flex-wrap items-center gap-x-2 font-semibold">
            <Route className="h-4 w-4 shrink-0 text-primary" />
            Your roadmap: day {today.n} of {today.total}
            {target && <span className="font-normal text-soft-foreground">to {target}</span>}
          </h2>
          <Link href="/my-plan?day=today" className="text-sm font-medium text-primary hover:underline">Open my plan</Link>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4 rounded-xl border border-primary/25 bg-primary/8 p-4">
          <div className="min-w-0 flex-1 basis-60">
            <p className="text-xs text-soft-foreground">
              Today{today.minutes > 0 && `, about ${studyTime(today.minutes)}`}
            </p>
            <p className="font-serif text-lg font-bold leading-tight">{today.title}</p>
            {today.steps.length > 0 && (
              <>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
                  <motion.div
                    className="h-full origin-left rounded-full bg-primary"
                    initial={reduced ? false : { scaleX: 0 }} animate={{ scaleX: done / today.steps.length }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                </div>
                <p className="mt-1 text-xs text-soft-foreground">{done} of {today.steps.length} steps done</p>
              </>
            )}
          </div>
          {finished ? (
            <span className="chip chip-success inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" />Done for today</span>
          ) : next && (
            <Button asChild className="h-auto max-w-full whitespace-normal py-2 text-left">
              {/* A guide or the level check opens on My Plan */}
              <Link href={next.link ?? "/my-plan?day=today"}>
                <span className="min-w-0">
                  <span className="block text-xs font-normal opacity-90">{next.detail}</span>
                  {next.label}
                </span>
                <ArrowRight className="ml-1.5 h-4 w-4 shrink-0" />
              </Link>
            </Button>
          )}
        </div>

        {path ? (
          <div className="mt-4">
            <PathRoute days={path.days} today={path.today} open={path.today} stayOnToday
                       onOpen={(n) => router.push(`/my-plan?day=${n}`)} />
          </div>
        ) : !failed && <Skeleton className="mt-4 h-40 w-full rounded-xl" />}
      </GlassCard>
    </motion.div>
  )
}
