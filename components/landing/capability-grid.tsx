"use client"

/**
 * The full shipped inventory, grouped by who uses it.
 *
 * The sections above sell the headline features; this section is the completeness proof — every surface that actually exists in the
 * app, so an evaluating college can tick boxes instead of guessing. Every entry
 * here maps to a real route.
 *
 * Shown as a spec sheet: audience tabs with counts, numbered rows, and a
 * "Need this" tick on each row. Ticked rows form a shortlist that
 * "Ask us about these" drops into the contact form (event `careerezi:contact-prefill`).
 * The audience tabs rotate by themselves while on screen (never the ticks: the
 * shortlist is only ever the visitor's own choice) until the visitor clicks.
 */

import { useEffect, useRef, useState } from "react"
import { useAutoPlay } from "@/components/landing/home/parts"
import { AnimatePresence, motion } from "framer-motion"
import {
  Database,
  GraduationCap, Building2, ShieldCheck,
  FileText, Terminal, Briefcase, Trophy, Award, UserSquare2,
  ClipboardCheck, CalendarCheck, BarChart3, Users, Bell, MessageSquare,
  Layers, Code2, Globe2, KeyRound,
  BookOpen, Brain, ScrollText, Building, LineChart, QrCode, IdCard, ListChecks, Search,
  Library, Mic, ArrowRight, X,
} from "lucide-react"

type Item = { icon: React.ElementType; label: string; desc: string }

const groups: {
  key: string
  icon: React.ElementType
  title: string
  subtitle: string
  items: Item[]
}[] = [
  {
    key: "learn",
    icon: GraduationCap,
    title: "Learn & Practice",
    subtitle: "The daily loop students actually live in",
    items: [
      { icon: BookOpen,       label: "Course library & lessons", desc: "50+ courses — levels, lessons with diagrams, quizzes and points per completion." },
      { icon: Brain,          label: "MCQ & aptitude practice",  desc: "Per-lesson question banks with instant explanations." },
      { icon: ClipboardCheck, label: "Timed assignments",        desc: "Level-based tests, auto-scored, with full question review." },
      { icon: Mic,            label: "Online exams",             desc: "Company-pattern mock exams with MCQ, coding, essay and spoken English — rules agreed up front, full answer review and an AI study note after." },
      { icon: Code2,          label: "Coding problems",          desc: "Real test cases in an in-browser Monaco editor." },
      { icon: Terminal,       label: "Code Lab playground",      desc: "Free-form multi-language scratchpad with live output." },
      { icon: Database,       label: "SQL practice",             desc: "120 MySQL questions on sample college, company and shop databases, with the tables and their relationships drawn out." },
      { icon: Globe2,         label: "Domain programs",          desc: "Roadmaps for Agentic AI, Gen AI, Data Science, Full Stack (MERN), Data Analysis, FDE, Professional Skills and more." },
      { icon: Trophy,         label: "Leaderboard & streaks",    desc: "Podium rankings, daily streaks, XP, coins, gems, shields." },
    ],
  },
  {
    key: "hired",
    icon: Briefcase,
    title: "Get Hired",
    subtitle: "The half that turns practice into an offer",
    items: [
      { icon: Building,      label: "Company prep guides",  desc: "Round-by-round breakdowns for the companies that visit." },
      { icon: IdCard,        label: "Career profile",       desc: "Education, projects and skills entered once — feeds the resume and public portfolio." },
      { icon: ScrollText,    label: "Resume builder",       desc: "Guided sections with one-click PDF export. Finalize one version for your portfolio and job applications." },
      { icon: FileText,      label: "Performance report",   desc: "Personal stats — lessons, accuracy, problems solved — as PDF." },
      { icon: Briefcase,     label: "Jobs board",           desc: "Live openings from your college and job boards, each showing whether you're eligible." },
      { icon: ListChecks,    label: "Application tracker",  desc: "Every job you apply to, tracked from applied to offer — with next-step dates and notes. Connect Gmail once and employer emails update it for you." },
      { icon: CalendarCheck, label: "Drive registration",   desc: "See eligibility for a campus drive and register in one tap." },
      { icon: MessageSquare, label: "College feed",         desc: "Campus-scoped posts, blogs, and placement announcements." },
    ],
  },
  {
    key: "colleges",
    icon: Building2,
    title: "For Colleges",
    subtitle: "Visibility before the campus drive, not after",
    items: [
      { icon: BarChart3,     label: "Live analytics dashboard", desc: "Lesson completion, MCQ scores, and coding activity as it happens." },
      { icon: Users,         label: "Student management",       desc: "Full roster with search, filters, and per-student drill-down." },
      { icon: ShieldCheck,   label: "Placement readiness",      desc: "ATS scores, profiles and verified skills per student — filter by skill and export for a drive." },
      { icon: Trophy,        label: "College leaderboard",      desc: "Rank students by practice, ATS score, profile strength or streak — by branch and batch." },
      { icon: KeyRound,      label: "Branch admin roles",       desc: "Delegate a branch or department without handing over the college." },
      { icon: CalendarCheck, label: "Placement drive console",  desc: "Announce drives, set eligibility rules, and collect registrations." },
      { icon: ClipboardCheck, label: "Exam conduct",             desc: "Schedule exams for a branch or section with a start window, duration and fair-exam rules; HODs can run their own department’s." },
      { icon: Library,       label: "Company paper library",    desc: "Ready papers in the style of TCS NQT, Infosys, Wipro, Accenture, Zoho and more — or build your own." },
      { icon: FileText,      label: "Exam reports",             desc: "Section-wise results, attendance and a written summary, with a college PDF and progress across exams." },
      { icon: Briefcase,     label: "Job postings & applicants", desc: "Post jobs with eligibility rules and see which students applied, and where they stand." },
      { icon: Bell,          label: "1-click reminders",        desc: "Nudge inactive students by email, and resend login details to anyone who never signed in." },
      { icon: LineChart,     label: "Batch progress tracking",  desc: "Compare cohorts and spot the students falling behind early." },
      { icon: MessageSquare, label: "Moderated college feed",   desc: "Admins post to the same campus feed students already read." },
    ],
  },
  {
    key: "platform",
    icon: ShieldCheck,
    title: "Platform & Credentials",
    subtitle: "Content control, and proof that survives the campus",
    items: [
      { icon: Award,       label: "Verified certificates",   desc: "Course and domain certificates issued as downloadable PDFs." },
      { icon: QrCode,      label: "Public verification",     desc: "Every certificate carries a UID any recruiter can check — no login." },
      { icon: UserSquare2, label: "Public portfolio",         desc: "A shareable profile page with certificates linked for verification." },
      { icon: Layers,      label: "Course authoring",         desc: "Build courses, levels, and lessons from the admin UI — no deploys." },
      { icon: Briefcase,   label: "Job & feedback console",   desc: "Post openings platform-wide and read student feedback in one place." },
    ],
  },
]

export const CONTACT_PREFILL = "careerezi:contact-prefill"

const ROTATE_MS = 7000

const pad = (n: number) => String(n).padStart(2, "0")

function Tick({ on }: { on: boolean }) {
  return (
    <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border-2 transition-colors ${on ? "border-brand-teal bg-brand-teal text-background" : "border-border text-transparent group-hover:border-brand-teal/60"}`}>
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={false} animate={{ pathLength: on ? 1 : 0 }} transition={{ duration: 0.3 }} />
      </svg>
    </span>
  )
}

export function CapabilityGrid() {
  const [tab, setTab] = useState(groups[0].key)
  const [q, setQ] = useState("")
  const [picked, setPicked] = useState<string[]>([])
  const total = groups.reduce((n, g) => n + g.items.length, 0)
  const needle = q.trim().toLowerCase()

  // Searching looks across every group; otherwise one group at a time.
  const sections = needle
    ? groups
        .map((g) => ({ g, items: g.items.filter((it) => `${it.label} ${it.desc}`.toLowerCase().includes(needle)) }))
        .filter((s) => s.items.length)
    : groups.filter((g) => g.key === tab).map((g) => ({ g, items: g.items }))
  const found = sections.reduce((n, s) => n + s.items.length, 0)

  const auto = useAutoPlay<HTMLElement>(0.2)
  useEffect(() => {
    if (!auto.active || needle) return
    const id = setTimeout(() => setTab((k) => groups[(groups.findIndex((g) => g.key === k) + 1) % groups.length].key), ROTATE_MS)
    return () => clearTimeout(id)
  }, [tab, auto.active, needle])

  // Keep the list as tall as the tallest group shown so far, so rotating tabs don't make the page jump.
  const rows = useRef<HTMLDivElement>(null)
  const [minH, setMinH] = useState(0)
  useEffect(() => {
    const el = rows.current
    if (!el) return
    const ro = new ResizeObserver(() => setMinH((h) => Math.max(h, el.offsetHeight)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const toggle = (label: string) =>
    setPicked((p) => (p.includes(label) ? p.filter((x) => x !== label) : [...p, label]))

  const ask = () => {
    window.dispatchEvent(new CustomEvent(CONTACT_PREFILL, {
      detail: `We're interested in CareerEzi for our college, especially: ${picked.join(", ")}.`,
    }))
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" })
  }

  const shortlist = (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-baseline justify-between">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-orange">Your shortlist</p>
        <motion.span key={picked.length} initial={{ scale: 1.5 }} animate={{ scale: 1 }} className="font-serif text-2xl font-bold tabular-nums">
          {picked.length}
        </motion.span>
      </div>
      {picked.length === 0 ? (
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Tick anything your college needs. We&apos;ll answer about exactly those.</p>
      ) : (
        <>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            <AnimatePresence initial={false}>
              {picked.map((l) => (
                <motion.li key={l} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
                  <button onClick={() => toggle(l)} className="flex items-center gap-1 rounded-full bg-brand-raised px-2.5 py-1 text-xs font-semibold hover:text-brand-orange" aria-label={`Remove ${l}`}>
                    {l} <X className="h-3 w-3" />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <button onClick={ask} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-orange px-4 py-3 text-sm font-bold text-white transition-transform hover:-translate-y-0.5">
            Ask us about these <ArrowRight className="h-4 w-4" />
          </button>
        </>
      )}
    </div>
  )

  return (
    <section ref={auto.ref} {...auto.bind} id="capabilities" className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 grid gap-6 lg:grid-cols-2 lg:items-end">
          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-brand-teal">Shipped, not roadmap</p>
            <h2 className="font-serif text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
              {total} capabilities.<br /><span className="text-muted-foreground">All of them live today.</span>
            </h2>
          </div>
          <p className="max-w-md text-base leading-relaxed text-muted-foreground lg:justify-self-end">
            The complete list, by who uses it. Tick what your college needs and send us the shortlist. No demo call needed.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[300px_1fr] lg:items-start">
          {/* Audience tabs + shortlist */}
          <div className="min-w-0 lg:sticky lg:top-24">
            <div role="tablist" aria-label="Who uses it" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
              {groups.map((g) => {
                const active = !needle && tab === g.key
                return (
                  <button key={g.key} role="tab" aria-selected={active} onClick={() => { setTab(g.key); setQ("") }}
                    className={`relative flex flex-shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-left transition-colors lg:py-4 ${active ? "bg-brand-raised" : "hover:bg-brand-raised/60"}`}>
                    {active && <motion.span layoutId="cap-tab" className="absolute inset-y-2 left-0 hidden w-1 rounded-full bg-brand-orange lg:block" transition={{ type: "spring", stiffness: 450, damping: 35 }} />}
                    {active && auto.active && (
                      <motion.span key={`${tab}-progress`} className="absolute bottom-1 left-4 right-4 h-0.5 origin-left rounded-full bg-brand-orange/50"
                        initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: ROTATE_MS / 1000, ease: "linear" }} />
                    )}
                    <span className={`font-serif text-xl font-bold tabular-nums lg:w-10 lg:text-3xl ${active ? "text-brand-orange" : "text-muted-foreground"}`}>{pad(g.items.length)}</span>
                    <span className="min-w-0">
                      <span className={`block whitespace-nowrap text-sm font-bold ${active ? "text-foreground" : "text-soft-foreground"}`}>{g.title}</span>
                      <span className="hidden text-xs text-muted-foreground lg:block">{g.subtitle}</span>
                    </span>
                  </button>
                )
              })}
            </div>
            <div className="mt-6 hidden lg:block">{shortlist}</div>
          </div>

          {/* Rows */}
          <div className="min-w-0">
            <label className="mb-4 flex items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-3 focus-within:border-brand-teal">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search all ${total}: exam, resume, PDF, leaderboard…`}
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
              {q && <span className="flex-shrink-0 text-xs text-muted-foreground">{found} found</span>}
              {q && <button onClick={() => setQ("")} className="text-xs font-bold text-muted-foreground hover:text-foreground">Clear</button>}
            </label>

            <div ref={rows} style={{ minHeight: needle ? undefined : minH || undefined }}>
            <AnimatePresence mode="wait">
              <motion.div key={needle ? "search" : tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                {sections.map(({ g, items }) => (
                  <div key={g.key} className="mb-6 last:mb-0">
                    {needle && <p className="mb-1 mt-2 text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">{g.title}</p>}
                    <ul className="border-t border-border">
                      {items.map((it, i) => {
                        const on = picked.includes(it.label)
                        return (
                          <motion.li key={it.label} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: needle ? 0 : i * 0.04, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                            className="relative border-b border-border">
                            <button onClick={() => toggle(it.label)} aria-pressed={on}
                              className={`group grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 px-2 py-4 text-left transition-colors sm:px-3 ${on ? "bg-brand-teal/[0.06]" : "hover:bg-brand-raised/60"}`}>
                              <span className="hidden w-6 font-mono text-xs text-muted-foreground sm:block">{pad(g.items.indexOf(it) + 1)}</span>
                              <span className="grid min-w-0 gap-1 md:grid-cols-[240px_1fr] md:items-center md:gap-6">
                                <span className="flex items-center gap-2.5">
                                  <it.icon className={`h-4 w-4 flex-shrink-0 transition-colors ${on ? "text-brand-teal" : "text-muted-foreground group-hover:text-brand-teal"}`} />
                                  <span className={`text-sm font-bold ${on ? "text-brand-teal" : ""}`}>{it.label}</span>
                                </span>
                                <span className="text-xs leading-relaxed text-muted-foreground md:text-sm">{it.desc}</span>
                              </span>
                              <span className="flex items-center gap-2">
                                <span className="hidden text-[11px] font-bold uppercase tracking-wider text-muted-foreground xl:block">{on ? "Added" : "Need this"}</span>
                                <Tick on={on} />
                              </span>
                            </button>
                          </motion.li>
                        )
                      })}
                    </ul>
                  </div>
                ))}
                {needle && found === 0 && (
                  <p className="rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                    Nothing matches &ldquo;{q}&rdquo;. Ask us in the contact form below: it may be on the way.
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
            </div>

            <div className="mt-6 lg:hidden">{shortlist}</div>
          </div>
        </div>
      </div>
    </section>
  )
}
