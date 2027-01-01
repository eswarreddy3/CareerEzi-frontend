"use client"

/**
 * The daily path drawn as a winding road: one stop a day, the test at the end.
 * Scroll it, tap a stop to open that day.
 *
 * Once it is on screen Saarthi travels the last stretch to today, the finished road fills
 * behind her and the stops arrive one by one. A day finished while looking bursts.
 * Loops move only transforms or the short stretch ahead, pause off screen, and none of it
 * runs under reduced motion.
 */

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { motion, useInView, useReducedMotion } from "framer-motion"
import {
  Check, ChevronLeft, ChevronRight, CornerDownRight, Flag, LocateFixed, Mic, RotateCcw,
} from "lucide-react"

import { SaarthiOrb } from "@/components/saarthi/orb"
import { Button } from "@/components/ui/button"
import type { PathDayShort } from "@/lib/ai"
import { cn } from "@/lib/utils"

const GAP = 96          // px between two days
const HEIGHT = 184
const ABOVE = 42        // Saarthi floats this far over the road
const ORB = 36
const TRIP = 3          // stops she travels to get to today
const AHEAD = 5         // stops the moving dashes reach
const NEAR = 7          // stops around today that arrive one by one; the rest are off screen
const at = (i: number) => ({ x: GAP / 2 + i * GAP, y: 82 + Math.sin(i * 0.95) * 24 })

/** A smooth line through the stops `from` to `to`, both included. */
function road(from: number, to: number) {
  const first = at(from)
  let d = `M ${first.x} ${first.y}`
  for (let i = from + 1; i <= to; i++) {
    const p = at(i)
    const q = at(i - 1)
    const mid = (p.x + q.x) / 2
    d += ` C ${mid} ${q.y}, ${mid} ${p.y}, ${p.x} ${p.y}`
  }
  return d
}

/** The same line as points, for something that moves along it. */
function trip(from: number, to: number) {
  const x = [at(from).x]
  const y = [at(from).y]
  for (let i = from + 1; i <= to; i++) {
    const p = at(i)
    const q = at(i - 1)
    for (let k = 1; k <= 8; k++) {
      const t = k / 8
      const u = 1 - t
      const mid = (p.x + q.x) / 2
      x.push(u ** 3 * q.x + 3 * u * t * mid + t ** 3 * p.x)
      y.push((u ** 3 + 3 * u * u * t) * q.y + (3 * u * t * t + t ** 3) * p.y)
    }
  }
  return { x: x.map((v) => v - ORB / 2), y: y.map((v) => v - ABOVE - ORB / 2) }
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
  const id = useId()
  const onScreen = useInView(box, { amount: 0.3 })
  const seen = useInView(box, { amount: 0.3, once: true }) || !!reduced      // the entrance waits for the student
  const last = days.length - 1
  const from = Math.max(0, today - 1 - TRIP)
  const path = useMemo(() => trip(from, today - 1), [from, today])
  const arrive = 0.4 + (today - 1 - from) * 0.45          // seconds until Saarthi reaches today
  const ring = at(open - 1)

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
            <defs>
              <linearGradient id={`${id}done`} gradientUnits="userSpaceOnUse" x1={at(0).x} x2={at(today - 1).x + 1} y1="0" y2="0">
                <stop offset="0%" stopColor="var(--success)" />
                <stop offset="100%" stopColor="var(--primary)" />
              </linearGradient>
            </defs>
            <path d={road(0, last)} stroke="var(--border)" strokeWidth={8} strokeLinecap="round" />
            {today > 1 && (
              <motion.path
                d={road(0, today - 1)} stroke={`url(#${id}done)`} strokeWidth={8} strokeLinecap="round"
                initial={reduced ? false : { pathLength: from / (today - 1), opacity: 0 }}
                animate={seen ? { pathLength: 1, opacity: 1 } : undefined}
                transition={{ pathLength: { duration: arrive, ease: "easeInOut" }, opacity: { duration: 0.2 } }}
              />
            )}
          </svg>
          {/* The way ahead: dashes running towards the goal. A small layer of its own, as it repaints */}
          {today - 1 < last && (
            <svg aria-hidden className="absolute top-0" style={{ left: at(today - 1).x }} fill="none"
                 width={Math.min(AHEAD, last - today + 1) * GAP} height={HEIGHT}
                 viewBox={`${at(today - 1).x} 0 ${Math.min(AHEAD, last - today + 1) * GAP} ${HEIGHT}`}>
              <path d={road(today - 1, Math.min(last, today - 1 + AHEAD))} stroke="var(--primary)" strokeOpacity={0.55}
                    strokeWidth={3} strokeLinecap="round" strokeDasharray="2 12"
                    className="motion-safe:animate-[road-flow_1.1s_linear_infinite]"
                    style={{ animationPlayState: onScreen ? "running" : "paused" }} />
            </svg>
          )}
          {/* The open day's ring glides from stop to stop */}
          <motion.span
            aria-hidden className="absolute left-0 top-0 h-[52px] w-[52px] rounded-full bg-primary/25"
            initial={false} animate={{ x: ring.x - 26, y: ring.y - 26 }}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 24 }}
          />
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
                  initial={reduced || Math.abs(d.n - today) > NEAR ? false : { opacity: 0, scale: 0.3, y: 18 }}
                  animate={seen ? { opacity: 1, scale: 1, y: 0 } : undefined}
                  transition={{ type: "spring", stiffness: 380, damping: 18, delay: Math.max(0, Math.min(d.n - 1 - from, 2 * NEAR)) * 0.09 }}
                  whileHover={reduced ? undefined : { y: -4, scale: 1.05, transition: HOVER }}
                  whileTap={reduced ? undefined : { scale: 0.92, transition: HOVER }}
                  className="group flex w-full flex-col items-center gap-1 rounded-xl px-1 text-center"
                >
                  <span className="relative grid h-11 w-11 place-items-center">
                    {isToday && (
                      <span aria-hidden className="absolute inset-0 rounded-full bg-primary/40 motion-safe:animate-ping"
                            style={{ animationPlayState: onScreen ? "running" : "paused" }} />
                    )}
                    <Stop day={d} isToday={isToday} wave={i === last && onScreen && !reduced} />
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
          {/* Saarthi, on her way to today */}
          <motion.div
            key={today} aria-hidden className="pointer-events-none absolute left-0 top-0"
            initial={reduced ? false : today > 1 ? { x: path.x[0], y: path.y[0], opacity: 0 } : { x: path.x[0], y: -50, opacity: 0 }}
            animate={!seen ? undefined : reduced ? { x: path.x.at(-1), y: path.y.at(-1) }
              : today > 1 ? { x: path.x, y: path.y, opacity: 1 } : { x: path.x[0], y: path.y[0], opacity: 1 }}
            transition={today > 1
              ? { duration: arrive, ease: "easeInOut", opacity: { duration: 0.3 } }
              : { type: "spring", stiffness: 180, damping: 10, delay: 0.3 }}
          >
            <SaarthiOrb size={ORB} mood={days[today - 1].status === "done" ? "celebrating" : "idle"} />
          </motion.div>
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

const HOVER = { type: "spring", stiffness: 400, damping: 20 } as const      // no waiting for the entrance delay

const STATUS_TEXT: Record<PathDayShort["status"], string> = {
  done: "done", today: "today", upcoming: "coming up", open: "to catch up",
  moved: "moved to a later day", skipped: "skipped", partly: "partly done",
}

const SPARKS = Array.from({ length: 10 }, (_, i) => {
  const angle = (i / 10) * 2 * Math.PI
  const far = i % 2 ? 30 : 40
  return { x: Math.cos(angle) * far, y: Math.sin(angle) * far, colour: ["bg-success", "bg-primary", "bg-warning", "bg-coding"][i % 4] }
})

/** A day that just got finished. */
function Burst() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
      <motion.span className="absolute h-10 w-10 rounded-full border-2 border-success"
                   initial={{ scale: 1, opacity: 0.9 }} animate={{ scale: 2.1, opacity: 0 }}
                   transition={{ duration: 0.7, ease: "easeOut" }} />
      {SPARKS.map((s, i) => (
        <motion.span key={i} className={cn("absolute h-1.5 w-1.5 rounded-full", s.colour)}
                     initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: s.x, y: s.y, opacity: 0, scale: 0.4 }}
                     transition={{ duration: 0.8, ease: "easeOut" }} />
      ))}
    </span>
  )
}

function Stop({ day, isToday, wave }: { day: PathDayShort; isToday: boolean; wave: boolean }) {
  const reduced = useReducedMotion()
  const before = useRef(day.status)
  const [burst, setBurst] = useState(false)
  useEffect(() => {
    const now = day.status === "done" && before.current !== "done"
    before.current = day.status
    setBurst(now)
  }, [day.status])

  return (
    <>
    {burst && !reduced && <Burst />}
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
    )}>
      {day.status === "done" ? (
        <motion.span initial={burst && !reduced ? { scale: 0, rotate: -60 } : false} animate={{ scale: 1, rotate: 0 }}
                     key={burst ? "new" : "old"} transition={{ type: "spring", stiffness: 420, damping: 12 }}>
          <Check className="h-4 w-4" />
        </motion.span>
      )
        : day.status === "moved" ? <CornerDownRight className="h-4 w-4" />
        : day.type === "test" || day.type === "goal" ? (
          <motion.span className="origin-bottom-left" animate={wave ? { rotate: [0, 14, -6, 10, 0] } : { rotate: 0 }}
                       transition={wave ? { duration: 1.8, repeat: Infinity, repeatDelay: 0.8, ease: "easeInOut" } : undefined}>
            <Flag className="h-4 w-4" />
          </motion.span>
        )
        : day.type === "mock" ? <Mic className="h-4 w-4" />
        : day.again || day.type === "review" ? <RotateCcw className="h-4 w-4" />
        : day.n}
    </span>
    </>
  )
}
