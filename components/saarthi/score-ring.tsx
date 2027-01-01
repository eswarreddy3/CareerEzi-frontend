"use client"

import { motion, useReducedMotion } from "framer-motion"

import { cn } from "@/lib/utils"

/** A percentage, drawn as it arrives. `label` says what of. */
export function ScoreRing({ score, label }: { score: number; label: string }) {
  const reduced = useReducedMotion()
  const tone = score >= 80 ? "text-success" : score >= 60 ? "text-primary" : "text-warning"
  return (
    <span className={cn("relative grid h-14 w-14 shrink-0 place-items-center", tone)} title={label}>
      <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90" fill="none" aria-hidden>
        <circle cx="28" cy="28" r="24" stroke="var(--border)" strokeWidth="5" />
        <motion.circle
          cx="28" cy="28" r="24" stroke="currentColor" strokeWidth="5" strokeLinecap="round"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: score / 100 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
      </svg>
      <span className="font-mono text-sm font-bold tabular-nums">{score}%</span>
      <span className="sr-only"> {label}</span>
    </span>
  )
}
