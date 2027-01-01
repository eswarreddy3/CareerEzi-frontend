"use client"

/** One coding topic: its drawing, how far the student is, and its next problem. */

import { useState } from "react"
import Link from "next/link"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowRight, CheckCircle2 } from "lucide-react"

import { TopicArt } from "@/components/coding/topic-art"
import { EASE, tint } from "@/components/saarthi/agents"
import { DIFFICULTIES, topicColour, upcoming, type CodingTopic } from "@/lib/coding-topics"
import { cn } from "@/lib/utils"

export function TopicCard({ topic, i, current }: { topic: CodingTopic; i: number; current: boolean }) {
  const reduced = useReducedMotion()
  const [on, setOn] = useState(false)
  const part = topic.total_problems ? topic.solved_count / topic.total_problems : 0
  const done = part === 1
  const [next] = upcoming(topic, 1)
  const levels = DIFFICULTIES.map((d) => [topic.problems.filter((p) => p.difficulty === d).length, d.toLowerCase()] as const).filter(([n]) => n)
  const colour = topicColour(topic.slug)
  const delay = Math.min(i, 11) * 0.04

  return (
    <motion.li initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE, delay }}>
      <motion.article
        initial="off" animate={on && !reduced ? "on" : "off"}
        onPointerEnter={() => setOn(true)} onPointerLeave={() => setOn(false)} onFocus={() => setOn(true)} onBlur={() => setOn(false)}
        className={cn("group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-[border-color,box-shadow,translate] duration-300 hover:border-(--edge) hover:shadow-lg motion-safe:hover:-translate-y-1 has-[.topic-link:focus-visible]:ring-2 has-[.topic-link:focus-visible]:ring-ring",
          current ? "border-(--edge)" : "border-border")}
        style={{ "--edge": tint(colour, 60) } as React.CSSProperties}
      >
        <div className="h-28 px-4 py-3" style={{ color: colour, background: `linear-gradient(135deg, ${tint(colour, 20)}, ${tint(colour, 9)})` }}>
          <TopicArt slug={topic.slug} />
        </div>
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-semibold leading-snug">
              {/* Covers the card; the next problem below lies above it */}
              <Link href={`/coding/${topic.slug}`} className="topic-link outline-none after:absolute after:inset-0">{topic.name}</Link>
            </h2>
            {done ? <CheckCircle2 role="img" aria-label="All solved" className="h-5 w-5 shrink-0 text-success" />
              : current && <span className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ background: tint(colour, 14), color: colour }}>Current</span>}
          </div>
          {levels.length > 0 && <p className="mt-0.5 text-xs tabular-nums text-soft-foreground">{levels.map(([n, d]) => `${n} ${d}`).join(", ")}</p>}

          <div className="mt-4 flex items-center gap-3">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
              <motion.span className="block h-full origin-left rounded-full" style={{ background: colour }}
                           initial={reduced ? false : { scaleX: 0 }} animate={{ scaleX: part }} transition={{ duration: 0.8, ease: EASE, delay: delay + 0.2 }} />
            </span>
            <span className="text-xs tabular-nums text-soft-foreground">{topic.solved_count}/{topic.total_problems}</span>
          </div>

          <div className="mt-auto pt-3">
            {next ? (
              <Link href={`/coding/${topic.slug}/${next.slug}`}
                    className="group/next relative z-10 -mx-2 flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-secondary">
                <span className="text-xs text-muted-foreground">{next.state === "tried" ? "Try again" : "Next"}</span>
                <span className="min-w-0 flex-1 truncate">{next.title}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-[transform,color] duration-200 group-hover/next:translate-x-0.5 group-hover/next:text-foreground" />
              </Link>
            ) : <p className="py-1.5 text-sm text-soft-foreground">{done ? "All solved. Well done." : "Open the topic"}</p>}
          </div>
        </div>
      </motion.article>
    </motion.li>
  )
}
