"use client"

/**
 * Saarthi saying one thing at a time, typed out. Tap the orb for the next thing.
 *
 * The lines come from the caller, made from the student's own results; nothing is
 * generated here. With reduced motion the text simply appears.
 */

import { useEffect, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"

import { SaarthiOrb, type SaarthiMood } from "@/components/saarthi/orb"

const MS_PER_LETTER = 16

export function CoachSays({ lines, mood, children }: {
  lines: string[]
  mood: SaarthiMood
  children?: React.ReactNode
}) {
  const reduced = useReducedMotion()
  const [at, setAt] = useState(0)
  const [shown, setShown] = useState(0)
  const line = lines[at % lines.length] ?? ""
  const all = lines.join("\n")

  useEffect(() => { setAt(0) }, [all])

  useEffect(() => {
    if (reduced) { setShown(line.length); return }
    setShown(0)
    const timer = setInterval(() => {
      setShown((n) => {
        if (n >= line.length) { clearInterval(timer); return n }
        return n + 1
      })
    }, MS_PER_LETTER)
    return () => clearInterval(timer)
  }, [line, reduced])

  const typing = shown < line.length

  return (
    <div className="relative overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/12 via-coding/10 to-coral/10 p-4">
      {/* Slow light behind her. Transform only, and still under reduced motion */}
      {!reduced && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute -left-10 -top-16 h-40 w-40 rounded-full bg-primary/25 blur-3xl"
          animate={{ x: [0, 180, 0], y: [0, 24, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <div className="relative flex items-center gap-3 sm:gap-4">
        <motion.button
          type="button"
          onClick={() => (typing ? setShown(line.length) : setAt((n) => (n + 1) % lines.length))}
          whileTap={reduced ? undefined : { scale: 0.9 }}
          whileHover={reduced ? undefined : { scale: 1.06 }}
          aria-label={lines.length > 1 ? "Saarthi: say the next thing" : "Saarthi"}
          className="shrink-0 rounded-full"
        >
          <SaarthiOrb mood={typing && mood === "idle" ? "speaking" : mood} size={64} />
        </motion.button>
        <div className="min-w-0 flex-1">
          {/* The full line holds the height, so nothing jumps while it is typed */}
          <p className="relative text-sm leading-relaxed sm:text-base">
            <span className="sr-only" aria-live="polite">{line}</span>
            <span aria-hidden className="invisible">{line}</span>
            <span aria-hidden className="absolute inset-0">
              {line.slice(0, shown)}
              {typing && <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 bg-primary" />}
            </span>
          </p>
          {lines.length > 1 && (
            <div className="mt-2 flex gap-1" aria-hidden>
              {lines.map((_, i) => (
                <span key={i} className={`h-1 rounded-full transition-all duration-300 ${i === at % lines.length ? "w-5 bg-primary" : "w-1.5 bg-primary/30"}`} />
              ))}
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  )
}
