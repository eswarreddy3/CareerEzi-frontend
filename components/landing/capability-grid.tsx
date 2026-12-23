"use client"

/**
 * The full shipped inventory, grouped by who uses it.
 *
 * The sections above sell the headline features; this section is the completeness proof — every surface that actually exists in the
 * app, so an evaluating college can tick boxes instead of guessing. Every entry
 * here maps to a real route.
 */

import { useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  GraduationCap, Building2, ShieldCheck,
  FileText, Terminal, Briefcase, Trophy, Award, UserSquare2,
  ClipboardCheck, CalendarCheck, BarChart3, Users, Bell, MessageSquare,
  Layers, Code2, Globe2, KeyRound,
  BookOpen, Brain, ScrollText, Building, LineChart, QrCode, IdCard, ListChecks, Search,
  Library, Mic,
} from "lucide-react"

type Item = { icon: React.ElementType; label: string; desc: string }

const groups: {
  key: string
  icon: React.ElementType
  title: string
  subtitle: string
  accent: string   // text colour
  bg: string       // icon chip bg
  border: string   // card + chip border
  glow: string     // gradient background
  items: Item[]
}[] = [
  {
    key: "learn",
    icon: GraduationCap,
    title: "Learn & Practice",
    subtitle: "The daily loop students actually live in",
    accent: "text-primary",
    bg: "bg-primary/10",
    border: "border-primary/25",
    glow: "linear-gradient(160deg,rgba(99,102,241,0.08) 0%,transparent 70%)",
    items: [
      { icon: BookOpen,       label: "Course library & lessons", desc: "50+ courses — levels, lessons with diagrams, quizzes and points per completion." },
      { icon: Brain,          label: "MCQ & aptitude practice",  desc: "Per-lesson question banks with instant explanations." },
      { icon: ClipboardCheck, label: "Timed assignments",        desc: "Level-based tests, auto-scored, with full question review." },
      { icon: Mic,            label: "Online exams",             desc: "Company-pattern mock exams with MCQ, coding, essay and spoken English — rules agreed up front, full answer review and an AI study note after." },
      { icon: Code2,          label: "Coding problems",          desc: "Real test cases in an in-browser Monaco editor." },
      { icon: Terminal,       label: "Code Lab playground",      desc: "Free-form multi-language scratchpad with live output." },
      { icon: Globe2,         label: "Domain programs",          desc: "Roadmaps for Agentic AI, Gen AI, Data Science, Full Stack (MERN), Data Analysis, FDE, Professional Skills and more." },
      { icon: Trophy,         label: "Leaderboard & streaks",    desc: "Podium rankings, daily streaks, XP, coins, gems, shields." },
    ],
  },
  {
    key: "hired",
    icon: Briefcase,
    title: "Get Hired",
    subtitle: "The half that turns practice into an offer",
    accent: "text-cyan-600 dark:text-cyan-400",
    bg: "bg-cyan-500/10",
    border: "border-cyan-500/25",
    glow: "linear-gradient(160deg,rgba(6,182,212,0.08) 0%,transparent 70%)",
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
    accent: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/25",
    glow: "linear-gradient(160deg,rgba(52,211,153,0.08) 0%,transparent 70%)",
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
    accent: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/25",
    glow: "linear-gradient(160deg,rgba(245,158,11,0.08) 0%,transparent 70%)",
    items: [
      { icon: Award,       label: "Verified certificates",   desc: "Course and domain certificates issued as downloadable PDFs." },
      { icon: QrCode,      label: "Public verification",     desc: "Every certificate carries a UID any recruiter can check — no login." },
      { icon: UserSquare2, label: "Public portfolio",         desc: "A shareable profile page with certificates linked for verification." },
      { icon: Layers,      label: "Course authoring",         desc: "Build courses, levels, and lessons from the admin UI — no deploys." },
      { icon: Briefcase,   label: "Job & feedback console",   desc: "Post openings platform-wide and read student feedback in one place." },
    ],
  },
]

const CHIPS = [
  { key: "all", label: "Everything" },
  { key: "learn", label: "Learn & practice" },
  { key: "hired", label: "Get hired" },
  { key: "colleges", label: "For colleges" },
  { key: "platform", label: "Credentials" },
]

export function CapabilityGrid() {
  const [chip, setChip] = useState("all")
  const [q, setQ] = useState("")
  const [all, setAll] = useState(false)
  const total = groups.reduce((n, g) => n + g.items.length, 0)
  const needle = q.trim().toLowerCase()
  const shown = groups
    .filter((g) => chip === "all" || g.key === chip)
    .flatMap((g) => g.items.map((it) => ({ ...it, group: g })))
    .filter((it) => !needle || `${it.label} ${it.desc}`.toLowerCase().includes(needle))
  const PREVIEW = 9
  const collapsed = !all && chip === "all" && !needle && shown.length > PREVIEW
  const visible = collapsed ? shown.slice(0, PREVIEW) : shown

  return (
    <section id="capabilities" className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 grid gap-6 lg:grid-cols-2 lg:items-end">
          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-brand-teal">Shipped, not roadmap</p>
            <h2 className="font-serif text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
              {total} capabilities.<br /><span className="text-muted-foreground">All of them live today.</span>
            </h2>
          </div>
          <p className="max-w-md text-base leading-relaxed text-muted-foreground lg:justify-self-end">
            The complete list. Search it or filter by who uses it — tick boxes instead of sitting through a demo.
          </p>
        </div>

        {/* Controls */}
        <div className="mb-8 flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="flex flex-1 items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-3 focus-within:border-brand-teal">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: exam, resume, PDF, leaderboard…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
            {q && <button onClick={() => setQ("")} className="text-xs font-bold text-muted-foreground hover:text-foreground">Clear</button>}
          </label>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
            {CHIPS.map((c) => (
              <button key={c.key} onClick={() => setChip(c.key)}
                className={`relative flex-shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${chip === c.key ? "text-background" : "text-soft-foreground hover:text-foreground"}`}>
                {chip === c.key && <motion.span layoutId="cap-chip" className="absolute inset-0 rounded-full bg-brand-teal" transition={{ type: "spring", stiffness: 450, damping: 35 }} />}
                <span className="relative">{c.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Items */}
        <motion.ul layout className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {visible.map((it) => (
              <motion.li key={it.label} layout
                initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.25 }}
                className="flex gap-3.5 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-brand-teal/50">
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-brand-raised text-brand-teal">
                  <it.icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold">{it.label}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{it.desc}</p>
                  <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">{it.group.title}</p>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
        {collapsed && (
          <div className="mt-6 text-center">
            <button onClick={() => setAll(true)}
              className="rounded-xl border border-border px-6 py-3 text-sm font-bold transition-colors hover:border-brand-teal hover:text-brand-teal">
              Show all {total} capabilities
            </button>
          </div>
        )}
        {shown.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            Nothing matches &ldquo;{q}&rdquo;. Ask us in the contact form below — it may be on the way.
          </p>
        )}
      </div>
    </section>
  )
}
