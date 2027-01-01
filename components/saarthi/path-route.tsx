"use client"

/**
 * The daily path drawn as a winding road: one stop a day, the test at the end.
 * Scroll it, tap a stop to open that day.
 */

import { useCallback, useEffect, useRef } from "react"
import { motion, useReducedMotion } from "framer-motion"
import {
  Check, ChevronLeft, ChevronRight, CornerDownRight, Flag, LocateFixed, Mic, RotateCcw,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import type { PathDayShort } from "@/lib/ai"
import { cn } from "@/lib/utils"

const GAP = 96          // px between two days
const HEIGHT = 150
const at = (i: number) => ({ x: GAP / 2 + i * GAP, y: 52 + Math.sin(i * 0.95) * 24 })

/** A smooth line through the first `count` stops. */
function road(count: number) {
  let d = ""
  for (let i = 0; i < count; i++) {
    const p = at(i)
    if (!i) { d = `M ${p.x} ${p.y}`; continue }
    const q = at(i - 1)
    const mid = (p.x + q.x) / 2
    d += ` C ${mid} ${q.y}, ${mid} ${p.y}, ${p.x} ${p.y}`
  }
  return d
}

export function PathRoute({ days, today, open, onOpen, stayOnToday }: {
  days: PathDayShort[]
  today: number
  open: number
  onOpen: (n: number) => void
  /** The Today button only scrolls: opening a day leaves the page. */
  stayOnToday?: boolean
}) {
  const reduced = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)

  const centre = useCallback((n: number, smooth: boolean) => {
    const el = box.current
    if (el) el.scrollTo({ left: at(n - 1).x - el.clientWidth / 2, behavior: smooth ? "smooth" : "auto" })
  }, [])
  const page = (dir: 1 | -1) =>
    box.current?.scrollBy({ left: dir * box.current.clientWidth * 0.7, behavior: reduced ? "auto" : "smooth" })

  useEffect(() => { centre(today, false) }, [today, centre])

  return (
    <div>
      <div
        ref={box}
        className="overflow-x-auto overscroll-x-contain [mask-image:linear-gradient(to_right,transparent,black_24px,black_calc(100%-24px),transparent)]"
      >
        <ol className="relative" style={{ width: days.length * GAP, height: HEIGHT }}>
          <svg aria-hidden className="absolute inset-0" width={days.length * GAP} height={HEIGHT} fill="none">
            <path d={road(days.length)} stroke="var(--border)" strokeWidth={6} strokeLinecap="round" />
            {today > 1 && (
              <motion.path
                d={road(today)} stroke="var(--primary)" strokeWidth={6} strokeLinecap="round"
                initial={reduced ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.4, ease: "easeInOut" }}
              />
            )}
          </svg>
          {days.map((d, i) => {
            const p = at(i)
            const isToday = d.n === today
            return (
              <li key={d.n} className="absolute" style={{ left: p.x - GAP / 2, top: p.y - 22, width: GAP }}>
                <motion.button
                  type="button"
                  onClick={() => onOpen(d.n)}
                  aria-current={d.n === open ? "true" : undefined}
                  aria-label={`Day ${d.n}, ${d.title}, ${STATUS_TEXT[d.status]}`}
                  // Stops near today arrive one after another; the far ones are off screen anyway
                  initial={reduced || Math.abs(d.n - today) > 6 ? false : { opacity: 0, scale: 0.4 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.15 + Math.max(0, d.n - today + 6) * 0.06, type: "spring", stiffness: 380, damping: 20 }}
                  whileHover={reduced ? undefined : { y: -3 }}
                  whileTap={reduced ? undefined : { scale: 0.92 }}
                  className="group flex w-full flex-col items-center gap-1 rounded-xl px-1 text-center"
                >
                  <span className="relative grid h-11 w-11 place-items-center">
                    {isToday && (
                      <span aria-hidden className="absolute inset-0 rounded-full bg-primary/40 motion-safe:animate-ping" />
                    )}
                    <Stop day={d} isToday={isToday} isOpen={d.n === open} />
                  </span>
                  <span className={cn(
                    "line-clamp-2 text-[11px] leading-tight",
                    isToday || d.n === open ? "font-semibold text-foreground" : "text-soft-foreground",
                    d.status === "moved" && "text-muted-foreground line-through",
                  )}>
                    {d.title}
                  </span>
                  {d.score != null && (d.status === "done" || d.status === "partly") && (
                    <span className={cn("font-mono text-[11px] tabular-nums",
                      d.score >= 80 ? "text-success" : d.score >= 60 ? "text-soft-foreground" : "text-warning")}>
                      {d.score}%
                    </span>
                  )}
                </motion.button>
              </li>
            )
          })}
        </ol>
      </div>
      <div className="mt-1 flex items-center justify-center gap-1">
        <Button type="button" variant="ghost" size="icon" aria-label="Earlier days" onClick={() => page(-1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => { if (!stayOnToday) onOpen(today); centre(today, !reduced) }}>
          <LocateFixed className="mr-1.5 h-3.5 w-3.5" />Today
        </Button>
        <Button type="button" variant="ghost" size="icon" aria-label="Later days" onClick={() => page(1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

const STATUS_TEXT: Record<PathDayShort["status"], string> = {
  done: "done", today: "today", upcoming: "coming up", open: "to catch up",
  moved: "moved to a later day", skipped: "skipped", partly: "partly done",
}

function Stop({ day, isToday, isOpen }: { day: PathDayShort; isToday: boolean; isOpen: boolean }) {
  return (
    <span className={cn(
      // bg-card under the tint: the road must not show through
      "relative grid h-10 w-10 place-items-center rounded-full border-2 bg-card font-mono text-xs font-semibold tabular-nums transition-shadow",
      day.status === "done" ? "border-success text-success"
        : isToday ? "border-primary bg-primary text-primary-foreground"
        : day.status === "partly" ? "border-dashed border-success text-success"
        : day.status === "open" ? "border-warning text-warning"
        : day.status === "moved" || day.status === "skipped" ? "border-dashed border-border text-muted-foreground"
        : day.again ? "border-coding text-coding"
        : "border-border text-soft-foreground group-hover:border-primary/50",
      isOpen && "ring-4 ring-primary/25",
    )}>
      {day.status === "done" ? <Check className="h-4 w-4" />
        : day.status === "moved" ? <CornerDownRight className="h-4 w-4" />
        : day.type === "test" || day.type === "goal" ? <Flag className="h-4 w-4" />
        : day.type === "mock" ? <Mic className="h-4 w-4" />
        : day.again || day.type === "review" ? <RotateCcw className="h-4 w-4" />
        : day.n}
    </span>
  )
}
