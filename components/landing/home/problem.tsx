"use client"

/**
 * The problem — and the fix.
 * Interaction: a Without / With CareerEzi switch. Motion: the three cards flip
 * over in 3-D, one after another. Flips by itself every few seconds while on
 * screen, until the visitor clicks.
 */

import { useState } from "react"
import { motion } from "framer-motion"
import { Map, EyeOff, Puzzle, Route, Eye, Layers } from "lucide-react"
import { Eyebrow, SectionTitle, useAutoPlay, useTick } from "./parts"

const ITEMS = [
  {
    bad: { icon: Map, title: "No structured roadmap", desc: "Students bounce between random videos, paid courses and coding sites with no plan built around placement." },
    good: { icon: Route, title: "A roadmap for every track", desc: "Career domains with 50+ courses in order — from the first lesson to a certificate." },
  },
  {
    bad: { icon: EyeOff, title: "Zero accountability", desc: "The college can't see who is practising and who is falling behind. By drive season it's too late." },
    good: { icon: Eye, title: "Visibility before the drive", desc: "Live dashboards and exam reports show who is slipping, by branch and section, weeks ahead." },
  },
  {
    bad: { icon: Puzzle, title: "Fragmented tools", desc: "Separate apps for coding, MCQ, mock tests and resume — so the daily habit never forms." },
    good: { icon: Layers, title: "One login for everything", desc: "Courses, MCQs, coding, mock exams, resume and jobs in one place, with one streak." },
  },
]

export function HomeProblem() {
  const [fixed, setFixed] = useState(false)
  const auto = useAutoPlay<HTMLElement>()
  useTick(auto.active, 4000, () => setFixed((f) => !f))
  return (
    <section ref={auto.ref} {...auto.bind} className="px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <Eyebrow>The problem</Eyebrow>
            <SectionTitle>
              Your students aren&rsquo;t short on talent.<br />
              <span className="text-muted-foreground">They&rsquo;re short on a system.</span>
            </SectionTitle>
          </div>

          {/* Switch */}
          <button onClick={() => setFixed((f) => !f)} role="switch" aria-checked={fixed}
            className="relative flex w-fit items-center rounded-full border border-border bg-card p-1 text-sm font-bold">
            <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 35 }}
              className={`absolute inset-y-1 w-[calc(50%-4px)] rounded-full ${fixed ? "right-1 bg-brand-teal" : "left-1 bg-brand-orange"}`} />
            <span className={`relative z-10 px-5 py-2 transition-colors ${!fixed ? "text-background" : "text-muted-foreground"}`}>Without CareerEzi</span>
            <span className={`relative z-10 px-5 py-2 transition-colors ${fixed ? "text-background" : "text-muted-foreground"}`}>With CareerEzi</span>
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-3" style={{ perspective: 1200 }}>
          {ITEMS.map((it, i) => (
            <motion.div key={i} className="relative h-[230px] cursor-pointer" onClick={() => setFixed((f) => !f)}
              animate={{ rotateY: fixed ? 180 : 0 }} transition={{ duration: 0.7, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformStyle: "preserve-3d" }}>
              {[{ side: it.bad, back: false }, { side: it.good, back: true }].map(({ side, back }) => (
                <div key={String(back)}
                  className={`absolute inset-0 flex flex-col rounded-3xl border p-7 [backface-visibility:hidden] ${back ? "border-brand-teal/40 bg-brand-teal/10" : "border-border bg-card"}`}
                  style={back ? { transform: "rotateY(180deg)" } : undefined}>
                  <span className={`mb-6 flex h-11 w-11 items-center justify-center rounded-xl ${back ? "bg-brand-teal text-background" : "bg-brand-orange/15 text-brand-orange"}`}>
                    <side.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mb-2 text-lg font-bold">{side.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{side.desc}</p>
                  <span className="mt-auto text-xs font-bold text-muted-foreground">0{i + 1}</span>
                </div>
              ))}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
