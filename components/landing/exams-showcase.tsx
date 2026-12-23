"use client"

/**
 * Online exams showcase — the campus assessment suite.
 *
 * Everything mocked here mirrors a real shipped surface:
 *  - the exam room (section tabs, timer, question palette, camera/mic check)
 *  - the conductor's report (attendance, section averages, college PDF)
 *  - AI-scored essay and spoken English (content / organisation / language,
 *    fluency measured while speaking)
 *  - the company paper library (groups such as TCS, Infosys, Zoho…)
 *
 * Internal roles (exam managers, vendors, content creators) are deliberately
 * not mentioned: this page is for colleges and students.
 * Keep the copy honest: if an exam capability changes, change it here too.
 */

import { useEffect, useRef, useState } from "react"
import { motion, useInView } from "framer-motion"
import {
  ClipboardCheck, Clock, Camera, Mic, Code2, Brain, FileText, Download,
  Building2, Users, ShieldCheck, LineChart, PenLine, CheckCircle2, Sparkles,
} from "lucide-react"
import { FadeIn, TiltCard, Orb } from "./primitives"

// ─── Exam room mockup ──────────────────────────────────────────────────────────
function ExamRoom() {
  const ref = useRef(null)
  const inView = useInView(ref, { once: false, margin: "-80px" })
  const [secs, setSecs] = useState(24 * 60 + 37)

  useEffect(() => {
    if (!inView) return
    const t = setInterval(() => setSecs((s) => (s <= 1 ? 24 * 60 + 37 : s - 1)), 1000)
    return () => clearInterval(t)
  }, [inView])

  const mm = String(Math.floor(secs / 60)).padStart(2, "0")
  const ss = String(secs % 60).padStart(2, "0")

  const tabs = [
    { label: "Numerical", icon: Brain, active: false },
    { label: "Verbal",    icon: FileText, active: true },
    { label: "Reasoning", icon: Sparkles, active: false },
    { label: "Coding",    icon: Code2, active: false },
  ]
  // answered · marked for review · not visited — as the real palette shows them
  const palette = ["a","a","a","m","a","c","a","n","n","m","n","n","n","n","n","n","n","n","n","n"]
  const cell: Record<string, string> = {
    a: "bg-emerald-500/20 border-emerald-500/40 text-emerald-600 dark:text-emerald-400",
    m: "bg-amber-500/20 border-amber-500/40 text-amber-600 dark:text-amber-400",
    c: "bg-primary/25 border-primary text-primary",
    n: "bg-secondary/50 border-border text-muted-foreground",
  }

  return (
    <div ref={ref} className="relative h-full rounded-3xl border overflow-hidden"
      style={{ background: "linear-gradient(135deg,rgba(16,185,129,0.10) 0%,rgba(6,182,212,0.06) 100%)", borderColor: "rgba(16,185,129,0.35)" }}>
      <div className="relative z-10 p-5 sm:p-6 flex flex-col h-full gap-4">

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center flex-shrink-0">
            <ClipboardCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-base leading-tight">TCS NQT Style Mock</h3>
            <p className="text-xs text-muted-foreground">CSE · 3rd year · Section A</p>
          </div>
          <div className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary/60 border border-border font-mono">
            <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span className="text-xs font-bold tabular-nums">{mm}:{ss}</span>
          </div>
        </div>

        {/* Section tabs */}
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <span key={t.label}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[10px] font-semibold ${t.active
                ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-600 dark:text-emerald-400"
                : "bg-secondary/40 border-border text-muted-foreground"}`}>
              <t.icon className="w-3 h-3" />{t.label}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 flex-1">
          {/* Question */}
          <div className="rounded-2xl bg-secondary/40 border border-border p-3.5 space-y-2">
            <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Question 6 of 20</p>
            <p className="text-xs text-foreground/85 leading-relaxed">
              Choose the word closest in meaning to <span className="font-semibold">&ldquo;meticulous&rdquo;</span>.
            </p>
            {[{ t: "Careless", ok: false }, { t: "Thorough", ok: true }, { t: "Hasty", ok: false }, { t: "Generous", ok: false }].map((o, i) => (
              <motion.div key={o.t}
                animate={o.ok ? { boxShadow: ["0 0 0px rgba(99,102,241,0)", "0 0 12px rgba(99,102,241,0.4)", "0 0 0px rgba(99,102,241,0)"] } : {}}
                transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.2 }}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-semibold border ${o.ok
                  ? "bg-primary/10 border-primary/40 text-primary"
                  : "bg-background/40 border-border text-muted-foreground"}`}>
                <span className={`w-3 h-3 rounded-full border flex-shrink-0 ${o.ok ? "border-primary bg-primary" : "border-border"}`} />
                {o.t}
              </motion.div>
            ))}
          </div>

          {/* Palette */}
          <div className="rounded-2xl bg-secondary/30 border border-border p-3">
            <p className="text-[10px] font-bold text-muted-foreground mb-2">Questions</p>
            <div className="grid grid-cols-5 gap-1">
              {palette.map((k, i) => (
                <span key={i} className={`w-6 h-6 rounded-md border text-[9px] font-bold flex items-center justify-center ${cell[k]}`}>{i + 1}</span>
              ))}
            </div>
            <div className="mt-2.5 space-y-1 text-[9px] text-muted-foreground">
              <p><span className="inline-block w-2 h-2 rounded-sm bg-emerald-500/50 mr-1" />Answered</p>
              <p><span className="inline-block w-2 h-2 rounded-sm bg-amber-500/50 mr-1" />Marked for review</p>
            </div>
          </div>
        </div>

        {/* Device check strip */}
        <div className="flex flex-wrap items-center gap-2">
          {[{ icon: Camera, label: "Camera on" }, { icon: Mic, label: "Mic on" }, { icon: ShieldCheck, label: "Paste blocked" }].map((d) => (
            <span key={d.label} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              <d.icon className="w-3 h-3" />{d.label}
            </span>
          ))}
          <span className="text-[10px] text-muted-foreground ml-auto">Nothing is recorded or sent</span>
        </div>
      </div>
    </div>
  )
}

// ─── Report card ───────────────────────────────────────────────────────────────
function ReportCard() {
  const sections = [
    { label: "Numerical", val: 68, bar: "bg-cyan-400" },
    { label: "Verbal",    val: 74, bar: "bg-violet-400" },
    { label: "Reasoning", val: 61, bar: "bg-amber-400" },
    { label: "Coding",    val: 52, bar: "bg-emerald-400" },
  ]
  return (
    <TiltCard>
      <div className="glass-card rounded-3xl border border-cyan-500/30 p-5 h-full">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center">
            <LineChart className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-sm leading-tight">Report after the exam</h3>
            <p className="text-[11px] text-muted-foreground">Attendance · sections · summary</p>
          </div>
          <span className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-[10px] font-bold text-cyan-600 dark:text-cyan-400">
            <Download className="w-3 h-3" /> College PDF
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {[{ k: "Attended", v: "214 / 230" }, { k: "Average", v: "64%" }, { k: "Above 60%", v: "131" }].map((m) => (
            <div key={m.k} className="rounded-xl bg-secondary/40 border border-border px-2.5 py-2">
              <p className="text-[9px] text-muted-foreground">{m.k}</p>
              <p className="text-sm font-bold tabular-nums">{m.v}</p>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          {sections.map((s, i) => (
            <div key={s.label} className="flex items-center gap-3">
              <span className="text-[10px] text-foreground/70 w-16 flex-shrink-0">{s.label}</span>
              <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                <motion.div className={`h-full ${s.bar} rounded-full`}
                  initial={{ width: 0 }} whileInView={{ width: `${s.val}%` }} viewport={{ once: true }}
                  transition={{ duration: 1, delay: 0.1 + i * 0.1 }} />
              </div>
              <span className="text-[10px] font-bold text-muted-foreground w-8 text-right tabular-nums">{s.val}%</span>
            </div>
          ))}
        </div>
      </div>
    </TiltCard>
  )
}

// ─── AI-scored writing & speaking card ─────────────────────────────────────────
function AIScoredCard() {
  const crit = [
    { label: "Content",      val: 7, max: 10 },
    { label: "Organisation", val: 8, max: 10 },
    { label: "Language",     val: 6, max: 10 },
    { label: "Fluency",      val: 8, max: 10 },
  ]
  return (
    <TiltCard>
      <div className="glass-card rounded-3xl border border-violet-500/30 p-5 h-full">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center">
            <PenLine className="w-5 h-5 text-violet-600 dark:text-violet-400" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-sm leading-tight">AI-scored essay &amp; spoken English</h3>
            <p className="text-[11px] text-muted-foreground">Marked in seconds · staff can change any mark</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {crit.map((c) => (
            <div key={c.label} className="rounded-xl bg-secondary/40 border border-border px-3 py-2 flex items-center justify-between">
              <span className="text-[10px] text-foreground/75">{c.label}</span>
              <span className="text-xs font-bold text-violet-600 dark:text-violet-400 tabular-nums">{c.val}/{c.max}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground leading-relaxed">
          &ldquo;Clear opening and a good example. Join your second and third points, and check verb tenses.&rdquo;
        </p>
      </div>
    </TiltCard>
  )
}

const points = [
  { icon: Building2,   color: "text-amber-600 dark:text-amber-400",   bg: "bg-amber-500/10",   border: "border-amber-500/25",
    title: "Company-pattern papers",
    desc: "Ready papers in the style of TCS NQT, Infosys, Wipro, Accenture, Cognizant, Capgemini, HCLTech, Tech Mahindra, LTIMindtree and Zoho — or build your own." },
  { icon: Users,       color: "text-cyan-600 dark:text-cyan-400",    bg: "bg-cyan-500/10",    border: "border-cyan-500/25",
    title: "Assign by branch & section",
    desc: "Daily, weekly or grand tests for a whole college, one department or one section, with a start window and a fixed duration." },
  { icon: Code2,       color: "text-violet-600 dark:text-violet-400",  bg: "bg-violet-500/10",  border: "border-violet-500/25",
    title: "MCQ, coding, essay, speaking",
    desc: "Mix sections in one paper. Coding answers run against hidden test cases in Python, Java, C++ and JavaScript." },
  { icon: ShieldCheck, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/25",
    title: "Fair-exam controls",
    desc: "Shuffled questions and options, negative marks, tab-switch limits, blocked paste, and camera or mic that must stay on — each an on/off choice." },
  { icon: FileText,    color: "text-pink-600 dark:text-pink-400",    bg: "bg-pink-500/10",    border: "border-pink-500/25",
    title: "Reports for placement officers",
    desc: "Attendance, section-wise results and a written summary, with a PDF for the college and a progress report across exams." },
  { icon: CheckCircle2, color: "text-primary",    bg: "bg-primary/10",     border: "border-primary/25",
    title: "Clear for students",
    desc: "Rules and retake terms are shown and agreed before the start. After the exam, a full review and a personal AI study note." },
]

export function ExamsShowcase() {
  return (
    <section id="exams" className="scroll-mt-20 py-20 sm:py-28 px-4 sm:px-6 relative overflow-hidden">
      <Orb className="w-[550px] h-[550px] bg-emerald-500/8 -right-40 top-1/4" />
      <Orb className="w-[450px] h-[450px] bg-cyan-500/8 -left-32 bottom-0" />

      <div className="max-w-7xl mx-auto relative z-10">

        {/* Header */}
        <FadeIn className="text-center mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs sm:text-sm mb-5 font-semibold uppercase tracking-wide">
            <ClipboardCheck className="w-3.5 h-3.5" /> Online Exams
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold font-serif mb-4 leading-tight">
            Run the placement test
            <br />
            <span className="gradient-text">before the company does.</span>
          </h2>
          <p className="text-muted-foreground text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Conduct company-pattern mock exams on campus — MCQ, coding, essay and spoken English in
            one paper — and get a report the same day.
          </p>
        </FadeIn>

        {/* Flagship */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-stretch">
          <FadeIn delay={0.05}>
            <TiltCard><ExamRoom /></TiltCard>
          </FadeIn>
          <div className="flex flex-col gap-4 sm:gap-5">
            <FadeIn delay={0.12}><ReportCard /></FadeIn>
            <FadeIn delay={0.18}><AIScoredCard /></FadeIn>
          </div>
        </div>

        {/* Points */}
        <div className="mt-10 sm:mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {points.map((p, i) => (
            <FadeIn key={p.title} delay={Math.min(i * 0.06, 0.3)}>
              <motion.div whileHover={{ y: -5 }} transition={{ type: "spring", stiffness: 280 }}
                className={`glass-card rounded-2xl p-5 border ${p.border} h-full`}>
                <div className={`w-10 h-10 rounded-2xl ${p.bg} border ${p.border} flex items-center justify-center mb-3.5`}>
                  <p.icon className={`w-5 h-5 ${p.color}`} />
                </div>
                <h4 className={`text-sm font-bold mb-2 ${p.color}`}>{p.title}</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">{p.desc}</p>
              </motion.div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  )
}
