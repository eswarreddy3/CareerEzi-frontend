"use client"

/**
 * "Try the platform" — replaces the old bento grid of glossy cards.
 *
 * Interaction: tabs on the left, a live panel on the right. Every panel can be
 * used, not just watched: pick a domain, answer a question, run code, pick a
 * company, apply to a job. Motion here is a sideways panel swap with a shared
 * active-tab indicator (layoutId) — different from the hero's vertical swap.
 * While on screen it plays itself: tabs rotate (a bar shows the time left) and
 * each panel demos its own action. A click hands control to the visitor.
 *
 * Course names are real course titles (content/courses). Keep them true.
 */

import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  BookOpen, Brain, Code2, Building2, Briefcase, Check, X, Play, RotateCcw, ArrowRight,
} from "lucide-react"
import { useAutoPlay, useTick } from "./parts"

type PanelProps = { auto: boolean }

// ─── Courses ──────────────────────────────────────────────────────────────────
const DOMAINS: { name: string; courses: string[] }[] = [
  { name: "Agentic AI", courses: ["LLM Foundations", "Agentic AI Fundamentals", "Tools & Function Calling", "Reasoning & Planning", "Memory, Context & State", "RAG & Knowledge Agents", "Workflows with LangGraph", "Multi-Agent Systems"] },
  { name: "Gen AI", courses: ["Gen AI Fundamentals", "LLMs & Transformers", "Prompt Engineering", "Embeddings, Vector DBs & RAG", "Fine-tuning LLMs", "LLM Application Development", "Multimodal Gen AI"] },
  { name: "Data Science", courses: ["Python for AI", "NumPy", "Pandas", "Statistics", "Exploratory Data Analysis"] },
  { name: "Full Stack (MERN)", courses: ["HTML", "CSS", "JavaScript 1", "JavaScript 2"] },
  { name: "Data Analysis", courses: ["Excel", "SQL for All", "Pandas", "Statistics", "Power BI"] },
  { name: "FDE", courses: [] },
  { name: "Professional Skills", courses: ["Professional Communication", "Business English & Writing", "Public Speaking & GD", "Interview & Corporate Readiness", "Resume, LinkedIn & Career Planning", "Leadership & Teamwork"] },
]

function CoursesPanel({ auto }: PanelProps) {
  const [d, setD] = useState(0)
  useTick(auto, 2200, () => setD((x) => (x + 1) % DOMAINS.length))
  const dom = DOMAINS[d]
  return (
    <div>
      <p className="mb-3 text-xs font-bold uppercase tracking-widest text-muted-foreground">Pick a career track</p>
      <div className="flex flex-wrap gap-2">
        {DOMAINS.map((x, i) => (
          <button key={x.name} onClick={() => setD(i)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${i === d ? "bg-brand-teal text-background" : "bg-brand-raised text-soft-foreground hover:text-foreground"}`}>
            {x.name}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.ol key={dom.name} className="mt-6 grid gap-2 sm:grid-cols-2"
          initial="hide" animate="show" exit="hide"
          variants={{ show: { transition: { staggerChildren: 0.05 } }, hide: {} }}>
          {dom.courses.length === 0 ? (
            <motion.li variants={{ hide: { opacity: 0 }, show: { opacity: 1 } }}
              className="sm:col-span-2 rounded-xl border border-dashed border-border px-4 py-6 text-sm text-soft-foreground">
              Forward Deployed Engineer — a track for engineers who build and ship AI solutions with clients. The full roadmap is inside the app.
            </motion.li>
          ) : dom.courses.map((c, i) => (
            <motion.li key={c} variants={{ hide: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
              className="flex items-center gap-3 rounded-xl bg-brand-raised px-3.5 py-2.5">
              <span className="font-mono text-xs font-bold text-brand-orange">{String(i + 1).padStart(2, "0")}</span>
              <span className="text-sm">{c}</span>
            </motion.li>
          ))}
        </motion.ol>
      </AnimatePresence>
      <p className="mt-5 text-sm text-muted-foreground">
        50+ courses in all — lessons with diagrams, quizzes and points, and a certificate for each course and domain.
      </p>
    </div>
  )
}

// ─── MCQ ──────────────────────────────────────────────────────────────────────
const QUESTIONS = [
  { q: "A train 120 m long passes a pole in 6 seconds. What is its speed?", opts: ["60 km/h", "72 km/h", "80 km/h", "90 km/h"], a: 1,
    why: "120 m ÷ 6 s = 20 m/s, and 20 × 18/5 = 72 km/h." },
  { q: "What is the time complexity of binary search on a sorted array?", opts: ["O(n)", "O(n log n)", "O(log n)", "O(1)"], a: 2,
    why: "Each step halves the search space, so it takes about log₂ n steps." },
  { q: "Choose the word closest in meaning to “meticulous”.", opts: ["Careless", "Thorough", "Hasty", "Generous"], a: 1,
    why: "Meticulous means showing great attention to detail — thorough." },
]

function McqPanel({ auto }: PanelProps) {
  const [i, setI] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const q = QUESTIONS[i]
  const answered = pick !== null
  const choose = (k: number) => {
    if (answered) return
    setPick(k)
    if (k === q.a) setScore((s) => s + 1)
  }
  const next = () => { setPick(null); setI((x) => (x + 1) % QUESTIONS.length); if (i === QUESTIONS.length - 1) setScore(0) }
  useEffect(() => {
    if (!auto) return
    const t = setTimeout(pick === null ? () => choose(q.a) : next, pick === null ? 1500 : 3000)
    return () => clearTimeout(t)
  }, [auto, i, pick]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div>
      <div className="mb-4 flex items-center justify-between text-xs font-bold uppercase tracking-widest text-muted-foreground">
        <span>Question {i + 1} of {QUESTIONS.length}</span>
        <span className="text-brand-teal">Score {score}</span>
      </div>
      <p className="text-lg font-semibold leading-snug">{q.q}</p>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        {q.opts.map((o, k) => {
          const right = answered && k === q.a
          const wrong = answered && k === pick && k !== q.a
          return (
            <motion.button key={o} onClick={() => choose(k)} whileTap={!answered ? { scale: 0.97 } : {}}
              animate={wrong ? { x: [0, -6, 6, -4, 4, 0] } : {}} transition={{ duration: 0.35 }}
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors
                ${right ? "border-brand-teal bg-brand-teal/15 text-foreground" : wrong ? "border-brand-orange bg-brand-orange/15" : "border-border bg-brand-raised hover:border-soft-foreground"}
                ${answered && !right && !wrong ? "opacity-50" : ""}`}>
              <span className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${right ? "bg-brand-teal text-background" : wrong ? "bg-brand-orange text-background" : "bg-background text-muted-foreground"}`}>
                {right ? <Check className="h-3.5 w-3.5" /> : wrong ? <X className="h-3.5 w-3.5" /> : "ABCD"[k]}
              </span>
              {o}
            </motion.button>
          )
        })}
      </div>
      <AnimatePresence>
        {answered && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-brand-raised px-4 py-3">
              <p className="flex-1 text-sm text-soft-foreground"><span className="font-bold text-foreground">{pick === q.a ? "Correct. " : "Not quite. "}</span>{q.why}</p>
              <button onClick={next} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-orange px-3.5 py-2 text-xs font-bold text-background">
                {i === QUESTIONS.length - 1 ? <>Start again <RotateCcw className="h-3.5 w-3.5" /></> : <>Next <ArrowRight className="h-3.5 w-3.5" /></>}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <p className="mt-5 text-sm text-muted-foreground">15,000+ aptitude, reasoning and CS questions, with an explanation after every answer.</p>
    </div>
  )
}

// ─── Code ─────────────────────────────────────────────────────────────────────
const TESTS = [
  { input: "s = \"racecar\"", out: "True" },
  { input: "s = \"placement\"", out: "False" },
  { input: "s = \"A man a plan\"", out: "False" },
]

function CodePanel({ auto }: PanelProps) {
  const [run, setRun] = useState(0) // 0 = not run; increments restart the animation
  useEffect(() => {
    if (!auto || run > 0) return
    const t = setTimeout(() => setRun(1), 900)
    return () => clearTimeout(t)
  }, [auto, run])
  return (
    <div>
      <div className="brand-code overflow-hidden rounded-2xl border border-border bg-[#070B17]">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <div className="flex gap-1.5 text-[11px] font-mono">
            {["Python", "Java", "C++", "JavaScript"].map((l, i) => (
              <span key={l} className={`rounded px-2 py-0.5 ${i === 0 ? "bg-brand-raised text-foreground" : "text-muted-foreground"}`}>{l}</span>
            ))}
          </div>
          <button onClick={() => setRun((r) => r + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-teal px-3 py-1.5 text-xs font-bold text-background transition-transform hover:-translate-y-0.5">
            <Play className="h-3 w-3" /> Run
          </button>
        </div>
        <pre className="px-4 py-4 font-mono text-[13px] leading-[1.8] text-soft-foreground">
<span className="text-brand-orange">def</span> <span className="text-brand-teal">is_palindrome</span>(s: str) -&gt; bool:{"\n"}
{"    "}s = s.lower(){"\n"}
{"    "}<span className="text-brand-orange">return</span> s == s[::-1]
        </pre>
      </div>
      <div className="mt-4 min-h-[120px] space-y-2">
        {run === 0 ? (
          <p className="pt-6 text-center text-sm text-muted-foreground">Press <span className="font-bold text-brand-teal">Run</span> to test the code against the cases.</p>
        ) : TESTS.map((t, i) => (
          <motion.div key={`${run}-${i}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.35 }}
            className="flex items-center gap-3 rounded-xl bg-brand-raised px-4 py-2.5 text-sm">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-teal text-background"><Check className="h-3 w-3" /></span>
            <span className="font-mono text-xs text-muted-foreground">{t.input}</span>
            <span className="ml-auto font-mono text-xs">→ {t.out}</span>
          </motion.div>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">A VS Code–style editor in the browser, real test cases, and a free Code Lab for open practice.</p>
    </div>
  )
}

// ─── Company prep ─────────────────────────────────────────────────────────────
const COMPANIES = [
  { name: "TCS",       rounds: ["Foundation: numerical, verbal, reasoning", "Advanced: quant and coding", "Technical interview", "HR interview"] },
  { name: "Infosys",   rounds: ["Aptitude and logical reasoning", "Verbal ability", "Pseudocode and puzzles", "Technical + HR interview"] },
  { name: "Wipro",     rounds: ["Aptitude and verbal", "Written communication (essay)", "Coding", "Technical + HR interview"] },
  { name: "Accenture", rounds: ["Cognitive and technical assessment", "Coding", "Communication assessment", "Interview"] },
  { name: "Zoho",      rounds: ["Written aptitude and C output", "Basic programming", "Advanced programming", "Technical + HR rounds"] },
]

function CompanyPanel({ auto }: PanelProps) {
  const [c, setC] = useState(0)
  useTick(auto, 1800, () => setC((x) => (x + 1) % COMPANIES.length))
  const co = COMPANIES[c]
  return (
    <div>
      <p className="mb-3 text-xs font-bold uppercase tracking-widest text-muted-foreground">Pick a company</p>
      <div className="flex flex-wrap gap-2">
        {COMPANIES.map((x, i) => (
          <button key={x.name} onClick={() => setC(i)}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition-colors ${i === c ? "bg-brand-gold text-background" : "bg-brand-raised text-soft-foreground hover:text-foreground"}`}>
            {x.name}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={co.name} className="relative mt-6 pl-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.span className="absolute left-[9px] top-2 bottom-2 w-0.5 origin-top bg-border"
            initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.5 }} />
          {co.rounds.map((r, i) => (
            <motion.div key={r} className="relative pb-4 last:pb-0"
              initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.1 }}>
              <span className="absolute -left-6 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-gold text-[10px] font-black text-background">{i + 1}</span>
              <p className="text-sm font-semibold">{r}</p>
            </motion.div>
          ))}
        </motion.div>
      </AnimatePresence>
      <p className="mt-5 text-sm text-muted-foreground">Round-by-round guides for 120+ companies, plus mock exams in the same pattern.</p>
    </div>
  )
}

// ─── Jobs & resume ────────────────────────────────────────────────────────────
const JOBS = [
  { role: "Graduate Engineer Trainee", co: "Product startup · Chennai", tag: "Eligible", ok: true },
  { role: "Data Analyst Intern", co: "Analytics firm · Remote", tag: "Eligible", ok: true },
  { role: "Software Developer", co: "IT services · Bengaluru", tag: "CGPA 7.5+ needed", ok: false },
]

function JobsPanel({ auto }: PanelProps) {
  const [applied, setApplied] = useState<Record<number, boolean>>({})
  useTick(auto, 1400, () => setApplied((a) => {
    const k = JOBS.findIndex((j, i) => j.ok && !a[i])
    return k === -1 ? a : { ...a, [k]: true }
  }))
  const score = 82
  return (
    <div className="grid gap-5 sm:grid-cols-[150px_1fr]">
      <div className="flex flex-col items-center justify-center rounded-2xl bg-brand-raised p-4">
        <div className="relative h-24 w-24">
        <svg viewBox="0 0 100 100" className="h-24 w-24 -rotate-90">
          <circle cx="50" cy="50" r="42" fill="none" stroke="var(--border)" strokeWidth="9" />
          <motion.circle cx="50" cy="50" r="42" fill="none" stroke="var(--brand-teal)" strokeWidth="9" strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 42} initial={{ strokeDashoffset: 2 * Math.PI * 42 }}
            animate={{ strokeDashoffset: 2 * Math.PI * 42 * (1 - score / 100) }} transition={{ duration: 1.2, ease: "easeOut" }} />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-serif text-2xl font-bold">{score}</span>
        </div>
        <p className="mt-2 text-center text-xs text-muted-foreground">ATS score of your resume</p>
      </div>
      <div className="space-y-2">
        {JOBS.map((j, i) => (
          <div key={j.role} className="flex items-center gap-3 rounded-xl bg-brand-raised px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{j.role}</p>
              <p className="truncate text-xs text-muted-foreground">{j.co}</p>
            </div>
            <span className={`hidden rounded-full px-2.5 py-0.5 text-[11px] font-bold sm:inline ${j.ok ? "bg-brand-teal/15 text-brand-teal" : "bg-brand-orange/15 text-brand-orange"}`}>{j.tag}</span>
            <button disabled={!j.ok} onClick={() => setApplied((a) => ({ ...a, [i]: !a[i] }))}
              className={`w-[84px] rounded-lg px-3 py-1.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40
                ${applied[i] ? "bg-brand-teal text-background" : "border border-border hover:border-brand-teal hover:text-brand-teal"}`}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={applied[i] ? "y" : "n"} className="inline-flex items-center gap-1"
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }}>
                  {applied[i] ? <><Check className="h-3 w-3" /> Applied</> : "Apply"}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        ))}
        <p className="pt-2 text-sm text-muted-foreground">Every job checks eligibility first, and each application is tracked from applied to offer.</p>
      </div>
    </div>
  )
}

// ─── Section ──────────────────────────────────────────────────────────────────
const TABS = [
  { key: "learn",   icon: BookOpen,  title: "Courses & domains", desc: "50+ courses in career tracks",  Panel: CoursesPanel, ms: 9000 },
  { key: "mcq",     icon: Brain,     title: "MCQ practice",      desc: "Answer a question now",          Panel: McqPanel,     ms: 9500 },
  { key: "code",    icon: Code2,     title: "Coding IDE",        desc: "Run code against test cases",    Panel: CodePanel,    ms: 6000 },
  { key: "company", icon: Building2, title: "Company prep",      desc: "Rounds for each company",        Panel: CompanyPanel, ms: 9000 },
  { key: "jobs",    icon: Briefcase, title: "Jobs & resume",     desc: "Eligibility, ATS, tracking",     Panel: JobsPanel,    ms: 6000 },
]

export function FeatureTabs() {
  const [t, setT] = useState(0)
  const tab = TABS[t]
  const auto = useAutoPlay<HTMLElement>(0.25)
  useEffect(() => {
    if (!auto.active) return
    const id = setTimeout(() => setT((x) => (x + 1) % TABS.length), TABS[t].ms)
    return () => clearTimeout(id)
  }, [t, auto.active])
  return (
    <section ref={auto.ref} {...auto.bind} id="features" className="scroll-mt-20 border-y border-border bg-card/40 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="mb-12 grid gap-6 lg:grid-cols-2 lg:items-end">
          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-brand-orange">Try the platform</p>
            <h2 className="font-serif text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
              Don&rsquo;t read about it.<br />
              <span className="text-brand-teal">Click around.</span>
            </h2>
          </div>
          <p className="max-w-md text-base leading-relaxed text-muted-foreground lg:justify-self-end">
            Everything a student uses on the way to an offer, in one place. Each tab below works the way it does inside the app.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          {/* Tabs */}
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
            {TABS.map((x, i) => {
              const active = i === t
              return (
                <button key={x.key} onClick={() => setT(i)}
                  className={`relative flex flex-shrink-0 items-center gap-3 rounded-2xl px-4 py-3 text-left transition-colors lg:py-4 ${active ? "" : "hover:bg-brand-raised/60"}`}>
                  {active && (
                    <motion.span layoutId="feature-tab" className="absolute inset-0 rounded-2xl bg-brand-raised"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                  )}
                  {active && <motion.span layoutId="feature-tab-bar" className="absolute left-0 top-3 bottom-3 hidden w-1 rounded-full bg-brand-orange lg:block" />}
                  {active && auto.active && (
                    <motion.span key={`${t}-progress`} className="absolute bottom-1.5 left-4 right-4 h-0.5 origin-left rounded-full bg-brand-orange/50"
                      initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: x.ms / 1000, ease: "linear" }} />
                  )}
                  <span className={`relative flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${active ? "bg-brand-orange text-background" : "bg-brand-raised text-soft-foreground"}`}>
                    <x.icon className="h-4.5 w-4.5" />
                  </span>
                  <span className="relative">
                    <span className={`block whitespace-nowrap text-sm font-bold ${active ? "text-foreground" : "text-soft-foreground"}`}>{x.title}</span>
                    <span className="hidden text-xs text-muted-foreground lg:block">{x.desc}</span>
                  </span>
                </button>
              )
            })}
          </div>

          {/* Panel */}
          <div className="relative min-h-[460px] overflow-hidden rounded-3xl border border-border bg-background p-6 sm:p-8">
            <AnimatePresence mode="wait">
              <motion.div key={tab.key}
                initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
                <tab.Panel auto={auto.active} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
