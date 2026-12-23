"use client"

/**
 * Sign in. Styled like the public home page (the auth layout gives it the
 * `.landing-home` look): a plain form, and beside it (wide screens only) the
 * student's day: tick tasks and the readiness ring moves; it plays itself until
 * clicked. No cards, no dots. The rows describe real features; keep them true.
 */

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { AnimatePresence, motion } from "framer-motion"
import {
  ArrowRight, BookOpen, Briefcase, ClipboardCheck, Code2, Eye, EyeOff, Flame, Loader2, Lock, Mail, ShieldCheck,
} from "lucide-react"
import { useAuthStore, type User } from "@/store/authStore"
import api from "@/lib/api"
import { homeFor } from "@/lib/permissions"
import { useAutoPlay, useTick } from "@/components/landing/home/parts"

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
})
type LoginForm = z.infer<typeof loginSchema>

// ─── Your day (right) ────────────────────────────────────────────────────────
// A student's day as the dashboard shows it: tick a task, the readiness score
// moves. Example data; every row is a real feature. Plays itself until clicked.
const DAY = [
  { icon: BookOpen,       t: "Finish the next lesson",   d: "Memory, context and state · Agentic AI", pts: 3 },
  { icon: Code2,          t: "Solve 2 coding problems",  d: "Arrays · real test cases",               pts: 4 },
  { icon: ClipboardCheck, t: "Take Friday's mock exam",  d: "TCS NQT pattern · 90 minutes",           pts: 5 },
  { icon: Briefcase,      t: "Apply to an eligible job", d: "Graduate Engineer Trainee · Product startup", pts: 2 },
]
const BASE = 72

const STATS = [
  { n: "50+", l: "courses" },
  { n: "15,000+", l: "questions" },
  { n: "700+", l: "coding problems" },
]

const FIELD =
  "h-12 w-full rounded-xl border border-border bg-transparent pl-11 pr-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-brand-teal"

function YourDay() {
  const [done, setDone] = useState<boolean[]>(DAY.map(() => false))
  const [burst, setBurst] = useState<{ id: number; v: number } | null>(null)
  const auto = useAutoPlay<HTMLDivElement>()
  const score = BASE + DAY.reduce((s, x, i) => s + (done[i] ? x.pts : 0), 0)
  const all = done.every(Boolean)
  const left = done.filter((x) => !x).length
  const R = 70, C = 2 * Math.PI * R

  const toggle = (i: number) => {
    setDone((d) => d.map((x, j) => (j === i ? !x : x)))
    if (!done[i]) setBurst({ id: Date.now(), v: DAY[i].pts })
  }
  useTick(auto.active, 2000, () => {
    const k = done.indexOf(false)
    if (k === -1) setDone(DAY.map(() => false))
    else toggle(k)
  })

  return (
    <div ref={auto.ref} {...auto.bind} className="hidden flex-col justify-center border-l border-border bg-brand-raised px-16 py-12 lg:flex">
      <div className="mx-auto w-full max-w-lg">
      <div className="flex items-center gap-8">
        {/* ring */}
        <div className="relative h-44 w-44 flex-shrink-0">
          <svg viewBox="0 0 160 160" className="h-44 w-44 -rotate-90">
            <circle cx="80" cy="80" r={R} fill="none" stroke="var(--border)" strokeWidth="12" />
            <motion.circle cx="80" cy="80" r={R} fill="none" stroke="var(--brand-teal)" strokeWidth="12" strokeLinecap="round"
              strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - score / 100) }}
              transition={{ type: "spring", stiffness: 60, damping: 15 }} />
          </svg>
          <span className="absolute inset-0 flex flex-col items-center justify-center">
            <motion.span key={score} initial={{ scale: 1.25 }} animate={{ scale: 1 }} className="font-serif text-5xl font-bold leading-none">{score}</motion.span>
            <span className="mt-1 text-xs text-muted-foreground">readiness</span>
          </span>
          <AnimatePresence>
            {burst && (
              <motion.span key={burst.id} className="pointer-events-none absolute -right-2 top-4 font-serif text-xl font-bold text-brand-teal"
                initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: -36 }} transition={{ duration: 1 }}
                onAnimationComplete={() => setBurst((b) => (b?.id === burst.id ? null : b))}>
                +{burst.v}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold">Your day</p>
          <AnimatePresence mode="wait">
            <motion.p key={all ? "all" : "some"} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
              className="mt-2 font-serif text-2xl font-bold leading-tight">
              {all ? "All done. Ready for the drive." : <>{left} {left === 1 ? "thing" : "things"} before<br />the next drive</>}
            </motion.p>
          </AnimatePresence>
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-orange">
            <Flame className="h-4 w-4" /> {all ? 13 : 12}-day streak
          </p>
        </div>
      </div>

      <p className="mb-2 mt-10 text-xs text-muted-foreground">Tick a task and watch the score move.</p>
      <ul className="border-t border-foreground/10">
        {DAY.map((x, i) => (
          <li key={x.t} className="border-b border-foreground/10">
            <button onClick={() => toggle(i)} aria-pressed={done[i]}
              className="group flex w-full items-center gap-4 py-3.5 text-left">
              <span className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border-2 transition-colors ${done[i] ? "border-brand-teal bg-brand-teal text-background" : "border-border group-hover:border-brand-teal"}`}>
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                  <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={false} animate={{ pathLength: done[i] ? 1 : 0 }} transition={{ duration: 0.3 }} />
                </svg>
              </span>
              <x.icon className={`h-4 w-4 flex-shrink-0 transition-colors ${done[i] ? "text-brand-teal" : "text-muted-foreground group-hover:text-brand-teal"}`} />
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-sm font-bold transition-colors ${done[i] ? "text-muted-foreground line-through" : ""}`}>{x.t}</span>
                <span className="block truncate text-xs text-muted-foreground">{x.d}</span>
              </span>
              <span className={`text-xs font-bold tabular-nums ${done[i] ? "text-brand-teal" : "text-muted-foreground"}`}>+{x.pts}</span>
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-10 flex gap-8">
        {STATS.map((st) => (
          <p key={st.l} className="flex items-baseline gap-1.5">
            <span className="font-serif text-2xl font-bold">{st.n}</span>
            <span className="text-xs text-muted-foreground">{st.l}</span>
          </p>
        ))}
      </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  const router  = useRouter()
  const setAuth = useAuthStore((s) => s.setAuth)
  const [showPw, setShowPw] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<LoginForm>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (data: LoginForm) => {
    try {
      const res = await api.post("/auth/login", data)
      const { token, refreshToken, user } = res.data
      setAuth(token, refreshToken, user)
      redirectByUser(user)
    } catch (err: any) {
      toast.error("Sign in failed", {
        description: err?.response?.data?.error || "Invalid email or password",
      })
    }
  }

  const redirectByUser = (user: User) => {
    if (user.first_login) return router.replace("/onboarding")
    router.replace(homeFor(user))
  }

  return (
    <div className="grid min-h-[calc(100svh-4rem)] lg:grid-cols-2">

      {/* ── Form half ── */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-md">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-brand-teal">Sign in</p>
          <h1 className="font-serif text-4xl font-bold tracking-tight sm:text-5xl">Welcome back.</h1>
          <p className="mt-3 text-base text-muted-foreground">Pick up where you left off. Use the email your college registered you with.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-9 space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">Email address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input id="email" type="email" placeholder="you@college.edu" autoComplete="email" className={FIELD}
                  aria-invalid={!!errors.email} {...register("email")} />
              </div>
              {errors.email && <p className="mt-1.5 text-xs text-danger">{errors.email.message}</p>}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-semibold">Password</label>
                <Link href="/forgot-password" className="text-xs font-semibold text-brand-teal hover:underline">Forgot password?</Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input id="password" type={showPw ? "text" : "password"} placeholder="••••••••" autoComplete="current-password"
                  className={`${FIELD} pr-11`} aria-invalid={!!errors.password} {...register("password")} />
                <button type="button" onClick={() => setShowPw(!showPw)} aria-label={showPw ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground">
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1.5 text-xs text-danger">{errors.password.message}</p>}
            </div>

            <button type="submit" disabled={isSubmitting}
              className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-orange text-sm font-bold text-white transition-transform hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-70">
              {isSubmitting
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : <>Sign in <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></>}
            </button>
          </form>

          <div className="mt-8 flex gap-3 border-t border-border pt-6 text-sm">
            <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-teal" />
            <p className="text-muted-foreground">
              Your college gives you access. No login yet? Ask your placement cell.{" "}
              <Link href="/#contact" className="font-semibold text-foreground hover:text-brand-teal">New college? Talk to us →</Link>
            </p>
          </div>
        </motion.div>
      </div>

      {/* ── Your day half ── */}
      <YourDay />
    </div>
  )
}
