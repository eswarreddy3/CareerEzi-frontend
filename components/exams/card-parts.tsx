"use client"

import { useEffect, useState, type ReactNode } from "react"
import { animate, motion, useReducedMotion } from "framer-motion"
import { SearchX } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PHASE_CHIP, type ExamPhase } from "@/lib/exams"
import { cn } from "@/lib/utils"

/** What the lists of exams and papers share: the cards, the status buttons and the bars. */

const REFRESH_MS = 30_000
export const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`

/** Counts up to the value; stands still for people who asked for less motion. */
export function Num({ value, suffix = "" }: { value: number; suffix?: string }) {
  const still = useReducedMotion()
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (still) { setShown(value); return }
    const run = animate(0, value, { duration: 0.9, ease: "easeOut", onUpdate: setShown })
    return () => run.stop()
  }, [value, still])
  return <>{Number.isInteger(value) ? Math.round(shown).toLocaleString() : shown.toFixed(1)}{suffix}</>
}

/** While an exam is open its card keeps itself up to date. */
export function useLiveRefresh(live: boolean, refresh: () => void) {
  useEffect(() => {
    if (!live) return
    const timer = setInterval(() => { if (!document.hidden) refresh() }, REFRESH_MS)
    return () => clearInterval(timer)
  }, [live, refresh])
}

/** "in 2 days", "in 3 hours", "in 12 minutes" */
export function inWords(iso: string) {
  const minutes = Math.max(1, Math.round((new Date(iso).getTime() - Date.now()) / 60_000))
  const [n, unit] = minutes < 90 ? [minutes, "minute"] : minutes < 36 * 60 ? [Math.round(minutes / 60), "hour"] : [Math.round(minutes / 1440), "day"]
  return `in ${plural(n as number, unit as string)}`
}

const Dot = ({ className }: { className?: string }) => <span className={cn("animate-pulse rounded-full bg-success motion-reduce:animate-none", className)} aria-hidden />

export function PhaseBadge({ phase }: { phase: ExamPhase }) {
  return <Badge variant="outline" className={cn(PHASE_CHIP[phase].className, "gap-1.5")}>{phase === "live" && <Dot className="h-1.5 w-1.5" />}{PHASE_CHIP[phase].label}</Badge>
}

/** Filter buttons with how many there are of each. */
export function StatusPills({ label = "Status", options, value, onChange }: {
  label?: string; options: { value: string; label: string; count?: number; live?: boolean }[]; value: string; onChange: (v: string) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cn("flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors", value === o.value ? "border-primary bg-primary/10 font-medium text-primary" : "border-border text-soft-foreground hover:border-primary/40 hover:text-foreground")}>
          {o.live && !!o.count && <Dot className="h-2 w-2" />}{o.label}
          {o.count !== undefined && <span className="rounded-full bg-secondary px-1.5 text-xs tabular-nums text-foreground">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

/** Finished, and still writing, of everyone invited. */
export function TurnoutBar({ invited = 0, started, finished, right }: { invited?: number; started: number; finished: number; right?: ReactNode }) {
  const whole = Math.max(invited, started), writing = Math.max(0, started - finished)
  const share = (n: number) => (whole ? `${(100 * n) / whole}%` : "0%")
  return (
    <div className="space-y-2">
      <div className="flex h-2 overflow-hidden rounded-full bg-secondary" aria-hidden>
        <motion.span className="h-full bg-primary" initial={{ width: 0 }} animate={{ width: share(finished) }} transition={{ duration: 0.8, ease: "easeOut" }} />
        {writing > 0 && <span className="h-full bg-warning" style={{ width: share(writing) }} />}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-soft-foreground">
        <span><span className="font-semibold tabular-nums text-foreground">{finished}</span> of {whole} finished{writing > 0 && <span className="text-warning"> · {writing} writing</span>}</span>
        {right}
      </div>
    </div>
  )
}

/** One card of a grid: slides in, with a coloured edge. A link inside with `CARD_LINK` covers the whole
 *  card; other buttons need `relative z-10`. */
export const CARD_LINK = "after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-primary"
export function EdgeCard({ index, edge = "bg-border", className, children }: { index: number; edge?: string; className?: string; children: ReactNode }) {
  return (
    <motion.li initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 8) * 0.04, duration: 0.35 }}>
      <GlassCard className={cn("card-hover group relative flex h-full flex-col gap-4 overflow-hidden p-5", className)}>
        <span className={cn("absolute inset-y-0 left-0 w-1", edge)} aria-hidden />
        {children}
      </GlassCard>
    </motion.li>
  )
}
export const PHASE_EDGE: Record<ExamPhase, string> = { draft: "bg-warning", upcoming: "bg-primary", live: "bg-success", ended: "bg-border", cancelled: "bg-danger" }

/** A grid of cards, or what is shown instead of it. */
export function CardGrid({ loading, failed, empty, noun, chosen, onRetry, onClear, children }: {
  loading: boolean; failed: boolean; empty: boolean; noun: string; chosen: boolean; onRetry: () => void; onClear: () => void; children: ReactNode
}) {
  if (loading && empty) {
    return <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" aria-label="Loading">{[0, 1, 2, 3].map((i) => <div key={i} className="shimmer h-44 rounded-xl" style={{ animationDelay: `${i * 80}ms` }} />)}</div>
  }
  if (failed) return <GlassCard className="py-12 text-center text-sm text-muted-foreground">Could not load the {noun}s. <Button variant="link" className="px-1" onClick={onRetry}>Try again</Button></GlassCard>
  if (empty) {
    return (
      <GlassCard className="py-12 text-center">
        <SearchX className="mx-auto h-8 w-8 text-muted-foreground/60" aria-hidden />
        <p className="mt-3 text-sm text-foreground">{chosen ? `No ${noun} matches your choice` : `No ${noun}s yet`}</p>
        {chosen && <Button variant="link" size="sm" onClick={onClear}>Show all {noun}s</Button>}
      </GlassCard>
    )
  }
  return <ul className={cn("grid grid-cols-1 gap-4 transition-opacity lg:grid-cols-2", loading && "opacity-60")} aria-busy={loading}>{children}</ul>
}
