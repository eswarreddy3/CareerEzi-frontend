"use client"

/**
 * What Saarthi has to say about the day, one thing at a time, and below it what she looked at.
 *
 * Log and lines come from the caller, made from the student's own results; nothing is generated here.
 */

import { useEffect, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { Check, ChevronRight } from "lucide-react"

import { EASE } from "@/components/saarthi/agents"
import { SaarthiOrb, type SaarthiMood } from "@/components/saarthi/orb"
import { Button } from "@/components/ui/button"

export interface LogRow { label: string; value: string }

export function CoachSays({ log, lines, mood }: { log: LogRow[]; lines: string[]; mood: SaarthiMood }) {
  const reduced = useReducedMotion()
  const [at, setAt] = useState(0)
  const all = lines.join("\n")
  useEffect(() => { setAt(0) }, [all])
  const now = at % Math.max(1, lines.length)

  return (
    <div>
      <div className="flex items-center gap-3 sm:gap-4">
        <button type="button" disabled={lines.length < 2} onClick={() => setAt(now + 1)} aria-label="Saarthi: say the next thing"
                className="shrink-0 rounded-full transition-transform duration-300 ease-out enabled:motion-safe:hover:scale-105 enabled:motion-safe:active:scale-95">
          <SaarthiOrb mood={mood} size={56} />
        </button>
        {/* All lines share one cell, so the tallest holds the height and nothing jumps */}
        <div className="grid min-w-0 flex-1 items-center" aria-live="polite">
          {lines.map((line) => (
            <span key={line} aria-hidden className="invisible col-start-1 row-start-1 text-sm leading-relaxed sm:text-[15px]">{line}</span>
          ))}
          <AnimatePresence mode="wait" initial={!reduced}>
            <motion.p
              key={lines[now]} className="col-start-1 row-start-1 text-sm leading-relaxed sm:text-[15px]"
              initial={{ opacity: 0, y: reduced ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -8 }}
              transition={{ duration: 0.25, ease: EASE }}
            >
              {lines[now]}
            </motion.p>
          </AnimatePresence>
        </div>
        {lines.length > 1 && (
          <Button type="button" variant="ghost" size="sm" className="shrink-0 rounded-full px-2.5 text-xs text-soft-foreground"
                  aria-label={`Next message, ${now + 1} of ${lines.length}`} onClick={() => setAt(now + 1)}>
            <span className="tabular-nums">{now + 1}/{lines.length}</span><ChevronRight className="ml-0.5 h-4 w-4" />
          </Button>
        )}
      </div>

      {log.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
          {log.map((row, i) => (
            <motion.li
              key={row.label} className="flex min-w-0 items-start gap-1.5"
              initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE, delay: 0.15 + i * 0.09 }}
            >
              <Check aria-hidden className="mt-px h-3.5 w-3.5 shrink-0 text-success" strokeWidth={2.5} />
              <span className="min-w-0"><span className="text-soft-foreground">{row.label}:</span> <span className="font-medium">{row.value}</span></span>
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  )
}
