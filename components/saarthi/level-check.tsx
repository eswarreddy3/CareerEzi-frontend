"use client"

/**
 * The level check: a short quiz on the topics of the daily path. Saarthi then skips
 * what the student knows and gives weak areas more days (coach/level_check.py).
 *
 * It never says which answers were right: the same questions are in Practice MCQ.
 * Only the X and Escape close it, never a click beside it. Closing keeps the answers
 * until the page is left.
 */

import { useCallback, useEffect, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowLeft, ArrowRight, CheckCircle2, Gauge, Loader2, Target } from "lucide-react"
import { toast } from "sonner"

import { SaarthiOrb, type SaarthiMood } from "@/components/saarthi/orb"
import { ScoreRing } from "@/components/saarthi/score-ring"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  startLevelCheck, submitLevelCheck,
  type LevelCheck, type LevelResult, type StudyPath,
} from "@/lib/ai"
import { fireStars } from "@/lib/effects"
import { cn } from "@/lib/utils"

const NEXT_MS = 260         // long enough to see the choice land

function verdict(score: number) {
  if (score >= 80) return "You know a lot of this already. I'll take you straight to the harder parts."
  if (score >= 50) return "A good base. I'll skip what you know and spend the days on the rest."
  return "Now I know where to start. We'll build it up from the basics, one topic a day."
}

export function LevelCheckDialog({ open, onClose, before, onDone }: {
  open: boolean
  onClose: () => void
  /** The last check for this goal, to show the change. */
  before: LevelResult | null
  onDone: (path: StudyPath | null) => void
}) {
  const reduced = useReducedMotion()
  const [check, setCheck] = useState<LevelCheck | null>(null)
  const [at, setAt] = useState(0)
  /** Question number -> option; null = "I don't know". */
  const [answers, setAnswers] = useState<Record<number, string | null>>({})
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ now: LevelResult; before: LevelResult | null } | null>(null)

  const total = check?.questions.length ?? 0
  const question = check?.questions[at]
  const allAnswered = total > 0 && check!.questions.every((q) => q.n in answers)

  async function begin() {
    setBusy(true)
    try {
      const c = await startLevelCheck()
      setCheck(c); setAt(0); setAnswers({}); setResult(null)
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Could not start the level check")
    } finally { setBusy(false) }
  }

  async function send() {
    if (!check) return
    setBusy(true)
    try {
      const { result: now, path } = await submitLevelCheck(check.id, answers)
      setResult({ now, before })
      setCheck(null)
      onDone(path)
      if (now.score >= 80 || (before && now.score >= before.score + 10)) fireStars()
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Could not send your answers. Try again")
    } finally { setBusy(false) }
  }

  const choose = useCallback((key: string | null) => {
    if (!question || busy) return
    setAnswers((a) => ({ ...a, [question.n]: key }))
    if (at < total - 1) setTimeout(() => setAt((n) => (n === at ? n + 1 : n)), NEXT_MS)
  }, [question, busy, at, total])

  useEffect(() => {
    if (!open || !question) return
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toUpperCase()
      if (!e.ctrlKey && !e.metaKey && !e.altKey && question.options.some((o) => o.key === key)) choose(key)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, question, choose])

  function close() {
    onClose()
    if (result) setResult(null)
  }

  const mood: SaarthiMood = busy ? "thinking" : result ? (result.now.score >= 50 ? "celebrating" : "idle") : question ? "listening" : "idle"

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader className="flex-row items-center gap-3 space-y-0 pr-6 text-left">
          <SaarthiOrb mood={mood} size={48} className="shrink-0" />
          <div className="min-w-0">
            <DialogTitle>{result ? "Your level" : "Level check"}</DialogTitle>
            <DialogDescription>
              {result ? verdict(result.now.score)
                : question ? `${question.area} · ${question.topic}`
                : "So I don't teach you what you already know."}
            </DialogDescription>
          </div>
        </DialogHeader>

        {/* ── Result ─────────────────────────────────────────────────────── */}
        {result ? (
          <Result now={result.now} before={result.before} onClose={close} />
        ) : !question ? (
          /* ── Start ─────────────────────────────────────────────────────── */
          <div className="space-y-4">
            <ul className="space-y-2 text-sm text-soft-foreground">
              <li>Up to 16 questions from your path, about 10 minutes.</li>
              <li>Topics you get right are skipped. Weak areas get more days.</li>
              <li>No points and no marks. If you don&apos;t know one, say so: a guess only makes your path worse.</li>
            </ul>
            <Button className="w-full" onClick={begin} disabled={busy}>
              {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Gauge className="mr-1.5 h-4 w-4" />}
              Start
            </Button>
          </div>
        ) : (
          /* ── Questions ─────────────────────────────────────────────────── */
          <div className="min-w-0 space-y-4">
            <div>
              <div className="flex gap-1" aria-hidden>
                {check!.questions.map((q, i) => (
                  <span key={q.n} className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
                    <motion.span
                      className={cn("block h-full origin-left rounded-full", i === at ? "bg-coding" : "bg-primary")}
                      initial={false}
                      animate={{ scaleX: q.n in answers || i === at ? 1 : 0 }}
                      transition={{ duration: reduced ? 0 : 0.3 }}
                    />
                  </span>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground" aria-live="polite">Question {at + 1} of {total}</p>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={question.n}
                initial={reduced ? { opacity: 0 } : { opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, x: -16 }}
                transition={{ duration: 0.16 }}
                className="space-y-3"
              >
                <p className="whitespace-pre-line break-words font-medium leading-relaxed">{question.question}</p>
                {question.image_url && (
                  <img src={question.image_url} alt="Question diagram"
                       className="max-h-44 rounded-lg border border-border object-contain" />
                )}
                <div className="space-y-2" role="group" aria-label="Answers">
                  {question.options.map((o) => {
                    const on = answers[question.n] === o.key
                    return (
                      <motion.button
                        key={o.key} type="button" aria-pressed={on} disabled={busy}
                        onClick={() => choose(o.key)}
                        whileTap={reduced ? undefined : { scale: 0.98 }}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl border p-3 text-left text-sm transition-colors",
                          on ? "border-primary bg-primary/12" : "border-border bg-card/60 hover:border-primary/40",
                        )}
                      >
                        <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full border font-mono text-xs font-semibold",
                          on ? "border-primary bg-primary text-primary-foreground" : "border-border text-soft-foreground")}>
                          {o.key}
                        </span>
                        <span className="min-w-0 whitespace-pre-line break-words">{o.text}</span>
                      </motion.button>
                    )
                  })}
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="ghost" size="sm" disabled={!at || busy} onClick={() => setAt(at - 1)}>
                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />Back
              </Button>
              <Button type="button" variant={answers[question.n] === null ? "secondary" : "ghost"} size="sm"
                      disabled={busy} aria-pressed={answers[question.n] === null} onClick={() => choose(null)}>
                I don&apos;t know
              </Button>
              <div className="ml-auto">
                {at < total - 1 ? (
                  <Button type="button" variant="outline" size="sm" disabled={!(question.n in answers)} onClick={() => setAt(at + 1)}>
                    Next<ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <Button type="button" size="sm" disabled={!allAnswered || busy} onClick={send}>
                    {busy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}See my level
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Result({ now, before, onClose }: { now: LevelResult; before: LevelResult | null; onClose: () => void }) {
  const reduced = useReducedMotion()
  const known = now.topics.filter((t) => t.right === t.total)
  const rest = now.topics.filter((t) => t.right < t.total)
  const change = before ? now.score - before.score : 0
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <ScoreRing score={now.score} label="right in the level check" />
        <p className="text-sm text-soft-foreground">
          {before
            ? change > 0 ? `Up from ${before.score}% last time. That is your work paying off.`
              : change < 0 ? `It was ${before.score}% last time. Other questions this time, so don't worry.`
              : `The same as last time, with other questions.`
            : `${now.areas.reduce((n, a) => n + a.right, 0)} of ${now.areas.reduce((n, a) => n + a.total, 0)} right.`}
        </p>
      </div>

      {now.areas.length > 1 && (
        <div className="space-y-2.5">
          {now.areas.map((a, i) => (
            <div key={a.key}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="min-w-0 truncate font-medium">{a.label}</span>
                <span className="font-mono text-xs tabular-nums text-soft-foreground">{a.right}/{a.total}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-border">
                <motion.div
                  className={cn("h-full origin-left rounded-full",
                    a.score >= 80 ? "bg-success" : a.score >= 40 ? "bg-primary" : "bg-warning")}
                  initial={reduced ? false : { scaleX: 0 }}
                  animate={{ scaleX: a.score / 100 }}
                  transition={{ duration: 0.8, delay: 0.1 * i, ease: "easeOut" }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <Topics title="You know these, so your path skips them" icon={CheckCircle2} chip="chip-success" list={known} />
      <Topics title="Your path works on these" icon={Target} chip="chip-primary" list={rest} />

      <Button className="w-full" onClick={onClose}>See my path</Button>
    </div>
  )
}

function Topics({ title, icon: Icon, chip, list }: {
  title: string; icon: typeof Target; chip: string; list: LevelResult["topics"]
}) {
  const reduced = useReducedMotion()
  if (!list.length) return null
  return (
    <div>
      <p className="flex items-center gap-1.5 text-sm font-medium"><Icon className="h-4 w-4 text-primary" />{title}</p>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {list.map((t, i) => (
          <motion.li key={t.key} className={cn("chip", chip)}
                     initial={reduced ? false : { opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }}
                     transition={{ delay: 0.3 + i * 0.05, type: "spring", stiffness: 360, damping: 20 }}>
            {t.label}
          </motion.li>
        ))}
      </ul>
    </div>
  )
}
