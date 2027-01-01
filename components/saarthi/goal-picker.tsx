"use client"

/**
 * Choosing a job role or a skill to learn, and how long to take for it.
 * What is offered, and how many days each needs, comes from the backend (coach/goals.py).
 */

import { useMemo, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { Check, Loader2, Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { GoalOption, TargetChoice } from "@/lib/ai"
import { cn } from "@/lib/utils"

const LENGTHS = [7, 14, 28, 56, 84, 120]

const lengthLabel = (days: number) =>
  days % 7 === 0 && days < 120 ? `${days / 7} week${days === 7 ? "" : "s"}` : `${days} days`

/** Three shorter lengths at most, then the one that covers everything. */
function lengthsFor(needed: number) {
  return [...LENGTHS.filter((d) => d < needed).slice(-3), needed]
}

export function GoalPicker({ kind, goals, minutes, saving, onChoose }: {
  kind: "role" | "skill"
  goals: GoalOption[]
  minutes: number
  saving: boolean
  onChoose: (choice: TargetChoice) => void
}) {
  const reduced = useReducedMotion()
  const [picked, setPicked] = useState<string | null>(null)
  const [length, setLength] = useState<number | null>(null)
  const [search, setSearch] = useState("")

  const shown = useMemo(() => {
    const words = search.toLowerCase().trim()
    return goals.filter((g) => g.name.toLowerCase().includes(words))
  }, [goals, search])

  const goal = goals.find((g) => g.id === picked)
  const needed = goal?.days[String(minutes)] ?? 0
  const lengths = lengthsFor(needed)
  // Changing the minutes changes the lengths: fall back to a sensible one
  const days = length && lengths.includes(length) ? length
    : needed <= 60 ? needed : lengths.find((d) => d >= 56) ?? needed

  if (!goals.length) {
    return (
      <p className="rounded-lg border border-border bg-card/60 p-4 text-sm text-soft-foreground">
        Your college plan has no courses for this yet. Pick a drive or a company instead.
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {kind === "skill" && goals.length > 8 && (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9"
                 placeholder="Search skills" aria-label="Search skills" />
        </div>
      )}
      <div
        role="group" aria-label={kind === "role" ? "Job roles" : "Skills"}
        className={cn("max-h-64 overflow-y-auto p-0.5", kind === "role" ? "grid gap-2 sm:grid-cols-2" : "flex flex-wrap gap-2")}
      >
        {shown.map((g) => {
          const on = g.id === picked
          return (
            <motion.button
              key={g.id} type="button" aria-pressed={on}
              onClick={() => { setPicked(g.id); setLength(null) }}
              whileTap={reduced ? undefined : { scale: 0.97 }}
              className={cn(
                "border text-left transition-colors",
                kind === "role" ? "flex flex-col rounded-xl p-3" : "rounded-full px-3 py-1.5 text-sm",
                on ? "border-primary bg-primary/12" : "border-border bg-card/60 hover:border-primary/40",
              )}
            >
              <span className="flex items-center gap-1.5 font-medium">
                {on && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}{g.name}
              </span>
              {kind === "role" && (
                <span className="mt-1 line-clamp-2 block text-xs text-soft-foreground">{g.covers.join(", ")}</span>
              )}
            </motion.button>
          )
        })}
        {!shown.length && <p className="p-2 text-sm text-soft-foreground">No skill with that name.</p>}
      </div>

      <AnimatePresence initial={false}>
        {goal && (
          <motion.div
            key={goal.id}
            initial={reduced ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="space-y-3 rounded-xl border border-primary/25 bg-primary/8 p-3"
          >
            <div className="space-y-1.5">
              <Label id="goal-length">How long do you want to take for {goal.name}?</Label>
              <div className="flex flex-wrap gap-2" role="group" aria-labelledby="goal-length">
                {lengths.map((d) => (
                  <Button key={d} type="button" size="sm" variant={d === days ? "default" : "outline"}
                          aria-pressed={d === days} onClick={() => setLength(d)}>
                    {lengthLabel(d)}
                  </Button>
                ))}
              </div>
              <p className="text-xs text-soft-foreground">
                {days === needed
                  ? needed >= 180 ? "The longest a goal can be." : "Enough for every topic we have."
                  : `Covers the basics first. Every topic would take ${lengthLabel(needed)}.`}
              </p>
            </div>
            <Button type="button" className="w-full" disabled={saving}
                    onClick={() => onChoose({ kind, id: goal.id, days })}>
              {saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}Start my path
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
