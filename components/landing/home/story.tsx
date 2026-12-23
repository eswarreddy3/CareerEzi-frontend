"use client"

/**
 * Two scroll-driven sections:
 *  - MissionBand: the one orange band on the page. Words light up one by one
 *    as it scrolls through the viewport.
 *  - HowItWorks: a timeline whose line draws itself with the scroll, each step
 *    switching on as the line reaches it.
 */

import { useRef } from "react"
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion"
import { Building2, GraduationCap, Target, Rocket } from "lucide-react"
import { Eyebrow, SectionTitle } from "./parts"

// ─── Mission band ─────────────────────────────────────────────────────────────
const MISSION = "The difference between a student who gets placed and one who doesn’t is not talent. It’s preparation with the right system."

function Word({ w, i, n, p }: { w: string; i: number; n: number; p: MotionValue<number> }) {
  const start = i / n
  const opacity = useTransform(p, [start, start + 1 / n], [0.18, 1])
  return <motion.span style={{ opacity }} className="mr-[0.25em] inline-block">{w}</motion.span>
}

export function MissionBand() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.6"] })
  const words = MISSION.split(" ")
  const photoY = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"])
  return (
    <section ref={ref} className="relative overflow-hidden bg-brand-orange px-4 py-24 text-white sm:px-6 sm:py-32">
      {/* students photo as an orange duotone; drifts slower than the page */}
      <motion.img aria-hidden src="/landing/mission-students.jpg" alt="" loading="lazy"
        style={{ y: photoY }}
        className="pointer-events-none absolute inset-x-0 -top-[15%] h-[130%] w-full object-cover opacity-45 mix-blend-multiply grayscale" />
      <div className="absolute inset-0 bg-gradient-to-r from-brand-orange/90 via-brand-orange/40 to-transparent" />
      <div className="relative mx-auto max-w-5xl">
        <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-white/80">Why we built CareerEzi</p>
        <p className="font-serif text-3xl font-bold leading-[1.15] tracking-tight sm:text-5xl">
          {words.map((w, i) => <Word key={i} w={w} i={i} n={words.length} p={scrollYProgress} />)}
        </p>
      </div>
    </section>
  )
}

// ─── How it works ─────────────────────────────────────────────────────────────
const STEPS = [
  { icon: Building2,     title: "College registers",     desc: "The college picks a plan and chooses which domains, courses and exams each batch can open." },
  { icon: GraduationCap, title: "Students learn",        desc: "Students register with their college email and the curriculum applies itself — no manual setup." },
  { icon: Target,        title: "Practice & mock exams", desc: "Daily practice, career domain paths and company-pattern mock exams run by the college keep students on track." },
  { icon: Rocket,        title: "Students get placed",   desc: "Students walk into drives prepared, and the college watches its placement numbers move." },
]

function Step({ s, i, p }: { s: (typeof STEPS)[number]; i: number; p: MotionValue<number> }) {
  const at = (i + 0.5) / STEPS.length
  const on = useTransform(p, [at - 0.08, at], [0, 1])
  const bg = useTransform(on, [0, 1], ["var(--card)", "var(--brand-teal)"])
  const color = useTransform(on, [0, 1], ["var(--muted-foreground)", "var(--background)"])
  const x = useTransform(on, [0, 1], [i % 2 ? -24 : 24, 0])
  const opacity = useTransform(on, [0, 1], [0.35, 1])
  const left = i % 2 === 0
  return (
    <div className="relative grid grid-cols-[48px_1fr] gap-5 md:grid-cols-[1fr_64px_1fr] md:gap-8">
      <motion.div style={{ x, opacity }} className={`col-start-2 pb-14 md:pb-20 ${left ? "md:col-start-1 md:text-right" : "md:col-start-3"} md:row-start-1`}>
        <p className="mb-1 font-mono text-xs font-bold text-brand-orange">STEP 0{i + 1}</p>
        <h3 className="mb-2 font-serif text-2xl font-bold">{s.title}</h3>
        <p className={`max-w-sm text-sm leading-relaxed text-muted-foreground ${left ? "md:ml-auto" : ""}`}>{s.desc}</p>
      </motion.div>
      <div className="col-start-1 row-start-1 flex justify-center md:col-start-2">
        <motion.span style={{ backgroundColor: bg, color }} className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border border-border md:h-14 md:w-14">
          <s.icon className="h-5 w-5" />
        </motion.span>
      </div>
    </div>
  )
}

export function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.7", "end 0.6"] })
  return (
    <section id="how-it-works" className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-5xl">
        <div className="mb-16 text-center">
          <Eyebrow tone="teal">How it works</Eyebrow>
          <SectionTitle>From day one to <span className="text-brand-teal">dream offer.</span></SectionTitle>
          <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground">Simple to set up, strong in practice. Your college can be live within 24 hours.</p>
        </div>
        <div ref={ref} className="relative">
          {/* track + drawn line */}
          <div className="absolute bottom-14 left-[23px] top-6 w-0.5 bg-border md:left-1/2 md:-translate-x-1/2" />
          <motion.div style={{ scaleY: scrollYProgress }} className="absolute bottom-14 left-[23px] top-6 w-0.5 origin-top bg-brand-teal md:left-1/2 md:-translate-x-1/2" />
          {STEPS.map((s, i) => <Step key={s.title} s={s} i={i} p={scrollYProgress} />)}
        </div>
      </div>
    </section>
  )
}
