"use client"

/**
 * Saarthi's agents: who does which step of a day, and the circle steps and topics are drawn with.
 * A way to show the plan, nothing more: the steps come from rules (services/ai/coach/path.py),
 * so never claim a model made them.
 */

import { motion, useReducedMotion } from "framer-motion"
import { BookOpen, Brain, Check, Dumbbell, Gauge, Mic, Sun, Wrench } from "lucide-react"

import type { PathStep } from "@/lib/ai"

/** Colours are design tokens. On a filled circle use `--background` for what is inside:
 *  the tokens are dark in the light theme and light in the dark one. */
export const AGENTS: Record<PathStep["kind"], { name: string; icon: typeof BookOpen; colour: string }> = {
  learn:     { name: "Tutor",       icon: BookOpen, colour: "var(--primary)" },
  practise:  { name: "Practice",    icon: Dumbbell, colour: "var(--streak)" },
  fix:       { name: "Mistakes",    icon: Wrench,   colour: "var(--danger)" },
  revise:    { name: "Memory",      icon: Brain,    colour: "var(--topic-pink)" },
  interview: { name: "Interviewer", icon: Mic,      colour: "var(--coding)" },
  warmup:    { name: "Warm-up",     icon: Sun,      colour: "var(--warning)" },
  check:     { name: "Examiner",    icon: Gauge,    colour: "var(--topic-teal)" },
}

/** For subjects and topics, in the order they turn up. */
export const PALETTE = ["--primary", "--streak", "--topic-teal", "--topic-pink", "--topic-blue", "--warning", "--coding", "--topic-green"].map((c) => `var(${c})`)

export const tint = (colour: string, percent: number) => `color-mix(in oklab, ${colour} ${percent}%, var(--card))`

/** The one easing of the daily path: quick start, long soft stop, no bounce. */
export const EASE = [0.22, 1, 0.36, 1] as const

/** A thin arc that sweeps to `progress` (0 to 1), to lay over a circle. */
export function Arc({ colour, progress, width = 2.5, size }: { colour: string; progress: number; width?: number; size: number }) {
  const reduced = useReducedMotion()
  const r = (size - width) / 2
  return (
    <svg aria-hidden width={size} height={size} className="absolute inset-0 -rotate-90" fill="none">
      <circle cx={size / 2} cy={size / 2} r={r} stroke={colour} strokeOpacity={0.22} strokeWidth={width} />
      {progress > 0 && (
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke={colour} strokeWidth={width} strokeLinecap="round"
                       initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: Math.min(1, progress) }}
                       transition={{ duration: reduced ? 0 : 0.8, ease: EASE }} />
      )}
    </svg>
  )
}

/** A step's or topic's circle: soft by default, filled when `strong` (the one to do now), a tick when done. */
export function Dot({ colour, size, progress = 0, done, strong, children }: {
  colour: string
  size: number
  progress?: number
  done: boolean
  strong?: boolean
  children: React.ReactNode
}) {
  const main = done ? "var(--success)" : colour
  return (
    <span className="relative grid shrink-0 place-items-center rounded-full transition-colors duration-300"
          style={{ width: size, height: size, background: strong && !done ? main : tint(main, 13), color: strong && !done ? "var(--background)" : main }}>
      {!done && progress > 0 && <Arc colour={main} progress={progress} size={size} />}
      {/* Fills from the middle when its row or button (a `group`) is hovered */}
      <span aria-hidden className="absolute inset-0 scale-0 rounded-full transition-transform duration-300 ease-out group-hover:scale-100" style={{ background: main }} />
      <span className="relative grid h-full w-full place-items-center transition-colors duration-200 group-hover:text-background">
        {done ? <Check className="h-[42%] w-[42%]" strokeWidth={2.5} /> : children}
      </span>
    </span>
  )
}
