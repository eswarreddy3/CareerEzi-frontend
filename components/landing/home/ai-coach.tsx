"use client"

/**
 * Saarthi, the AI coach.
 * Motion: the mock interview types itself out when it scrolls into view, then
 * the scores fill, and it replays. Interaction: the study plan ticks itself
 * off (until the visitor clicks), and the readiness ring grows with it.
 *
 * Mirrors real surfaces (lib/ai.ts): mock interview with a scored report, the
 * readiness score (academic / skills / practice / profile), the study plan and
 * the four insights. If the AI contract changes, change this copy too.
 */

import { useCallback, useEffect, useRef, useState } from "react"
import { motion, useInView } from "framer-motion"
import { Check, Mic, Sparkles, Users2, Clock, Building2, Activity } from "lucide-react"
import { Eyebrow, SectionTitle, useAutoPlay, useTick } from "./parts"

const QUESTION = "Walk me through a time your first solution didn’t scale. What did you change, and how did you know it worked?"
const ANSWER = "In my mini-project the search page took four seconds. I profiled it, found a query inside a loop, replaced it with one join and an index, and the page dropped under 300 milliseconds."

function useTyped(text: string, run: boolean, speed = 22, delay = 0) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!run) return
    let i = 0
    let t: ReturnType<typeof setTimeout>
    const step = () => { i += 1; setN(i); if (i < text.length) t = setTimeout(step, speed) }
    t = setTimeout(step, delay)
    return () => clearTimeout(t)
  }, [run, text, speed, delay])
  return text.slice(0, n)
}

function Interview({ onFinished }: { onFinished: () => void }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: "-120px" })
  const q = useTyped(QUESTION, inView, 18, 300)
  const qDone = q.length === QUESTION.length
  const a = useTyped(ANSWER, qDone, 16, 500)
  const aDone = a.length === ANSWER.length
  // replay: the parent remounts it a while after the scores are shown
  useEffect(() => {
    if (!aDone) return
    const t = setTimeout(onFinished, 9000)
    return () => clearTimeout(t)
  }, [aDone, onFinished])
  const scores = [{ k: "Communication", v: 82 }, { k: "Technical depth", v: 74 }, { k: "Structure", v: 88 }]

  return (
    <div ref={ref} className="flex h-full flex-col rounded-3xl border border-border bg-card p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-teal text-background"><Sparkles className="h-5 w-5" /></span>
        <div>
          <p className="font-bold">AI mock interview</p>
          <p className="text-xs text-muted-foreground">Company · Zoho · Fresher · Mixed round</p>
        </div>
        <span className="ml-auto flex items-center gap-1.5 rounded-full bg-brand-orange/15 px-2.5 py-1 text-[10px] font-bold text-brand-orange">
          <motion.span animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 1.2, repeat: Infinity }} className="h-1.5 w-1.5 rounded-full bg-brand-orange" /> LIVE
        </span>
      </div>

      <div className="space-y-3">
        <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-brand-raised px-4 py-3 text-sm leading-relaxed">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-brand-teal">Saarthi · Question 4 of 8</p>
          {q}{!qDone && <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-brand-teal" />}
        </div>
        {qDone && (
          <div className="ml-auto max-w-[90%] rounded-2xl rounded-tr-sm bg-brand-teal/15 px-4 py-3 text-sm leading-relaxed">
            <p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-brand-teal"><Mic className="h-3 w-3" /> Student · spoken answer</p>
            {a}{!aDone && <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-foreground" />}
          </div>
        )}
      </div>

      <div className="mt-auto pt-6">
        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-muted-foreground">Report</p>
        <div className="grid grid-cols-3 gap-3">
          {scores.map((s, i) => (
            <div key={s.k} className="rounded-xl bg-brand-raised p-3">
              <p className="font-serif text-2xl font-bold">{aDone ? s.v : "–"}</p>
              <p className="text-[11px] text-muted-foreground">{s.k}</p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-border">
                <motion.div className="h-full bg-brand-teal" initial={{ width: 0 }} animate={{ width: aDone ? `${s.v}%` : 0 }} transition={{ duration: 0.8, delay: i * 0.15 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const PLAN = [
  { t: "Finish DSA · Hashing lesson", pts: 6 },
  { t: "Percentages drill · 20 questions", pts: 4 },
  { t: "Solve 2 array problems", pts: 5 },
  { t: "Register for the Zoho drive", pts: 3 },
]

function PlanAndReadiness() {
  const [done, setDone] = useState<boolean[]>([true, false, false, false])
  const auto = useAutoPlay<HTMLDivElement>()
  useTick(auto.active, 1800, () => setDone((d) => {
    const k = d.indexOf(false)
    return k === -1 ? [true, false, false, false] : d.map((x, j) => (j === k ? true : x))
  }))
  const base = 66
  const total = base + PLAN.reduce((s, p, i) => s + (done[i] ? p.pts : 0), 0)
  const R = 40, C = 2 * Math.PI * R
  return (
    <div ref={auto.ref} {...auto.bind} className="grid gap-5 rounded-3xl border border-border bg-card p-6 sm:grid-cols-[140px_1fr]">
      <div className="flex flex-col items-center justify-center">
        <div className="relative h-32 w-32">
          <svg viewBox="0 0 100 100" className="h-32 w-32 -rotate-90">
            <circle cx="50" cy="50" r={R} fill="none" stroke="var(--border)" strokeWidth="9" />
            <motion.circle cx="50" cy="50" r={R} fill="none" stroke="var(--brand-gold)" strokeWidth="9" strokeLinecap="round"
              strokeDasharray={C} animate={{ strokeDashoffset: C * (1 - total / 100) }} transition={{ type: "spring", stiffness: 80, damping: 15 }} />
          </svg>
          <span className="absolute inset-0 flex flex-col items-center justify-center">
            <motion.span key={total} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="font-serif text-3xl font-bold">{total}</motion.span>
            <span className="text-[10px] text-muted-foreground">readiness</span>
          </span>
        </div>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">Academic · skills · practice · profile</p>
      </div>
      <div>
        <p className="mb-1 text-sm font-bold">Today&rsquo;s plan from Saarthi</p>
        <p className="mb-3 text-xs text-muted-foreground">Tick a task — watch the score move.</p>
        <div className="space-y-2">
          {PLAN.map((p, i) => (
            <button key={p.t} onClick={() => setDone((d) => d.map((x, j) => (j === i ? !x : x)))}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${done[i] ? "bg-brand-gold/10" : "bg-brand-raised hover:bg-brand-raised/70"}`}>
              <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border ${done[i] ? "border-brand-gold bg-brand-gold text-background" : "border-muted-foreground"}`}>
                {done[i] && <Check className="h-3.5 w-3.5" />}
              </span>
              <span className={done[i] ? "text-muted-foreground line-through" : ""}>{p.t}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

const INSIGHTS = [
  { icon: Users2,    t: "Peer percentile",  d: "Where the student stands in their own cohort — strongest and weakest area." },
  { icon: Clock,     t: "Study rhythm",     d: "The hours they actually focus in, with the plan scheduled around them." },
  { icon: Building2, t: "Drive projection", d: "The next drive, whether they're eligible today, and what's blocking them." },
  { icon: Activity,  t: "Momentum",         d: "This week against last, so a quiet stretch shows before it becomes a lost month." },
]

export function HomeAICoach() {
  const [round, setRound] = useState(0)
  const replay = useCallback(() => setRound((r) => r + 1), [])
  return (
    <section id="ai" className="scroll-mt-20 border-y border-border bg-card/40 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="mb-12 max-w-2xl">
          <Eyebrow tone="gold">The AI layer</Eyebrow>
          <SectionTitle>
            Meet <span className="text-brand-gold">Saarthi</span>.<br />
            The coach that already knows the student.
          </SectionTitle>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground">
            Not a chatbot added to a course list. Saarthi reads every lesson, attempt and drive deadline on the platform — then runs the interview and writes the plan.
          </p>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Interview key={round} onFinished={replay} />
          <div className="flex flex-col gap-5">
            <PlanAndReadiness />
            <div className="grid gap-px overflow-hidden rounded-3xl border border-border bg-border sm:grid-cols-2">
              {INSIGHTS.map((x) => (
                <div key={x.t} className="bg-card p-5">
                  <x.icon className="mb-3 h-5 w-5 text-brand-gold" />
                  <p className="text-sm font-bold">{x.t}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{x.d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
