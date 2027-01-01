"use client"

/**
 * The daily path as a roadmap: a circle a day on one winding line, filled up to today.
 *
 * Tap a day (or use the arrow keys) and Saarthi travels the curve to it. Hovering a day draws the
 * way there, a subject lights up its days, the line can be dragged, the bar below slides through
 * the whole path, and "Play" tours it. Motion runs along the line and never bounces.
 *
 * The entrance waits until it is on screen, the light on the line pauses off screen, and none of
 * it runs under reduced motion.
 */

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "framer-motion"
import {
  BookOpen, Brain, Check, ChevronLeft, ChevronRight, CornerDownRight, Flag, Mic, Play, RotateCcw, Square,
} from "lucide-react"

import { Arc, EASE, PALETTE, tint } from "@/components/saarthi/agents"
import { SaarthiOrb } from "@/components/saarthi/orb"
import { Button } from "@/components/ui/button"
import type { PathDayShort, PathStep } from "@/lib/ai"
import { cn } from "@/lib/utils"

const PITCH = 124       // centre to centre
const DOT = 48
const RING = 64         // around the open day
const PAD = 72          // room before the first centre
const LINE = 84         // from the top to the middle of the line
const BEND = 22         // how far the line swings up and down
const HEIGHT = 208
const NEAR = 6          // days around today that arrive one by one; the rest are off screen
const ORB = 30          // Saarthi, on top of the ring
const BEAT = 0.13       // seconds the line takes from one day to the next
const centreOf = (i: number) => PAD + i * PITCH
const high = (i: number) => LINE + (i % 2 ? BEND : -BEND)

/** The height of the line at any point between two days: the same curve `road` draws. */
function heightAt(at: number) {
  const i = Math.floor(at)
  const t = at - i
  return high(i) + (high(i + 1) - high(i)) * t * t * (3 - 2 * t)
}

/** The line from one day's centre to another's. */
function road(from: number, to: number) {
  let d = `M ${centreOf(from)} ${high(from)}`
  for (let i = from; i < to; i++) {
    d += ` C ${centreOf(i) + PITCH / 3} ${high(i)}, ${centreOf(i) + (2 * PITCH) / 3} ${high(i + 1)}, ${centreOf(i + 1)} ${high(i + 1)}`
  }
  return d
}

export function shortDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })
}

const subject = (d: PathDayShort) => d.area.split(", ")[0]

export function PathRoute({ days, today, open, onOpen, steps }: {
  days: PathDayShort[]
  today: number
  open: number
  onOpen: (n: number) => void
  /** The open day's steps, once known: its progress. */
  steps?: PathStep[]
}) {
  const reduced = !!useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const onScreen = useInView(box, { amount: 0.3 })
  const seen = useInView(box, { amount: 0.3, once: true }) || reduced
  const [lit, setLit] = useState<string | null>(null)

  const subjects = useMemo(() => {
    const out = new Map<string, { colour: string; count: number }>()
    for (const d of days) {
      const s = out.get(subject(d))
      if (s) s.count++
      else out.set(subject(d), { colour: PALETTE[out.size % PALETTE.length], count: 1 })
    }
    return out
  }, [days])

  const centre = useCallback((n: number, smooth: boolean) => {
    const el = box.current
    if (el) el.scrollTo({ left: centreOf(n - 1) - el.clientWidth / 2, behavior: smooth ? "smooth" : "auto" })
  }, [])
  /** The day the tour is at; null = no tour. */
  const [tour, setTour] = useState<number | null>(null)
  const touring = tour != null
  const [hover, setHover] = useState<number | null>(null)
  const glide = useRef<{ stop: () => void } | null>(null)       // the line rolling on after a drag

  function page(dir: 1 | -1) {
    setTour(null)
    box.current?.scrollBy({ left: dir * box.current.clientWidth * 0.7, behavior: reduced ? "auto" : "smooth" })
  }

  // Stable, so a tour or a hover only redraws the days it touches
  const report = useRef(onOpen)
  report.current = onOpen
  const pick = useCallback((n: number) => {
    glide.current?.stop()
    setTour(null)
    report.current(n)
    centre(n, !reduced)
  }, [centre, reduced])

  function onKey(e: React.KeyboardEvent) {
    const n = open + (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0)
    if (n === open || n < 1 || n > days.length) return
    e.preventDefault()
    pick(n)
    box.current?.querySelector<HTMLElement>(`[data-day="${n}"]`)?.focus({ preventScroll: true })
  }

  useEffect(() => { centre(today, false) }, [today, centre])

  // Drag with the mouse; touch scrolls by itself. A drag is not a tap
  const dragged = useRef(false)
  function grab(e: React.PointerEvent) {
    dragged.current = false
    glide.current?.stop()
    if (touring) setTour(null)
    const el = box.current
    if (e.pointerType !== "mouse" || e.button || !el) return
    const from = e.clientX
    const left = el.scrollLeft
    let last = { x: from, t: e.timeStamp }
    let speed = 0
    const move = (m: PointerEvent) => {
      if (m.timeStamp > last.t) speed = (speed + ((last.x - m.clientX) / (m.timeStamp - last.t)) * 1000) / 2
      last = { x: m.clientX, t: m.timeStamp }
      if (Math.abs(m.clientX - from) > 6) dragged.current = true
      if (dragged.current) el.scrollLeft = left - (m.clientX - from)
    }
    const stop = (m: PointerEvent) => {
      if (dragged.current && !reduced && m.timeStamp - last.t < 60) {
        glide.current = animate(el.scrollLeft, el.scrollLeft, {
          type: "inertia", velocity: speed, power: 0.35, timeConstant: 220, onUpdate: (x) => { el.scrollLeft = x },
        })
      }
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", stop)
      window.removeEventListener("pointercancel", stop)
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", stop)
    window.addEventListener("pointercancel", stop)
  }

  function light(name: string) {
    const next = lit === name ? null : name
    setLit(next)
    const at = next && (days.find((d) => d.n >= today && subject(d) === next) ?? days.find((d) => subject(d) === next))
    if (at) centre(at.n, !reduced)
  }

  const first = Math.max(0, today - 1 - NEAR)           // where the line starts to fill
  const fill = (today - 1 - first) * BEAT
  const width = PAD * 2 + (days.length - 1) * PITCH
  const lines = useMemo(() => ({
    all: road(0, days.length - 1), before: road(0, first), filling: road(first, today - 1), ahead: road(today - 1, days.length - 1),
  }), [days.length, first, today])

  // The ring, as a place on the line, so it takes the curves instead of cutting across
  const ring = useMotionValue(open - 1)
  const ringX = useTransform(ring, (at) => centreOf(at) - RING / 2)
  const ringY = useTransform(ring, (at) => heightAt(at) - RING / 2)
  useEffect(() => {
    if (touring) return
    const move = animate(ring, open - 1, { duration: reduced ? 0 : 0.7, ease: EASE })
    return () => move.stop()
  }, [ring, open, reduced, touring])

  // The tour: back to the first day, then along the whole line, and home to the open day
  const end = days.length - 1
  const toured = useTransform(ring, centreOf)
  const homeward = useRef(false)
  const goHome = useCallback(() => { homeward.current = true; setTour(null) }, [])
  useEffect(() => {
    if (!touring) return
    const el = box.current!
    let home: ReturnType<typeof setTimeout>
    const follow = (at: number) => {
      ring.set(at)
      el.scrollLeft = centreOf(at) - el.clientWidth / 2
      setTour((t) => (t == null ? t : Math.round(at) + 1))
    }
    let run = animate(ring.get(), 0, {
      duration: 0.9, ease: "easeInOut", onUpdate: follow,
      onComplete: () => {
        run = animate(0, end, {
          duration: Math.min(14, Math.max(4, end * 0.28)), ease: "linear", delay: 0.3, onUpdate: follow,
          onComplete: () => { home = setTimeout(goHome, 1200) },
        })
      },
    })
    return () => {
      run.stop()
      clearTimeout(home)
      // Only now: a last step of the tour would cut the smooth scroll off
      if (homeward.current) { homeward.current = false; centre(open, true) }
    }
  }, [touring, end, ring, centre, open, goHome])

  // The bar: shows which part is on screen, and moves it. Set directly, so scrolling draws nothing else
  const bar = useRef<HTMLInputElement>(null)
  const frame = useRef<HTMLSpanElement>(null)
  const showPlace = useCallback(() => {
    const el = box.current
    if (!el || !bar.current || !frame.current) return
    const part = Math.min(1, el.clientWidth / el.scrollWidth)
    const at = el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth)
    frame.current.style.width = `${part * 100}%`
    frame.current.style.left = `${at * (1 - part) * 100}%`
    bar.current.value = String(at * 1000)
    const mid = Math.round((el.scrollLeft + el.clientWidth / 2 - PAD) / PITCH) + 1
    bar.current.setAttribute("aria-valuetext", `Around day ${Math.min(days.length, Math.max(1, mid))} of ${days.length}`)
  }, [days.length])
  useEffect(() => {
    showPlace()
    window.addEventListener("resize", showPlace)
    return () => window.removeEventListener("resize", showPlace)
  }, [showPlace])
  function slide(value: string) {
    const el = box.current!
    glide.current?.stop()
    setTour(null)
    el.scrollLeft = (Number(value) / 1000) * (el.scrollWidth - el.clientWidth)
  }
  const overview = useMemo(() => {
    const stops = days.map((d, i) => {
      const colour = d.status === "done" ? "var(--success)" : d.n === today ? "var(--primary)"
        : d.n < today ? "var(--border)" : tint(subjects.get(subject(d))!.colour, 45)
      return `${colour} ${(i / days.length) * 100}% ${((i + 1) / days.length) * 100}%`
    })
    return `linear-gradient(90deg, ${stops.join(", ")})`
  }, [days, today, subjects])


  const openDay = days[open - 1]
  const progress = openDay.status === "done" ? 1 : steps?.length ? steps.filter((s) => s.done).length / steps.length : 0

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 sm:flex-nowrap">
        <div className="-ml-2 flex min-w-0 flex-wrap gap-x-1 gap-y-0.5" role="group" aria-label="Light up the days of a subject">
          {[...subjects].map(([name, { colour, count }]) => (
            <button
              key={name} type="button" aria-pressed={lit === name} onClick={() => light(name)}
              className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-xs text-soft-foreground transition-colors hover:text-foreground",
                lit === name && "bg-secondary font-medium text-foreground")}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: colour }} />
              {name}
              <span className="tabular-nums text-muted-foreground">{count}</span>
            </button>
          ))}
        </div>
        <div className="ml-auto flex shrink-0 items-center">
          {!reduced && end > 0 && (
            <Button type="button" variant="ghost" size="sm" className="h-8 rounded-full px-3 text-xs tabular-nums"
                    onClick={() => { if (touring) goHome(); else { glide.current?.stop(); setLit(null); setTour(open) } }}>
              {touring ? <><Square className="mr-1.5 h-3 w-3 fill-current" />Stop, day {tour}</> : <><Play className="mr-1.5 h-3 w-3 fill-current" />Play my path</>}
            </Button>
          )}
          <Button type="button" variant="ghost" size="icon" className="h-8 w-8 rounded-full" aria-label="Earlier days" onClick={() => page(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button type="button" variant="ghost" size="sm" className="h-8 rounded-full px-3 text-xs" onClick={() => { setLit(null); pick(today) }}>
            Today
          </Button>
          <Button type="button" variant="ghost" size="icon" className="h-8 w-8 rounded-full" aria-label="Later days" onClick={() => page(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div
        ref={box} onPointerDown={grab} onKeyDown={onKey} onScroll={showPlace}
        onWheel={() => { glide.current?.stop(); if (touring) setTour(null) }} onTouchStart={() => { if (touring) setTour(null) }}
        onClickCapture={(e) => { if (dragged.current) { e.preventDefault(); e.stopPropagation(); dragged.current = false } }}
        className="mt-2 cursor-grab select-none overflow-x-auto overscroll-x-contain active:cursor-grabbing [mask-image:linear-gradient(to_right,transparent,black_36px,black_calc(100%-36px),transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="relative" style={{ width, height: HEIGHT }}>
          <svg aria-hidden width={width} height={HEIGHT} fill="none" strokeWidth={4} strokeLinecap="round" className="pointer-events-none absolute inset-0">
            <path d={lines.all} className="stroke-border" />
            {first > 0 && <path d={lines.before} className="stroke-primary" />}
            {today - 1 > first && (
              <>
                <motion.path d={lines.filling} className="stroke-primary" initial={reduced ? false : { pathLength: 0, opacity: 0 }}
                             animate={seen ? { pathLength: 1, opacity: 1 } : undefined}
                             transition={{ pathLength: { duration: fill, ease: "linear" }, opacity: { duration: 0.01 } }} />
                {/* A light that runs to today now and then */}
                {!reduced && (
                  <path d={lines.filling} pathLength={100} strokeDasharray="7 200" strokeWidth={2}
                        className="stroke-primary-foreground [stroke-dashoffset:8] animate-[path-light_5s_ease-in-out_infinite]"
                        style={{ animationDelay: "1.5s", animationPlayState: onScreen ? "running" : "paused" }} />
                )}
              </>
            )}
            {/* The way to the day under the cursor */}
            {today - 1 < end && !touring && (
              <motion.path d={lines.ahead} strokeOpacity={0.55} initial={false}
                           style={{ stroke: hover ? subjects.get(subject(days[hover - 1]))!.colour : "var(--primary)", transition: "stroke 0.3s" }}
                           animate={{ pathLength: hover && hover > today ? (hover - today) / (end + 1 - today) : 0, opacity: hover && hover > today ? 1 : 0 }}
                           transition={{ duration: reduced ? 0 : 0.5, ease: EASE }} />
            )}
          </svg>
          {/* Where the tour has been: a finished line behind a window that opens, lighter than redrawing it */}
          {touring && (
            <motion.div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 overflow-hidden" style={{ width: toured }}>
              <svg width={width} height={HEIGHT} fill="none" strokeWidth={4} className="max-w-none"><path d={lines.all} className="stroke-primary" strokeOpacity={0.5} /></svg>
            </motion.div>
          )}

          <ol>
            {days.map((d, i) => (
              <Day key={d.n} day={d} i={i} colour={subjects.get(subject(d))!.colour} isToday={d.n === today} isOpen={d.n === open}
                   dim={!!lit && subject(d) !== lit && d.n !== open} seen={seen}
                   delay={reduced || Math.abs(d.n - today) > NEAR ? null : (i - first) * BEAT}
                   near={tour === d.n} onOpen={pick} onHover={setHover} />
            ))}
          </ol>

          <motion.span
            aria-hidden className="pointer-events-none absolute left-0 top-0" style={{ x: ringX, y: ringY, width: RING, height: RING }}
            initial={false} animate={{ opacity: seen ? 1 : 0 }}
            transition={{ duration: reduced ? 0 : 0.4, delay: reduced ? 0 : fill }}
          >
            <span className="absolute left-1/2 -translate-x-1/2" style={{ top: -ORB + 6 }}><SaarthiOrb size={ORB} mood={touring ? "speaking" : "idle"} gaze={false} /></span>
            {seen && <Arc key={open} size={RING} progress={touring ? 0 : progress} colour={!touring && progress === 1 ? "var(--success)" : "var(--primary)"} />}
          </motion.span>
        </div>
      </div>

      {/* The whole path at a glance; the frame is the part on screen */}
      {end > 2 && (
        <div className="group/bar relative mt-1 h-6 rounded-full has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
          <span aria-hidden className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full" style={{ background: overview }} />
          <span ref={frame} aria-hidden className="absolute top-1/2 h-4 min-w-4 -translate-y-1/2 rounded-full border-2 border-foreground/35 transition-colors group-hover/bar:border-foreground/70" />
          <input ref={bar} type="range" min={0} max={1000} step={1} defaultValue={0} aria-label="Slide through the path"
                 onChange={(e) => slide(e.target.value)} className="absolute inset-0 h-full w-full cursor-grab opacity-0 active:cursor-grabbing" />
        </div>
      )}
    </div>
  )
}

const STATUS_TEXT: Record<PathDayShort["status"], string> = {
  done: "done", today: "today", upcoming: "planned", open: "to catch up",
  moved: "moved to a later day", skipped: "skipped", partly: "partly done",
}

const Day = memo(function Day({ day, i, colour, isToday, isOpen, dim, near, seen, delay, onOpen, onHover }: {
  day: PathDayShort; i: number; colour: string; isToday: boolean; isOpen: boolean; dim: boolean
  /** The tour is passing by. */
  near: boolean; seen: boolean; delay: number | null; onOpen: (n: number) => void; onHover: (n: number | null) => void
}) {
  const done = day.status === "done"
  const faded = day.status === "moved" || day.status === "skipped"
  const Icon = done ? Check : day.status === "moved" ? CornerDownRight : day.type === "test" || day.type === "goal" ? Flag
    : day.type === "mock" ? Mic : day.type === "review" ? Brain : day.again ? RotateCcw : BookOpen

  return (
    <motion.li
      className="absolute" style={{ left: centreOf(i) - PITCH / 2, top: high(i) - DOT / 2, width: PITCH }}
      initial={delay == null ? false : { opacity: 0, y: 10 }} animate={seen ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.45, ease: EASE, delay: delay ?? 0 }}
    >
      {/* Keeps the line from showing through a dimmed circle */}
      <span aria-hidden className="absolute rounded-full bg-card" style={{ left: (PITCH - DOT) / 2, top: 0, width: DOT, height: DOT }} />
      <button
        type="button" data-day={day.n} onClick={() => onOpen(day.n)} draggable={false}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") onHover(day.n) }} onPointerLeave={() => onHover(null)} aria-current={isOpen ? "true" : undefined}
        aria-label={`Day ${day.n}, ${day.title}, ${STATUS_TEXT[day.status]}`}
        className={cn("group relative flex w-full flex-col items-center outline-none transition-opacity duration-300", dim && "opacity-25")}
      >
        <span
          className={cn("grid place-items-center rounded-full border-[1.5px] ring-ring ring-offset-2 ring-offset-card transition-transform duration-300 ease-out group-focus-visible:ring-2 motion-safe:group-hover:scale-110 motion-safe:group-active:scale-95", near && "scale-110", faded && "border-dashed")}
          style={{
            width: DOT, height: DOT,
            ...(isToday && !done ? { background: "var(--primary)", borderColor: "var(--primary)", color: "var(--primary-foreground)" }
              : done ? { background: tint("var(--success)", 14), borderColor: "var(--success)", color: "var(--success)" }
              : faded ? { background: "var(--card)", borderColor: "var(--border)", color: "var(--muted-foreground)" }
              : { background: tint(colour, 10), borderColor: tint(colour, 45), color: colour }),
          }}
        >
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <span className={cn("mt-3.5 text-[11px] tabular-nums", isToday ? "font-semibold text-primary" : "text-muted-foreground")}>
          {/* Hovering swaps the number for the date */}
          <span className="hidden group-hover:inline">{shortDate(day.date)}</span>
          <span className="group-hover:hidden">{isToday ? "Today" : `Day ${day.n}`}</span>{day.score != null ? `, ${day.score}%` : day.status === "partly" && ", part done"}
        </span>
        <span className={cn("mt-0.5 line-clamp-2 px-2 text-center text-xs leading-snug transition-colors",
          isOpen ? "font-semibold text-foreground" : faded ? "text-muted-foreground" : "text-soft-foreground group-hover:text-foreground")}>
          {day.title}
        </span>
      </button>
    </motion.li>
  )
})
