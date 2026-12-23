"use client"

/**
 * Gamification — earn XP yourself.
 * Interaction: three actions add points; the level bar fills and levels up
 * with the real level names (lib/levels.ts), the streak lights up, coins count.
 * Motion: "+N" bursts float up from the button, the level badge pops.
 * Plays itself while on screen (earns until Coder, then starts over) until the
 * visitor clicks.
 */

import { useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { BookOpen, Code2, Brain, Flame, Coins, RotateCcw } from "lucide-react"
import { LEVELS } from "@/lib/levels"
import { Eyebrow, SectionTitle, useAutoPlay, useTick } from "./parts"

const ACTIONS = [
  { icon: BookOpen, t: "Finish a lesson",      pts: 40 },
  { icon: Brain,    t: "Practise 20 MCQs",     pts: 30 },
  { icon: Code2,    t: "Solve a coding problem", pts: 50 },
]
const START = 160

function levelOf(p: number) {
  let l = LEVELS[0]
  for (const x of LEVELS) if (p >= x.minPoints) l = x
  return l
}

export function HomeGamification() {
  const [pts, setPts] = useState(START)
  const [streak, setStreak] = useState(4)
  const [bursts, setBursts] = useState<{ id: number; v: number; i: number }[]>([])
  const lvl = levelOf(pts)
  const next = LEVELS.find((l) => l.level === lvl.level + 1)
  const pct = next ? ((pts - lvl.minPoints) / (next.minPoints - lvl.minPoints)) * 100 : 100

  const earn = (i: number) => {
    const v = ACTIONS[i].pts
    setPts((p) => p + v)
    if (streak < 7) setStreak((s) => s + 1)
    const id = Date.now() + Math.random()
    setBursts((b) => [...b, { id, v, i }])
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 900)
  }

  const auto = useAutoPlay<HTMLElement>()
  const turn = useRef(0)
  useTick(auto.active, 1500, () => {
    if (pts >= 520) { setPts(START); setStreak(4); return }
    earn(turn.current++ % ACTIONS.length)
  })

  return (
    <section ref={auto.ref} {...auto.bind} id="gamification" className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div>
          <Eyebrow tone="gold">Gamification</Eyebrow>
          <SectionTitle>
            Students don&rsquo;t need lectures on motivation.<br />
            <span className="text-brand-gold">They need a reason to open the app.</span>
          </SectionTitle>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
            Points, levels, daily streaks, coins, gems and leaderboards make daily practice feel like a game worth winning. Try it — earn some points.
          </p>
        </div>

        <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
          {/* level */}
          <div className="mb-6 flex items-center gap-4">
            <AnimatePresence mode="wait">
              <motion.span key={lvl.level} initial={{ scale: 0.4, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 400, damping: 12 }}
                className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-raised text-3xl">{lvl.emoji}</motion.span>
            </AnimatePresence>
            <div className="flex-1">
              <div className="flex items-baseline justify-between">
                <p className="font-serif text-xl font-bold">Level {lvl.level} · {lvl.name}</p>
                <p className="text-sm font-bold tabular-nums text-brand-gold">{pts} pts</p>
              </div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-brand-raised">
                <motion.div className="h-full rounded-full bg-brand-gold" animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 120, damping: 18 }} />
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">{next ? `${next.minPoints - pts} pts to ${next.name}` : "Top level reached"}</p>
            </div>
          </div>

          {/* streak + coins */}
          <div className="mb-6 grid grid-cols-[1fr_auto] gap-3">
            <div className="rounded-2xl bg-brand-raised p-4">
              <p className="mb-2 text-xs font-bold text-muted-foreground">Daily streak · {streak} days</p>
              <div className="flex gap-1.5">
                {Array.from({ length: 7 }).map((_, i) => (
                  <motion.span key={i} animate={i < streak ? { scale: [1, 1.25, 1] } : {}} transition={{ duration: 0.3 }}
                    className={`flex h-8 flex-1 items-center justify-center rounded-lg ${i < streak ? "bg-brand-orange text-background" : "bg-background text-muted-foreground/40"}`}>
                    <Flame className="h-4 w-4" />
                  </motion.span>
                ))}
              </div>
            </div>
            <div className="flex flex-col items-center justify-center rounded-2xl bg-brand-raised px-5">
              <Coins className="mb-1 h-5 w-5 text-brand-gold" />
              <motion.p key={pts} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-serif text-xl font-bold tabular-nums">{Math.floor(pts / 10)}</motion.p>
              <p className="text-[10px] text-muted-foreground">coins</p>
            </div>
          </div>

          {/* actions */}
          <div className="grid gap-2 sm:grid-cols-3">
            {ACTIONS.map((a, i) => (
              <motion.button key={a.t} onClick={() => earn(i)} whileTap={{ scale: 0.95 }}
                className="relative flex items-center gap-2 rounded-xl border border-border bg-background px-3.5 py-3 text-left text-sm font-semibold transition-colors hover:border-brand-gold">
                <a.icon className="h-4 w-4 flex-shrink-0 text-brand-gold" />
                <span className="flex-1">{a.t}</span>
                <span className="text-xs font-bold text-brand-gold">+{a.pts}</span>
                <AnimatePresence>
                  {bursts.filter((b) => b.i === i).map((b) => (
                    <motion.span key={b.id} className="pointer-events-none absolute right-3 top-0 font-serif text-lg font-bold text-brand-gold"
                      initial={{ y: 0, opacity: 1 }} animate={{ y: -42, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.85 }}>
                      +{b.v}
                    </motion.span>
                  ))}
                </AnimatePresence>
              </motion.button>
            ))}
          </div>
          {pts > START && (
            <button onClick={() => { setPts(START); setStreak(4) }} className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground">
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
