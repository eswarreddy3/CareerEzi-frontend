"use client"

/**
 * The student's roadmap on the dashboard: the days as circles, and the next step.
 * Tapping a day shows it here; the button opens it.
 * Shows nothing without a path. The plan itself is loaded by Saarthi's panel, in the layout.
 */

import { useEffect, useState } from "react"
import Link from "next/link"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowRight, CheckCircle2 } from "lucide-react"

import { GlassCard } from "@/components/glass-card"
import { SaarthiOrb } from "@/components/saarthi/orb"
import { PathRoute } from "@/components/saarthi/path-route"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchPath, type StudyPath } from "@/lib/ai"
import { studyTime } from "@/lib/study-time"
import { usePlanStore } from "@/store/planStore"

export function PathCard() {
  const reduced = useReducedMotion()
  const today = usePlanStore((s) => s.plan?.path_today)
  const target = usePlanStore((s) => s.plan?.target?.name)
  const loadedAt = usePlanStore((s) => s.loadedAt)
  const [path, setPath] = useState<StudyPath | null>(null)
  const [failed, setFailed] = useState(false)
  /** The day being looked at; null = today. */
  const [picked, setPicked] = useState<number | null>(null)
  const has = !!today

  useEffect(() => {
    if (!has) return
    let alive = true
    fetchPath(picked)
      .then((p) => { if (alive) { setPath(p); setFailed(false) } })
      .catch(() => { if (alive) setFailed(true) })          // today's topics still show
    return () => { alive = false }
  }, [has, loadedAt, picked])

  if (!today) return null

  const open = picked ?? path?.today ?? today.n
  const day = path?.day.n === open ? path.day : open === today.n ? today : null       // null while it loads
  const isToday = open === today.n
  const next = isToday ? day?.steps.find((s) => !s.done) : undefined
  const finished = isToday && today.status === "done"
  const here = `/my-plan?day=${isToday ? "today" : open}`         // where guides and the level check open

  return (
    <motion.div initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <GlassCard className="p-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <SaarthiOrb size={52} mood={finished ? "celebrating" : day ? "idle" : "thinking"} className="shrink-0" />
          <div className="min-w-0 flex-1 basis-44">
            <h2 className="text-sm text-soft-foreground">
              Your roadmap: day {today.n} of {today.total}{target && ` to ${target}`}
            </h2>
            <p className="font-serif text-xl font-bold leading-tight">{day?.title ?? path?.days[open - 1].title}</p>
            <p className="mt-0.5 text-xs text-soft-foreground">
              {isToday ? "Today" : `Day ${open}`}{day && day.minutes > 0 && `, about ${studyTime(day.minutes)}`}
            </p>
          </div>
          {finished ? (
            <span className="chip chip-success inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" />Done for today</span>
          ) : (
            <Button asChild className="h-auto max-w-full whitespace-normal px-4 py-2 text-left">
              <Link href={next?.link ?? here}>
                <span className="min-w-0">{next ? next.label : isToday ? "Open my plan" : `Open day ${open}`}</span>
                <ArrowRight className="ml-1.5 h-4 w-4 shrink-0" />
              </Link>
            </Button>
          )}
        </div>

        {path ? (
          <div className="mt-4">
            <PathRoute days={path.days} today={path.today} open={open} steps={day?.steps}
                       onOpen={(n) => setPicked(n === path.today ? null : n)} />
          </div>
        ) : !failed && <Skeleton className="mt-4 h-52 w-full rounded-2xl" />}
      </GlassCard>
    </motion.div>
  )
}
