"use client"

/**
 * Landing hero.
 *
 * Interaction: a four-step student journey — Learn → Practice → Exam → Offer.
 * The steps advance on their own (paused while hovered), can be clicked, and
 * drive the product screen on the right. Background: a dot grid lit by a
 * spotlight that follows the cursor (this section's own motion; other sections
 * use different ones).
 *
 * Screens mirror real surfaces: lessons with points, coding tests, the exam
 * room/result, and the application tracker. Keep the copy honest.
 */

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring } from "framer-motion"
import {
  ArrowRight, BookOpen, Code2, ClipboardCheck, Briefcase, Check, Clock, Play,
} from "lucide-react"

const STEPS = [
  { key: "learn",    label: "Learn",    icon: BookOpen,       url: "careerezi.com/learn" },
  { key: "practice", label: "Practice", icon: Code2,          url: "careerezi.com/coding" },
  { key: "exam",     label: "Exam",     icon: ClipboardCheck, url: "careerezi.com/exams" },
  { key: "offer",    label: "Offer",    icon: Briefcase,      url: "careerezi.com/jobs" },
] as const

const STEP_MS = 4200

// ─── Screens ──────────────────────────────────────────────────────────────────
function LearnScreen() {
  const lessons = [
    { t: "What makes a system agentic", done: true },
    { t: "Tools and function calling",  done: true },
    { t: "Planning and reasoning loops", done: true },
    { t: "Memory, context and state",    done: false },
  ]
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-brand-teal font-bold">Agentic AI · Level 1</p>
          <p className="text-lg font-bold font-serif">Agentic AI Fundamentals</p>
        </div>
        <motion.span initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 1.2, type: "spring", stiffness: 400, damping: 14 }}
          className="rounded-full bg-brand-gold px-3 py-1 text-xs font-bold text-background">+40 pts</motion.span>
      </div>
      <div className="h-2 rounded-full bg-brand-raised overflow-hidden">
        <motion.div className="h-full rounded-full bg-brand-teal" initial={{ width: "38%" }} animate={{ width: "75%" }} transition={{ duration: 1.2, delay: 0.3 }} />
      </div>
      <ul className="space-y-2">
        {lessons.map((l, i) => (
          <motion.li key={l.t} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.12 }}
            className="flex items-center gap-3 rounded-xl bg-brand-raised px-3.5 py-2.5">
            <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${l.done ? "bg-brand-teal text-background" : "border border-border text-muted-foreground"}`}>
              {l.done ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className={`text-sm ${l.done ? "text-soft-foreground" : "text-foreground font-semibold"}`}>{l.t}</span>
            {!l.done && <span className="ml-auto text-[11px] font-bold text-brand-orange">Up next</span>}
          </motion.li>
        ))}
      </ul>
    </div>
  )
}

function PracticeScreen() {
  const tests = ["nums = [2,7,11,15], target = 9", "nums = [3,2,4], target = 6", "nums = [3,3], target = 6"]
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-lg font-bold font-serif">Two Sum</p>
        <span className="rounded-md bg-brand-raised px-2 py-1 text-[11px] font-mono text-soft-foreground">Python 3</span>
      </div>
      <pre className="brand-code rounded-xl bg-[#070B17] p-3.5 font-mono text-[12px] leading-[1.75] text-soft-foreground overflow-hidden">
<span className="text-brand-orange">def</span> <span className="text-brand-teal">two_sum</span>(nums, target):{"\n"}
{"    "}seen = {"{}"}{"\n"}
{"    "}<span className="text-brand-orange">for</span> i, n <span className="text-brand-orange">in</span> enumerate(nums):{"\n"}
{"        "}<span className="text-brand-orange">if</span> target - n <span className="text-brand-orange">in</span> seen:{"\n"}
{"            "}<span className="text-brand-orange">return</span> [seen[target - n], i]{"\n"}
{"        "}seen[n] = i
      </pre>
      <div className="space-y-1.5">
        {tests.map((t, i) => (
          <motion.div key={t} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + i * 0.45 }}
            className="flex items-center gap-2 text-[12px]">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-brand-teal/20 text-brand-teal"><Check className="h-3 w-3" /></span>
            <span className="font-mono text-muted-foreground">{t}</span>
            <span className="ml-auto font-semibold text-brand-teal">Passed</span>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function ExamScreen() {
  const [secs, setSecs] = useState(18 * 60 + 42)
  useEffect(() => {
    const t = setInterval(() => setSecs((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [])
  const sections = [
    { k: "Numerical", v: 82 }, { k: "Verbal", v: 74 }, { k: "Reasoning", v: 79 }, { k: "Coding", v: 70 },
  ]
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-brand-teal font-bold">Mock exam · CSE A</p>
          <p className="text-lg font-bold font-serif">TCS NQT Style Mock</p>
        </div>
        <span className="flex items-center gap-1.5 rounded-lg bg-brand-raised px-2.5 py-1.5 font-mono text-sm font-bold tabular-nums">
          <Clock className="h-3.5 w-3.5 text-brand-gold" />
          {String(Math.floor(secs / 60)).padStart(2, "0")}:{String(secs % 60).padStart(2, "0")}
        </span>
      </div>
      <div className="space-y-2.5">
        {sections.map((s, i) => (
          <div key={s.k} className="flex items-center gap-3">
            <span className="w-20 text-[12px] text-soft-foreground">{s.k}</span>
            <div className="h-2 flex-1 rounded-full bg-brand-raised overflow-hidden">
              <motion.div className="h-full rounded-full bg-brand-orange" initial={{ width: 0 }} animate={{ width: `${s.v}%` }} transition={{ duration: 0.9, delay: 0.2 + i * 0.15 }} />
            </div>
            <span className="w-9 text-right text-[12px] font-bold tabular-nums">{s.v}%</span>
          </div>
        ))}
      </div>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }}
        className="flex items-center justify-between rounded-xl bg-brand-teal px-4 py-3 text-background">
        <span className="text-sm font-bold">Result: 76% · Passed</span>
        <span className="text-xs font-semibold">Top 12% of your batch</span>
      </motion.div>
    </div>
  )
}

function OfferScreen() {
  const steps = ["Applied", "Shortlisted", "Interview", "Offer"]
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-gold text-lg font-black text-background">I</div>
        <div>
          <p className="text-lg font-bold font-serif leading-tight">Systems Engineer</p>
          <p className="text-[12px] text-muted-foreground">Infosys · Campus drive · Eligible</p>
        </div>
      </div>
      <div className="relative pl-1">
        {steps.map((s, i) => (
          <motion.div key={s} className="relative flex items-center gap-3 pb-4 last:pb-0"
            initial={{ opacity: 0.35 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 + i * 0.4 }}>
            {i < steps.length - 1 && (
              <motion.span className="absolute left-[11px] top-6 w-0.5 bg-brand-teal origin-top" style={{ height: "calc(100% - 20px)" }}
                initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.45 + i * 0.4, duration: 0.35 }} />
            )}
            <motion.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ delay: 0.25 + i * 0.4, type: "spring", stiffness: 400, damping: 15 }}
              className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full ${i === steps.length - 1 ? "bg-brand-orange" : "bg-brand-teal"} text-background`}>
              <Check className="h-3.5 w-3.5" />
            </motion.span>
            <span className={`text-sm ${i === steps.length - 1 ? "font-bold text-foreground" : "text-soft-foreground"}`}>{s}</span>
            {i === steps.length - 1 && (
              <motion.span initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.9 }}
                className="ml-auto rounded-full bg-brand-orange px-3 py-1 text-[11px] font-bold text-background">You&rsquo;re placed 🎉</motion.span>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  )
}

const SCREENS = { learn: LearnScreen, practice: PracticeScreen, exam: ExamScreen, offer: OfferScreen }

// ─── Hero ─────────────────────────────────────────────────────────────────────
export function HomeHero({ onExplore }: { onExplore: () => void }) {
  const [step, setStep] = useState(0)
  const [paused, setPaused] = useState(false)
  const [tick, setTick] = useState(0) // restarts the progress bar when a step is clicked

  useEffect(() => {
    if (paused) return
    const t = setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS)
    return () => clearTimeout(t)
  }, [step, paused, tick])

  // cursor spotlight
  const ref = useRef<HTMLElement>(null)
  const mx = useMotionValue(-400)
  const my = useMotionValue(-400)
  const sx = useSpring(mx, { stiffness: 120, damping: 20 })
  const sy = useSpring(my, { stiffness: 120, damping: 20 })
  const spotlight = useMotionTemplate`radial-gradient(420px circle at ${sx}px ${sy}px, rgba(45,212,191,0.16), transparent 70%)`
  const onMove = (e: React.MouseEvent) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    mx.set(e.clientX - r.left)
    my.set(e.clientY - r.top)
  }

  const Screen = SCREENS[STEPS[step].key]

  return (
    <section id="hero" ref={ref} onMouseMove={onMove}
      className="relative overflow-hidden px-4 sm:px-6 pt-28 pb-16 sm:pt-32 lg:min-h-[100svh] lg:flex lg:flex-col lg:justify-center">
      {/* dot grid + spotlight */}
      <div className="brand-dots absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_80%)]" />
      <motion.div className="pointer-events-none absolute inset-0 hidden md:block" style={{ background: spotlight }} />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">

        {/* Left */}
        <div>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            className="mb-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-brand-teal">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-teal" />
            India&rsquo;s #1 Campus Placement Platform
          </motion.p>

          <h1 className="font-serif text-[2.7rem] leading-[1.02] font-bold tracking-tight sm:text-6xl lg:text-7xl">
            {["From Classroom", "To"].map((w, i) => (
              <motion.span key={w} className="block" initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.12, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
                {w}{i === 1 && " "}
                {i === 1 && (
                  <span className="relative inline-block text-brand-orange">
                    Career Offer
                    <svg className="absolute -bottom-2 left-0 w-full" height="14" viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden>
                      <motion.path d="M2 10 C 80 2, 200 2, 298 8" fill="none" stroke="var(--brand-teal)" strokeWidth="4" strokeLinecap="round"
                        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.9, duration: 0.9, ease: "easeInOut" }} />
                    </svg>
                  </span>
                )}
              </motion.span>
            ))}
            <motion.span className="block text-soft-foreground" initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.34, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
              In One Platform.
            </motion.span>
          </h1>

          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }}
            className="mt-7 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
            Learn. Practice. Code. Get Placed — everything your college needs to turn every student into a hire.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }}
            className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/login"
              className="group inline-flex items-center gap-2 rounded-xl bg-brand-orange px-7 py-3.5 text-sm font-bold text-background transition-transform hover:-translate-y-0.5 sm:text-base">
              Get Started <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <button onClick={onExplore}
              className="inline-flex items-center gap-2 rounded-xl border border-border px-7 py-3.5 text-sm font-semibold transition-colors hover:border-brand-teal hover:text-brand-teal sm:text-base">
              <Play className="h-4 w-4" /> Try the platform
            </button>
            <Link href="/about" className="px-2 text-sm font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              About us
            </Link>
          </motion.div>

          {/* Journey stepper */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}
            className="mt-10 grid max-w-lg grid-cols-4 gap-2"
            onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            {STEPS.map((s, i) => {
              const active = i === step
              return (
                <button key={s.key} onClick={() => { setStep(i); setTick((t) => t + 1) }}
                  className={`group text-left rounded-xl px-2.5 pt-2.5 pb-2 transition-colors ${active ? "bg-card" : "hover:bg-card/60"}`}>
                  <span className={`flex items-center gap-1.5 text-[11px] font-bold ${active ? "text-brand-orange" : "text-muted-foreground"}`}>
                    0{i + 1}
                  </span>
                  <span className={`mt-0.5 flex items-center gap-1.5 text-sm font-semibold ${active ? "text-foreground" : "text-soft-foreground"}`}>
                    <s.icon className="h-3.5 w-3.5" /> {s.label}
                  </span>
                  <span className="mt-2 block h-0.5 rounded-full bg-border overflow-hidden">
                    {active && (
                      <motion.span key={`${step}-${tick}-${paused}`} className="block h-full bg-brand-orange"
                        initial={{ width: paused ? "100%" : "0%" }} animate={{ width: "100%" }}
                        transition={{ duration: paused ? 0 : STEP_MS / 1000, ease: "linear" }} />
                    )}
                    {i < step && <span className="block h-full w-full bg-brand-teal" />}
                  </span>
                </button>
              )
            })}
          </motion.div>
        </div>

        {/* Right — product screen */}
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
          onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          {/* offset block behind the screen — flat, brand orange */}
          <div className="absolute -right-3 -bottom-3 hidden h-full w-full rounded-3xl bg-brand-orange/90 sm:block" />
          <div className="relative rounded-3xl border border-border bg-card shadow-2xl shadow-black/25">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              {["bg-[#FF5F57]", "bg-[#FEBC2E]", "bg-[#28C840]"].map((c) => <span key={c} className={`h-2.5 w-2.5 rounded-full ${c}`} />)}
              <AnimatePresence mode="wait">
                <motion.span key={STEPS[step].url} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                  className="ml-3 rounded-md bg-brand-raised px-3 py-1 font-mono text-[11px] text-muted-foreground">
                  {STEPS[step].url}
                </motion.span>
              </AnimatePresence>
            </div>
            <div className="relative h-[340px] overflow-hidden p-5 sm:p-6">
              <AnimatePresence mode="wait">
                <motion.div key={STEPS[step].key}
                  initial={{ opacity: 0, y: 24, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -24, filter: "blur(4px)" }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
                  <Screen />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Stats strip */}
      <div className="relative z-10 mx-auto mt-14 w-full max-w-7xl lg:mt-16">
        <div className="grid grid-cols-2 gap-y-4 border-t border-border pt-6 sm:grid-cols-4">
          {[
            { n: "50+", l: "courses across career domains" },
            { n: "15,000+", l: "practice questions" },
            { n: "120+", l: "company prep guides" },
            { n: "AI", l: "mock interviews & marking" },
          ].map((s) => (
            <div key={s.l} className="flex items-baseline gap-2 pr-4">
              <span className="font-serif text-2xl font-bold text-foreground">{s.n}</span>
              <span className="text-xs text-muted-foreground">{s.l}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
