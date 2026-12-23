"use client"

/**
 * For colleges — the admin view.
 * Interaction: a "how many students?" slider drives an example dashboard; the
 * numbers roll to their new values (springs). Clearly labelled as example
 * numbers: never present these as results. The slider moves through a few
 * college sizes by itself until the visitor touches it.
 */

import { useEffect, useState } from "react"
import { motion, useSpring, useTransform } from "framer-motion"
import { BarChart2, Users, Mail, FileText, ShieldCheck } from "lucide-react"
import { Eyebrow, SectionTitle, useAutoPlay, useTick } from "./parts"

function Rolling({ value, suffix = "" }: { value: number; suffix?: string }) {
  const s = useSpring(value, { stiffness: 90, damping: 18 })
  const text = useTransform(s, (v) => `${Math.round(v).toLocaleString("en-IN")}${suffix}`)
  useEffect(() => { s.set(value) }, [s, value])
  return <motion.span>{text}</motion.span>
}

const BRANCHES = [{ k: "CSE", share: 0.34, ready: 0.52 }, { k: "IT", share: 0.18, ready: 0.47 }, { k: "ECE", share: 0.22, ready: 0.38 }, { k: "EEE", share: 0.12, ready: 0.31 }, { k: "MECH", share: 0.14, ready: 0.24 }]

const SIZES = [1200, 2500, 4200, 700]

const BULLETS = [
  { icon: BarChart2,   t: "Live analytics — lessons, MCQ accuracy, coding activity" },
  { icon: ShieldCheck, t: "Placement readiness per student, filterable by skill" },
  { icon: FileText,    t: "Exam reports by branch and section, with a college PDF" },
  { icon: Mail,        t: "1-click reminders to students who have gone quiet" },
  { icon: Users,       t: "Branch admins (HODs) see and run only their own department" },
]

export function HomeColleges() {
  const [n, setN] = useState(1200)
  const auto = useAutoPlay<HTMLElement>()
  useTick(auto.active, 3200, () => setN((v) => SIZES[(SIZES.indexOf(v) + 1) % SIZES.length] ?? SIZES[0]))
  const active = Math.round(n * 0.78)
  const behind = Math.round(n * 0.14)
  const ready = Math.round(n * 0.41)
  return (
    <section ref={auto.ref} {...auto.bind} className="border-y border-border bg-card/40 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
        <div>
          <Eyebrow tone="teal">For colleges</Eyebrow>
          <SectionTitle>Stop chasing.<br /><span className="text-brand-teal">Start seeing.</span></SectionTitle>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
            The admin dashboard shows every student&rsquo;s journey as it happens — who is thriving, who is slipping, and who is ready for the next drive.
          </p>
          <ul className="mt-8 space-y-3.5">
            {BULLETS.map((b) => (
              <li key={b.t} className="flex items-center gap-3 text-sm text-soft-foreground">
                <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-brand-raised text-brand-teal"><b.icon className="h-4 w-4" /></span>
                {b.t}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-border bg-background p-6 sm:p-8">
          <div className="mb-2 flex items-baseline justify-between gap-4">
            <p className="text-sm font-bold">How many students does your college have?</p>
            <p className="font-serif text-2xl font-bold text-brand-orange"><Rolling value={n} /></p>
          </div>
          <input type="range" min={200} max={5000} step={50} value={n} onChange={(e) => setN(+e.target.value)}
            aria-label="Number of students" className="mb-8 w-full accent-[var(--brand-orange)]" />

          <div className="mb-6 grid grid-cols-3 gap-3">
            {[
              { k: "Active this week", v: active, c: "text-brand-teal" },
              { k: "Falling behind",   v: behind, c: "text-brand-orange" },
              { k: "Drive-ready",      v: ready,  c: "text-brand-gold" },
            ].map((m) => (
              <div key={m.k} className="rounded-2xl bg-card p-4">
                <p className={`font-serif text-2xl font-bold sm:text-3xl ${m.c}`}><Rolling value={m.v} /></p>
                <p className="mt-1 text-xs text-muted-foreground">{m.k}</p>
              </div>
            ))}
          </div>

          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-muted-foreground">Drive-ready by branch</p>
          <div className="space-y-2.5">
            {BRANCHES.map((b) => {
              const total = Math.round(n * b.share)
              return (
                <div key={b.k} className="flex items-center gap-3 text-sm">
                  <span className="w-12 font-semibold text-soft-foreground">{b.k}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-card">
                    <motion.div className="h-full rounded-full bg-brand-teal" initial={{ width: 0 }} whileInView={{ width: `${b.ready * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9 }} />
                  </div>
                  <span className="w-24 text-right text-xs tabular-nums text-muted-foreground"><Rolling value={Math.round(total * b.ready)} /> / <Rolling value={total} /></span>
                </div>
              )
            })}
          </div>
          <p className="mt-6 text-[11px] text-muted-foreground">Example numbers for illustration — your dashboard shows your own students.</p>
        </div>
      </div>
    </section>
  )
}
