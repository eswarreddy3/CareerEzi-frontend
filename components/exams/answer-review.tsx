"use client"

import { useMemo, useRef, useState } from "react"
import { CheckCircle2, ChevronLeft, ChevronRight, XCircle } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { RichText } from "@/components/rich-text"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ProblemText } from "@/components/exams/coding-question"
import { CodeBlock } from "@/components/exams/student-code"
import { PassageBox, QuestionText } from "@/components/exams/question-text"
import type { StudentQuestion, StudentSection, WrittenTask } from "@/lib/exams"
import type { CodeRun, Language } from "@/lib/exam-code"
import { cn } from "@/lib/utils"

export type ReviewQuestion = StudentQuestion & {
  correct: number; selected: number | null; explanation: string | null; change: "cancel" | "full" | null
  /** Coding problems only */
  program?: (CodeRun & { code: string }) | null; solution?: { language: Language; code: string }; earned?: number
}

export interface Written {
  question_id: number; section: string; kind: "essay" | "speaking"; question: string; task: WrittenTask
  text: string | null; marks: number; change: "cancel" | "full" | null
  mark: {
    percent: number; earned: number; feedback: string | null; changed: boolean; changed_note: string | null; test_mode: boolean; by_rules: boolean
    criteria: { key: string; label: string; weight: number; score: number; note: string }[]
    measured: { words: number; wpm?: number | null; long_pauses?: number | null; accuracy?: number } | null
  } | null
}

function WrittenCard({ w }: { w: Written }) {
  const m = w.mark
  return (
    <GlassCard className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        {[w.section, w.kind === "essay" ? "Essay" : w.task.mode === "read" ? "Reading aloud" : "Speaking"].filter((x, i, all) => all.indexOf(x) === i).join(" · ")}
        {w.change && <Badge variant="outline" className="chip chip-warning">{w.change === "cancel" ? "Cancelled, not counted" : "Full marks for everyone"}</Badge>}
        <span className="ml-auto font-medium text-foreground">{m ? m.earned : 0} / {w.marks}</span>
      </div>
      <QuestionText text={w.question} image={null} />
      <div>
        <p className="mb-1 text-xs text-muted-foreground">
          {w.kind === "speaking" ? "What was heard" : "Your answer"}{m?.measured && ` · ${m.measured.words} words`}
          {m?.measured?.wpm != null && ` · about ${m.measured.wpm} words a minute`}
          {m?.measured?.accuracy != null && ` · ${m.measured.accuracy}% of the passage read as written`}
        </p>
        <p className="max-h-60 overflow-y-auto whitespace-pre-wrap rounded-lg border border-border bg-secondary/30 p-3 text-sm text-foreground">
          {w.text?.trim() || <span className="text-muted-foreground">Nothing was written or heard.</span>}
        </p>
      </div>
      {m && m.criteria.length > 0 && (
        <ul className="space-y-2">
          {m.criteria.map((c) => (
            <li key={c.key} className="text-sm">
              <div className="flex items-center gap-3">
                <span className="w-36 text-foreground">{c.label} <span className="text-xs text-muted-foreground">({c.weight}%)</span></span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-secondary"><span className="block h-full rounded-full bg-primary" style={{ width: `${c.score}%` }} /></span>
                <span className="w-10 text-right tabular-nums text-muted-foreground">{c.score}</span>
              </div>
              {c.note && <p className="mt-0.5 text-xs text-muted-foreground sm:pl-[9.75rem]">{c.note}</p>}
            </li>
          ))}
        </ul>
      )}
      {m?.feedback && (
        <div className="rounded-lg bg-secondary/40 p-4 text-sm text-foreground">
          <p className="mb-1 font-medium">How to improve</p>
          <p>{m.feedback}</p>
        </div>
      )}
      {m?.changed && <p className="text-sm text-foreground">Your teacher changed this mark{m.changed_note ? `: “${m.changed_note}”` : "."}</p>}
      {m?.test_mode && <p className="text-xs text-warning">This exam was marked in test mode: the mark and feedback are samples.</p>}
      <p className="text-xs text-muted-foreground">{!m ? "You gave no answer." : m.by_rules ? "Marked by rules from what was heard, without AI." : "Marked by AI. Ask your teacher if something looks wrong."}</p>
    </GlassCard>
  )
}

export const answerKind = (q: ReviewQuestion): Kind => q.coding
  ? (!q.program ? "blank" : q.program.passed && q.program.passed === q.program.count ? "correct" : q.earned ? "partial" : "wrong")
  : (q.selected === null ? "blank" : q.selected === q.correct ? "correct" : "wrong")
const KIND = {
  correct: { label: "Correct", className: "chip chip-success" },
  partial: { label: "Partly correct", className: "chip chip-warning" },
  wrong: { label: "Wrong", className: "chip chip-danger" },
  blank: { label: "Not answered", className: "chip chip-neutral" },
  /** Essays and spoken answers: a share of the marks, not right or wrong */
  marked: { label: "Marked", className: "chip chip-primary" },
}
export type Kind = keyof typeof KIND

function ProblemReview({ q }: { q: ReviewQuestion }) {
  const p = q.program
  return (
    <>
      <ProblemText q={q} />
      <div className="space-y-2">
        <p className="text-sm font-medium text-foreground">
          Your code{p && <span className="font-normal text-muted-foreground"> · {q.earned} of {q.marks} marks
            {p.compile_error ? " · it has an error, so no test could pass" : p.count !== null && ` · passed ${p.passed} of ${p.count} tests`}</span>}
        </p>
        {p ? <CodeBlock code={p.code} language={p.language} /> : <p className="text-sm text-muted-foreground">You wrote no code for this problem.</p>}
        {p?.compile_error && <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-danger">{p.compile_error}</pre>}
      </div>
      {q.solution && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium text-foreground">See a correct solution</summary>
          <div className="mt-2"><CodeBlock {...q.solution} /></div>
        </details>
      )}
    </>
  )
}

function ReviewCard({ q, number }: { q: ReviewQuestion; number: number }) {
  return (
    <GlassCard className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        Question {number}
        <Badge variant="outline" className={KIND[answerKind(q)].className}>{KIND[answerKind(q)].label}</Badge>
        {q.change && <Badge variant="outline" className="chip chip-warning">{q.change === "cancel" ? "Cancelled, not counted" : "Full marks for everyone"}</Badge>}
        <span className="ml-auto">+{q.marks}{q.negative_marks > 0 && ` / −${q.negative_marks}`}</span>
      </div>
      {q.passage && <PassageBox passage={q.passage} />}
      {q.coding ? <ProblemReview q={q} /> : <QuestionText text={q.question} image={q.image_url} />}
      {!q.coding && <ul className="space-y-2">
        {q.options.map((o, n) => {
          const right = o.id === q.correct, mine = o.id === q.selected
          return (
            <li key={o.id} className={cn("flex items-center gap-3 rounded-lg border px-4 py-2.5 text-sm text-foreground",
              right ? "border-success/40 bg-success/10" : mine ? "border-danger/40 bg-danger/10" : "border-border")}>
              <span className="font-medium text-muted-foreground">{String.fromCharCode(65 + n)}</span>
              <span className="min-w-0 flex-1 break-words">{o.text}</span>
              {right && <span className="flex items-center gap-1 text-xs text-success"><CheckCircle2 className="h-4 w-4" />{mine ? "Your answer, correct" : "Correct answer"}</span>}
              {mine && !right && <span className="flex items-center gap-1 text-xs text-danger"><XCircle className="h-4 w-4" />Your answer</span>}
            </li>
          )
        })}
      </ul>}
      {q.explanation && (
        <div className="rounded-lg bg-secondary/40 p-4 text-sm text-foreground">
          <p className="mb-1 font-medium">Explanation</p>
          <RichText text={q.explanation} />
        </div>
      )}
    </GlassCard>
  )
}

const LOOK: Record<Kind, string> = {
  correct: "border-success/50 bg-success/15 text-success",
  partial: "border-warning/50 bg-warning/15 text-warning",
  wrong: "border-danger/50 bg-danger/15 text-danger",
  blank: "border-border bg-background text-soft-foreground",
  marked: "border-primary/50 bg-primary/15 text-primary",
}

interface Item { id: number; section: number; number: number; kind: Kind; q?: ReviewQuestion; w?: Written }

/** Without `review` (the exam doesn't show answers) only essays and spoken answers are listed. */
function reviewItems(review: StudentSection<ReviewQuestion>[] | null, written: Written[]): { names: string[]; items: Item[] } {
  const writtenItem = (w: Written) => ({ id: w.question_id, kind: (w.mark ? "marked" : "blank") as Kind, w })
  if (!review) {
    const names = [...new Set(written.map((w) => w.section))]
    return { names, items: names.flatMap((name, section) => written.filter((w) => w.section === name).map((w, n) => ({ ...writtenItem(w), section, number: n + 1 }))) }
  }
  const byId = new Map(written.map((w) => [w.question_id, w]))
  return {
    names: review.map((s) => s.name),
    items: review.flatMap((s, section) => s.questions.flatMap((q, n): Item[] => {
      const w = byId.get(q.id)
      if (q.task) return w ? [{ ...writtenItem(w), section, number: n + 1 }] : []
      return [{ id: q.id, section, number: n + 1, kind: answerKind(q), q }]
    })),
  }
}

/** The student's answers, one question at a time: choose a kind, a section and a number, or go on with Next. */
export function AnswerReview({ review, written, show, onShow }: {
  review: StudentSection<ReviewQuestion>[] | null; written: Written[]
  /** The kind of answers listed; "" = all */
  show: Kind | ""; onShow: (kind: Kind | "") => void
}) {
  const { names, items } = useMemo(() => reviewItems(review, written), [review, written])
  const [openId, setOpenId] = useState<number | null>(null)
  const top = useRef<HTMLDivElement>(null)

  const listed = items.filter((x) => !show || x.kind === show)
  const at = Math.max(listed.findIndex((x) => x.id === openId), 0)
  const open = listed[at]
  if (!open) return null
  const step = (by: 1 | -1) => {
    setOpenId(listed[at + by].id)
    top.current?.scrollIntoView({ block: "start" })
  }
  const kinds = (Object.keys(KIND) as Kind[]).map((key) => ({ key, count: items.filter((x) => x.kind === key).length })).filter((k) => k.count > 0)
  const pill = (on: boolean) => cn("shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
    on ? "border-primary bg-primary text-primary-foreground" : "border-border text-soft-foreground hover:border-primary/50 hover:text-foreground")

  return (
    <div className="space-y-4">
      <GlassCard className="space-y-4">
        <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
          {[{ key: "" as const, count: items.length }, ...kinds].map(({ key, count }) => (
            <button key={key} type="button" aria-pressed={show === key} className={pill(show === key)} onClick={() => onShow(key)}>
              {key ? KIND[key].label : "All"} <span className="tabular-nums">{count}</span>
            </button>
          ))}
        </div>
        {names.length > 1 && (
          <nav aria-label="Sections" className="flex gap-x-5 gap-y-1 overflow-x-auto border-b border-border">
            {names.map((name, i) => {
              const mine = listed.filter((x) => x.section === i)
              return (
                <button key={i} type="button" disabled={!mine.length} aria-current={i === open.section || undefined} onClick={() => setOpenId(mine[0].id)}
                  className={cn("-mb-px shrink-0 border-b-2 pb-2 text-sm transition-colors disabled:opacity-50",
                    i === open.section ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground enabled:hover:text-foreground")}>
                  {name} <span className="text-xs tabular-nums">({mine.length})</span>
                </button>
              )
            })}
          </nav>
        )}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-2">
          {listed.filter((x) => x.section === open.section).map((x) => (
            <button key={x.id} type="button" aria-current={x === open || undefined} aria-label={`Question ${x.number}, ${KIND[x.kind].label.toLowerCase()}`} onClick={() => setOpenId(x.id)}
              className={cn("h-9 rounded-lg border text-sm font-medium tabular-nums", LOOK[x.kind], x === open && "ring-2 ring-primary ring-offset-2 ring-offset-card")}>
              {x.number}
            </button>
          ))}
        </div>
      </GlassCard>

      <div ref={top} className="scroll-mt-16 space-y-4 lg:scroll-mt-4">
        {open.q ? <ReviewCard key={open.id} q={open.q} number={open.number} /> : <WrittenCard key={open.id} w={open.w!} />}
        <div className="flex items-center justify-between gap-3">
          <Button variant="outline" className="border-border" disabled={at === 0} onClick={() => step(-1)}><ChevronLeft className="mr-1 h-4 w-4" />Previous</Button>
          <span className="text-sm tabular-nums text-muted-foreground">{at + 1} of {listed.length}</span>
          <Button disabled={at === listed.length - 1} onClick={() => step(1)}>Next<ChevronRight className="ml-1 h-4 w-4" /></Button>
        </div>
      </div>
    </div>
  )
}
