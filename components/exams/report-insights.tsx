"use client"

import { useEffect, useRef, useState } from "react"
import { AlertTriangle, Loader2, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { errorText } from "@/lib/exams"
import api from "@/lib/api"

export interface Insights {
  status: "few" | "open" | "marking" | "off" | "ready" | "writing" | "error" | "changed" | "done"
  needed?: number; reason?: string | null; written_at?: string
  /** There are likely mistakes too, but this person may not see the questions yet */
  hidden?: boolean
  result?: {
    summary: string[]
    plan: { from_day: number; to_day: number; focus: string; activity: string; who: string }[]
    mistakes?: { question_id: number; section: string; number: number; topic: string; option: number; chose: number; shown: number; answer: number; mistake: string; teach: string }[]
    by: "ai" | "test"
  }
}

const LETTERS = "ABCDEF"
const ASK_MS = 4000

/** Why there is no button now. */
const EARLY: Partial<Record<Insights["status"], (i: Insights) => string>> = {
  few: (i) => `Needs at least ${i.needed ?? 5} students who finished the exam.`,
  open: () => "You can ask for this once the exam is over for every student.",
  marking: () => "Some papers are still being marked. You can ask for this once they are done.",
  off: () => "AI is switched off at the moment.",
}

/** What AI makes of the figures: asked for with a button, written on the server, kept for everyone who sees the whole report. */
export function ReportInsights({ examId, insights, onDone }: { examId: string; insights: Insights; onDone: () => void }) {
  const [asking, setAsking] = useState(false)
  const writing = asking || insights.status === "writing"
  const done = useRef(onDone)
  done.current = onDone
  // Something new came with the report: what was asked for is here, or failed
  useEffect(() => setAsking(false), [insights])

  useEffect(() => {
    if (!writing) return
    let stopped = false
    const timer = setInterval(() => {
      if (document.hidden) return
      api.get(`/exam-results/exams/${examId}/report/ai`)
        .then((r) => { if (!stopped && !r.data.writing) { stopped = true; clearInterval(timer); done.current() } })
        .catch(() => {})
    }, ASK_MS)
    return () => { stopped = true; clearInterval(timer) }
  }, [writing, examId])

  const ask = async () => {
    setAsking(true)
    try {
      await api.post(`/exam-results/exams/${examId}/report/ai`)
    } catch (err) {
      setAsking(false)
      toast.error(errorText(err, "Could not start. Please try again."))
    }
  }

  const { result } = insights
  if (!result || writing) {
    const early = EARLY[insights.status]?.(insights)
    return (
      <GlassCard className="flex flex-col gap-4 border-primary/30 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">AI insights</h3>
            <p role="status" className="text-sm text-soft-foreground">
              {writing ? "Reading the figures and writing. This takes about a minute; you can leave this page."
                : insights.status === "error" ? "The AI could not write this now. Nothing else in the report is affected."
                : insights.status === "changed" ? "The marks changed after this was written, so it is no longer shown. Have it written again."
                : "A summary in words, why students got questions wrong, and a practice plan for 2 weeks. No student's name is sent to the AI."}
            </p>
            {early && !writing && <p className="text-sm text-muted-foreground">{early}</p>}
          </div>
        </div>
        {(writing || !early) && (
          <Button onClick={ask} disabled={writing} className="shrink-0">
            {writing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
            {writing ? "Writing…" : insights.status === "error" ? "Try again" : insights.status === "changed" ? "Write again" : "Write AI insights"}
          </Button>
        )}
      </GlassCard>
    )
  }

  return (
    <GlassCard className="space-y-6 border-primary/30">
      <div className="flex flex-wrap items-center gap-2">
        <Sparkles className="h-5 w-5 text-primary" aria-hidden />
        <h3 className="text-sm font-semibold text-foreground">AI insights</h3>
        <Badge variant="outline" className="chip chip-primary">Written by AI, please check</Badge>
        {result.by === "test" && <Badge variant="outline" className="chip chip-warning">Test mode: example text</Badge>}
      </div>

      <div className="max-w-prose space-y-2 text-sm leading-relaxed text-foreground">
        {result.summary.map((text) => <p key={text}>{text}</p>)}
      </div>

      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-foreground">A practice plan for the next 2 weeks</h4>
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {result.plan.map((p) => (
            <li key={p.from_day} className="space-y-1.5 rounded-lg border border-border bg-secondary/30 p-4 text-sm">
              <p className="text-xs font-medium text-primary">{p.from_day === p.to_day ? `Day ${p.from_day}` : `Days ${p.from_day}–${p.to_day}`}</p>
              <p className="font-medium text-foreground">{p.focus}</p>
              <p className="text-soft-foreground">{p.activity}</p>
              <p className="text-xs text-muted-foreground">For: {p.who}</p>
            </li>
          ))}
        </ol>
      </div>

      {result.mistakes && result.mistakes.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-foreground">Why students got these questions wrong</h4>
          <ul className="divide-y divide-border">
            {result.mistakes.map((m) => (
              <li key={m.question_id} className="grid grid-cols-1 gap-x-8 gap-y-2 py-3 text-sm first:pt-0 last:pb-0 md:grid-cols-[14rem_1fr]">
                <div>
                  <p className="font-medium text-foreground">{m.section}, Q{m.number}</p>
                  <p className="text-xs text-muted-foreground">{m.topic}</p>
                  <p className="mt-1 text-xs text-soft-foreground">{m.chose} of {m.shown} chose {LETTERS[m.option]}, the answer is {LETTERS[m.answer]}</p>
                </div>
                <div className="max-w-prose space-y-1.5">
                  <p className="text-foreground">{m.mistake}</p>
                  <p className="text-soft-foreground"><span className="font-medium text-foreground">Teach: </span>{m.teach}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {insights.hidden && (
        <p className="flex gap-2 text-xs text-muted-foreground"><AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden />Why students got questions wrong appears here once you may see the questions and answers of this exam.</p>
      )}
    </GlassCard>
  )
}
