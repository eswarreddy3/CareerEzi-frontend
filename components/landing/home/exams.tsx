"use client"

/**
 * Online exams — a mini exam the visitor can actually take.
 * Start → 3 questions (one per section) against a 60-second ring → report
 * with section results and a short study note, like the real result page.
 * Motion: the countdown ring and the question palette. While on screen it
 * takes itself (start, answer, submit, report, again) until the visitor clicks.
 *
 * Mirrors real exam features; never mention internal roles (vendors, exam
 * managers, content creators) here.
 */

import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  Building2, Users, Code2, ShieldCheck, FileText, CheckCircle2, Play, RotateCcw, Camera, Mic, Sparkles,
} from "lucide-react"
import { Eyebrow, SectionTitle, useAutoPlay } from "./parts"

const QS = [
  { sec: "Numerical", q: "A shirt costs ₹800 after a 20% discount. What was the original price?", opts: ["₹960", "₹1,000", "₹1,040", "₹900"], a: 1 },
  { sec: "Verbal",    q: "Pick the correctly spelt word.", opts: ["Accomodate", "Acommodate", "Accommodate", "Acomodate"], a: 2 },
  { sec: "Reasoning", q: "2, 6, 12, 20, 30, … What comes next?", opts: ["40", "42", "44", "36"], a: 1 },
]
const LIMIT = 60
const AUTO_PICKS = [1, 0, 1] // the self-playing demo gets verbal wrong

const POINTS = [
  { icon: Building2,   t: "Company-pattern papers", d: "Ready papers in the style of TCS NQT, Infosys, Wipro, Accenture, Cognizant, Capgemini, HCLTech, Tech Mahindra, LTIMindtree and Zoho — or build your own." },
  { icon: Users,       t: "Assign by branch & section", d: "Daily, weekly or grand tests with a start window and a fixed duration." },
  { icon: Code2,       t: "MCQ, coding, essay, speaking", d: "Coding runs on hidden test cases; essays and spoken English are marked by AI, and staff can change any mark." },
  { icon: ShieldCheck, t: "Fair-exam controls", d: "Shuffling, negative marks, tab-switch limits, blocked paste, camera or mic that must stay on. Nothing is recorded." },
  { icon: FileText,    t: "Reports the same day", d: "Section-wise results, attendance and a written summary, with a PDF for the placement officer." },
]

function MiniExam() {
  const [phase, setPhase] = useState<"start" | "run" | "done">("start")
  const [cur, setCur] = useState(0)
  const [ans, setAns] = useState<(number | null)[]>([null, null, null])
  const [left, setLeft] = useState(LIMIT)

  useEffect(() => {
    if (phase !== "run") return
    if (left <= 0) { setPhase("done"); return }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(t)
  }, [phase, left])

  const start = () => { setAns([null, null, null]); setCur(0); setLeft(LIMIT); setPhase("run") }

  // Self-play: agree, answer (one wrong, so the study note has something to say), submit, show the report, again.
  const auto = useAutoPlay<HTMLDivElement>()
  useEffect(() => {
    if (!auto.active) return
    let t: ReturnType<typeof setTimeout>
    if (phase === "start") t = setTimeout(start, 2200)
    else if (phase === "done") t = setTimeout(() => setPhase("start"), 6500)
    else if (ans[cur] === null) t = setTimeout(() => setAns((a) => a.map((x, i) => (i === cur ? AUTO_PICKS[cur] : x))), 1300)
    else t = setTimeout(() => (cur < QS.length - 1 ? setCur(cur + 1) : setPhase("done")), 900)
    return () => clearTimeout(t)
  }, [auto.active, phase, cur, ans])
  const score = ans.filter((a, i) => a === QS[i].a).length
  const R = 22, C = 2 * Math.PI * R

  return (
    <div ref={auto.ref} {...auto.bind} className="relative overflow-hidden rounded-3xl border border-border bg-card">
      {/* header */}
      <div className="flex items-center gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-brand-teal">Try a mock</p>
          <p className="truncate font-serif text-lg font-bold">Placement Aptitude · Mini</p>
        </div>
        {phase === "run" && (
          <div className="relative ml-auto h-14 w-14">
            <svg viewBox="0 0 50 50" className="h-14 w-14 -rotate-90">
              <circle cx="25" cy="25" r={R} fill="none" stroke="var(--border)" strokeWidth="4" />
              <motion.circle cx="25" cy="25" r={R} fill="none" strokeWidth="4" strokeLinecap="round"
                stroke={left <= 10 ? "var(--brand-orange)" : "var(--brand-teal)"} strokeDasharray={C}
                animate={{ strokeDashoffset: C * (1 - left / LIMIT) }} transition={{ duration: 1, ease: "linear" }} />
            </svg>
            <span className={`absolute inset-0 flex items-center justify-center font-mono text-sm font-bold ${left <= 10 ? "text-brand-orange" : ""}`}>{left}</span>
          </div>
        )}
      </div>

      <div className="min-h-[360px] p-5 sm:p-6">
        <AnimatePresence mode="wait">
          {phase === "start" && (
            <motion.div key="start" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex h-full flex-col">
              <p className="mb-4 text-sm text-soft-foreground">Before a real exam, students read the rules and agree to them. Here are this one&rsquo;s:</p>
              <ul className="mb-6 space-y-2 text-sm">
                {["3 questions — numerical, verbal, reasoning", "60 seconds in all; it submits itself at zero", "No negative marks"].map((r) => (
                  <li key={r} className="flex items-center gap-2.5"><CheckCircle2 className="h-4 w-4 text-brand-teal" />{r}</li>
                ))}
              </ul>
              <div className="mb-6 flex flex-wrap gap-2 text-[11px] font-semibold text-muted-foreground">
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-raised px-2.5 py-1"><Camera className="h-3 w-3" /> Camera: off for this mock</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-raised px-2.5 py-1"><Mic className="h-3 w-3" /> Mic: off</span>
              </div>
              <button onClick={start} className="inline-flex w-fit items-center gap-2 rounded-xl bg-brand-orange px-6 py-3 text-sm font-bold text-background transition-transform hover:-translate-y-0.5">
                <Play className="h-4 w-4" /> I agree — start
              </button>
            </motion.div>
          )}

          {phase === "run" && (
            <motion.div key={`q${cur}`} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }}>
              {/* palette */}
              <div className="mb-5 flex items-center gap-2">
                {QS.map((q, i) => (
                  <button key={i} onClick={() => setCur(i)}
                    className={`h-8 rounded-lg px-3 text-xs font-bold transition-colors ${i === cur ? "bg-foreground text-background" : ans[i] !== null ? "bg-brand-teal/20 text-brand-teal" : "bg-brand-raised text-muted-foreground"}`}>
                    {q.sec}
                  </button>
                ))}
              </div>
              <p className="mb-5 text-base font-semibold leading-snug">{QS[cur].q}</p>
              <div className="space-y-2">
                {QS[cur].opts.map((o, k) => (
                  <button key={o} onClick={() => setAns((a) => a.map((x, i) => (i === cur ? k : x)))}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${ans[cur] === k ? "border-brand-teal bg-brand-teal/10" : "border-border bg-brand-raised hover:border-soft-foreground"}`}>
                    <span className={`h-4 w-4 rounded-full border-2 ${ans[cur] === k ? "border-brand-teal bg-brand-teal" : "border-muted-foreground"}`} />
                    {o}
                  </button>
                ))}
              </div>
              <div className="mt-5 flex justify-between">
                <button disabled={cur === 0} onClick={() => setCur((c) => c - 1)} className="text-sm font-semibold text-muted-foreground disabled:opacity-30">← Previous</button>
                {cur < QS.length - 1
                  ? <button onClick={() => setCur((c) => c + 1)} className="rounded-lg bg-brand-raised px-4 py-2 text-sm font-bold">Next →</button>
                  : <button onClick={() => setPhase("done")} className="rounded-lg bg-brand-orange px-4 py-2 text-sm font-bold text-background">Submit</button>}
              </div>
            </motion.div>
          )}

          {phase === "done" && (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
              <div className="mb-5 flex items-end gap-3">
                <span className="font-serif text-6xl font-bold leading-none">{Math.round((score / QS.length) * 100)}%</span>
                <span className={`mb-1 rounded-full px-3 py-1 text-xs font-bold ${score >= 2 ? "bg-brand-teal text-background" : "bg-brand-orange text-background"}`}>{score >= 2 ? "Passed" : "Not passed"}</span>
              </div>
              <div className="mb-5 space-y-2">
                {QS.map((q, i) => {
                  const ok = ans[i] === q.a
                  return (
                    <div key={q.sec} className="flex items-center gap-3 text-sm">
                      <span className="w-24 text-soft-foreground">{q.sec}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-brand-raised">
                        <motion.div className={`h-full rounded-full ${ok ? "bg-brand-teal" : "bg-brand-orange"}`} initial={{ width: 0 }} animate={{ width: ok ? "100%" : "8%" }} transition={{ delay: 0.2 + i * 0.15 }} />
                      </div>
                      <span className="w-14 text-right text-xs font-bold">{ok ? "Right" : ans[i] === null ? "Skipped" : "Wrong"}</span>
                    </div>
                  )
                })}
              </div>
              <div className="mb-5 rounded-xl bg-brand-raised p-4 text-sm">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-gold"><Sparkles className="h-3.5 w-3.5" /> Study note</p>
                <p className="text-soft-foreground">
                  {score === 3 ? "Clean sweep. Next, try a full-length paper with a coding section." :
                    `Revise ${QS.filter((q, i) => ans[i] !== q.a).map((q) => q.sec.toLowerCase()).join(" and ")} — in the app, the note links straight to practice for those topics.`}
                </p>
              </div>
              <button onClick={start} className="inline-flex items-center gap-2 text-sm font-bold text-brand-teal"><RotateCcw className="h-4 w-4" /> Take it again</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export function HomeExams() {
  return (
    <section id="exams" className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
        <div>
          <Eyebrow tone="teal">Online exams</Eyebrow>
          <SectionTitle>
            Run the placement test<br />
            <span className="text-brand-orange">before the company does.</span>
          </SectionTitle>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
            Conduct company-pattern mock exams on campus — MCQ, coding, essay and spoken English in one paper — and get the report the same day.
          </p>
          <ul className="mt-9 divide-y divide-border border-y border-border">
            {POINTS.map((p, i) => (
              <motion.li key={p.t} className="flex gap-4 py-4"
                initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ delay: i * 0.07 }}>
                <p.icon className="mt-0.5 h-5 w-5 flex-shrink-0 text-brand-teal" />
                <div>
                  <p className="text-sm font-bold">{p.t}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{p.d}</p>
                </div>
              </motion.li>
            ))}
          </ul>
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <MiniExam />
        </div>
      </div>
    </section>
  )
}
