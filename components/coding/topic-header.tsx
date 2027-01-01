"use client"

/** The slim bar on top of a topic's page: its drawing, the progress, and one click to go on. */

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowLeft, ArrowRight, Shuffle } from "lucide-react"

import { TopicArt } from "@/components/coding/topic-art"
import { EASE, tint } from "@/components/saarthi/agents"
import { Button } from "@/components/ui/button"
import { pickOne, topicColour, type CodingProblem, type CodingTopic } from "@/lib/coding-topics"

export function TopicHeader({ topic, next }: { topic: CodingTopic; next?: CodingProblem }) {
  const reduced = useReducedMotion()
  const router = useRouter()
  const [on, setOn] = useState(false)
  const colour = topicColour(topic.slug)

  function random() {
    const pick = pickOne([topic], topic, next?.id)?.problem ?? next
    if (pick) router.push(`/coding/${topic.slug}/${pick.slug}`)
  }

  return (
    <motion.header
      initial="off" animate={on && !reduced ? "on" : "off"} onPointerEnter={() => setOn(true)} onPointerLeave={() => setOn(false)}
      className="flex flex-wrap items-center gap-x-4 gap-y-2.5 rounded-xl border px-3 py-2.5"
      style={{ borderColor: tint(colour, 30), background: `linear-gradient(100deg, ${tint(colour, 16)}, ${tint(colour, 6)})` }}
    >
      <Button asChild variant="ghost" size="icon" className="h-8 w-8 shrink-0"><Link href="/coding" aria-label="All topics"><ArrowLeft className="h-4 w-4" /></Link></Button>
      <div className="-mx-2 hidden h-11 w-28 shrink-0 sm:block" style={{ color: colour }}><TopicArt slug={topic.slug} /></div>
      <div className="min-w-0 flex-1 basis-48">
        <h1 className="truncate font-serif text-lg font-bold leading-tight" title={topic.description ?? undefined}>{topic.name}</h1>
        <div className="mt-1 flex max-w-xs items-center gap-2.5">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ background: tint(colour, 28) }}>
            <motion.span className="block h-full origin-left rounded-full" style={{ background: colour }}
                         initial={reduced ? false : { scaleX: 0 }} animate={{ scaleX: topic.total_problems ? topic.solved_count / topic.total_problems : 0 }}
                         transition={{ duration: 0.8, ease: EASE }} />
          </span>
          <span className="text-xs tabular-nums text-soft-foreground">{topic.solved_count} of {topic.total_problems} solved</span>
        </div>
      </div>
      {next && (
        <div className="flex min-w-0 items-center gap-2">
          <Button variant="ghost" size="sm" onClick={random}><Shuffle className="mr-1.5 h-3.5 w-3.5" />Pick one</Button>
          <Button asChild size="sm" className="group min-w-0">
            <Link href={`/coding/${topic.slug}/${next.slug}`} title={next.title}>
              <span className="max-w-44 truncate">{next.state === "tried" ? "Try again" : "Next"}: {next.title}</span>
              <ArrowRight className="ml-1.5 h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </Button>
        </div>
      )}
    </motion.header>
  )
}
