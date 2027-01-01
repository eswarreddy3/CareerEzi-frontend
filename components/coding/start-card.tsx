"use client"

/** One click to go on: the next problem, or a random one at the student's level. */

import { useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowRight, Shuffle } from "lucide-react"

import { GlassCard } from "@/components/glass-card"
import { EASE } from "@/components/saarthi/agents"
import { Button } from "@/components/ui/button"
import { DIFFICULTY_TEXT, pickOne, type CodingProblem, type CodingTopic } from "@/lib/coding-topics"
import { cn } from "@/lib/utils"

export function StartCard({ topics, next }: { topics: CodingTopic[]; next: { topic: CodingTopic; problem: CodingProblem } }) {
  const reduced = useReducedMotion()
  const [picked, setPicked] = useState<typeof next | null>(null)
  const { topic, problem } = picked ?? next
  const label = picked ? "Picked for you" : problem.state === "tried" ? "Try again" : topics.some((t) => t.last_submitted_at) ? "Continue" : "Start with"

  return (
    <GlassCard className="flex flex-wrap items-center gap-x-6 gap-y-4 p-5">
      <div className="min-w-0 flex-1 basis-64" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={problem.id} initial={{ opacity: 0, y: reduced ? 0 : 10 }} animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: reduced ? 0 : -10, transition: { duration: 0.12 } }} transition={{ duration: 0.3, ease: EASE }}>
            <p className="text-xs text-soft-foreground">{label}</p>
            <h2 className="mt-0.5 font-serif text-xl font-bold leading-tight">{problem.title}</h2>
            <p className="mt-1 text-xs text-soft-foreground">
              {topic.name}, <span className={cn("font-medium", DIFFICULTY_TEXT[problem.difficulty])}>{problem.difficulty}</span>, {problem.points} points
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {picked && <Button variant="ghost" onClick={() => setPicked(null)}>Back</Button>}
        <Button variant="outline" className="group" onClick={() => setPicked(pickOne(topics, next.topic, problem.id) ?? next)}>
          <Shuffle className="mr-2 h-4 w-4 transition-transform duration-300 motion-safe:group-active:rotate-180" />{picked ? "Another one" : "Pick one for me"}
        </Button>
        <Button asChild className="group">
          <Link href={`/coding/${topic.slug}/${problem.slug}`}>
            {picked ? "Solve it" : label === "Start with" ? "Start" : label}<ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </Button>
      </div>
    </GlassCard>
  )
}
