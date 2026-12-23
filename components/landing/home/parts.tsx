"use client"

/** Small shared pieces for the home-page sections. Keep it tiny: each section owns its own motion. */

import { useCallback, useEffect, useRef, useState } from "react"
import { motion, useInView, useReducedMotion } from "framer-motion"

export function Eyebrow({ children, tone = "orange" }: { children: React.ReactNode; tone?: "orange" | "teal" | "gold" | "ink" }) {
  const cls = { orange: "text-brand-orange", teal: "text-brand-teal", gold: "text-brand-gold", ink: "text-background" }[tone]
  return <p className={`mb-4 text-xs font-bold uppercase tracking-[0.2em] ${cls}`}>{children}</p>
}

export function SectionTitle({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`font-serif text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl ${className}`}>{children}</h2>
}

/** Plain rise-in on first view (used sparingly — sections add their own motion). */
export function Rise({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  )
}

// ─── Self-playing demos ──────────────────────────────────────────────────────
/** How long a section waits after the visitor clicks or types before it plays on its own again. */
const IDLE_MS = 8000

/**
 * Lets a section demo itself. `active` is true while the section is on screen,
 * the visitor hasn't clicked or typed in it for IDLE_MS, and the system doesn't
 * ask for reduced motion. Spread `bind` on the section and put `ref` on it.
 */
export function useAutoPlay<T extends HTMLElement = HTMLElement>(amount = 0.3) {
  const ref = useRef<T>(null)
  const inView = useInView(ref, { amount })
  const reduced = useReducedMotion()
  const [held, setHeld] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const touch = useCallback(() => {
    setHeld(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setHeld(false), IDLE_MS)
  }, [])
  useEffect(() => () => clearTimeout(timer.current), [])
  return { ref, active: inView && !reduced && !held, bind: { onPointerDown: touch, onKeyDown: touch } }
}

/** Calls `fn` every `ms` while `active`. */
export function useTick(active: boolean, ms: number, fn: () => void) {
  const f = useRef(fn)
  useEffect(() => { f.current = fn })
  useEffect(() => {
    if (!active) return
    const t = setInterval(() => f.current(), ms)
    return () => clearInterval(t)
  }, [active, ms])
}
