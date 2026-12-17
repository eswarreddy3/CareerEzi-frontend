"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, CheckCircle2, Hourglass, Target, ThumbsUp, XCircle } from "lucide-react"
import { EditorLoadError, EditorLoading } from "@/components/admin/editor-page"
import { GlassCard } from "@/components/glass-card"
import { RichText } from "@/components/rich-text"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ProblemText } from "@/components/exams/coding-question"
import { CodeBlock } from "@/components/exams/student-code"
import { PassageBox, QuestionText } from "@/components/exams/question-text"
import { FilterSelect } from "@/components/exams/question-filters"
import { formatWhen, type ExamType, type StudentQuestion, type StudentSection, type Totals, type WrittenTask } from "@/lib/exams"
import type { CodeRun, Language } from "@/lib/exam-code"
import { cn } from "@/lib/utils"
import api from "@/lib/api"

type ReviewQuestion = StudentQuestion & {
  correct: number; selected: number | null; explanation: string | null; change: "cancel" | "full" | null
  /** Coding problems only */
  program?: (CodeRun & { code: string }) | null; solution?: { language: Language; code: string }; earned?: number
}

interface Result {
  title: string; type: ExamType | null; totals: Totals; ends_at: string
  results_open: boolean
  can_retake: boolean
  waiting_for?: "after_end" | "manual" | "on_submit"
  /** Some of their code could not be checked; staff have to run it again */
  unchecked?: boolean
  submitted_at: string; submitted_by: "student" | "time" | "tabs"
  // Only when results are open:
  minutes_taken: number; score: number; total: number; place: number; finished: number; is_over: boolean
  sections: { name: string; score: number; total: number; correct: number; partial?: number; wrong: number; blank: number }[]
  /** The exam's pass mark (percent of the total) and whether they reached it; null without one */
  pass_percent: number | null; passed: boolean | null
  /** Among every college that took the same paper; null until enough have */
  standing: { percentile: number; students: number; colleges: number } | null
  plan: Plan
  review: StudentSection<ReviewQuestion>[] | null
  /** Their essays and spoken answers with the AI's feedback: shown whenever results are open */
  written: Written[]
}

interface Written {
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

/** null: nothing to practise it with (essays) */
type Practice = { view: "aptitude" | "programming" | "coding" | "speaking"; topic: string | null } | null
interface Plan {
  weak: { category: string; lost: number; marks: number; percent: number | null
    topics: { topic: string; lost: number; wrong: number; blank: number; partial: number; practice: Practice }[] }[]
  strong: { category: string; percent: number }[]
}

function practiceLink(p: NonNullable<Practice>) {
  if (p.view === "coding") return "/coding"
  if (p.view === "speaking") return "/mock-interview?round=communication"
  return `/practice-mcq?view=${p.view}${p.topic ? `&topic=${encodeURIComponent(p.topic)}` : ""}`
}

const marksText = (n: number) => `${n} ${n === 1 ? "mark" : "marks"}`

/** Where the marks were lost, and where to practise. Worked out by rules from their answers. */
function PlanCard({ plan }: { plan: Plan }) {
  if (!plan.weak.length && !plan.strong.length) return null
  return (
    <GlassCard className="space-y-4">
      <div className="flex items-center gap-2">
        <Target className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold text-foreground">What to practise next</h2>
      </div>
      {plan.weak.length === 0 && <p className="text-sm text-foreground">You lost no marks. Well done!</p>}
      <ul className="space-y-4">
        {plan.weak.map((a) => {
          const main = a.topics[0]
          // "mostly" only when one topic lost more than the rest
          const ahead = main && (a.topics.length === 1 || main.lost > a.topics[1].lost)
          const names = a.topics.map((t) => t.topic)
          return (
            <li key={a.category} className="space-y-2">
              <p className="text-sm text-foreground">
                You lost <span className="font-semibold">{marksText(a.lost)}</span> in {a.category}
                {!main ? null : a.topics.length === 1 ? <> ({main.topic})</> : ahead ? <>, mostly in <span className="font-semibold">{main.topic}</span></>
                  : <>, in <span className="font-semibold">{names.slice(0, -1).join(", ")} and {names[names.length - 1]}</span></>}.
              </p>
              <div className="flex flex-wrap gap-2">
                {a.topics.map((t) => t.practice && (
                  <Button key={t.topic} asChild size="sm" variant="outline" className="border-border">
                    <Link href={practiceLink(t.practice)}>
                      {t.practice.view === "speaking" ? "Practise in a communication round" : t.practice.topic || t.practice.view === "coding" ? `Practise ${t.practice.topic ?? "coding"}` : `Practise ${a.category.toLowerCase()}`}
                      <span className="ml-1 text-muted-foreground">({t.topic}: −{t.lost})</span><ArrowRight className="ml-1 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                ))}
              </div>
            </li>
          )
        })}
      </ul>
      {plan.strong.length > 0 && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <ThumbsUp className="h-4 w-4 text-success" />Strong: {plan.strong.map((s) => `${s.category} (${s.percent}%)`).join(", ")}
        </p>
      )}
    </GlassCard>
  )
}

const kind = (q: ReviewQuestion) => q.coding
  ? (!q.program ? "blank" : q.program.passed && q.program.passed === q.program.count ? "correct" : q.earned ? "partial" : "wrong")
  : (q.selected === null ? "blank" : q.selected === q.correct ? "correct" : "wrong")
const KIND = {
  correct: { label: "Correct", className: "chip chip-success" },
  partial: { label: "Partly correct", className: "chip chip-warning" },
  wrong: { label: "Wrong", className: "chip chip-danger" },
  blank: { label: "Not answered", className: "chip chip-neutral" },
}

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
        <Badge variant="outline" className={KIND[kind(q)].className}>{KIND[kind(q)].label}</Badge>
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

export default function ExamResultPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [result, setResult] = useState<Result | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [show, setShow] = useState("")

  const load = useCallback(() => {
    setFailed(null)
    api.get(`/exams/${id}/result`).then((r) => setResult(r.data)).catch((err) => {
      if (err?.response?.status === 409) router.replace(`/exams/${id}`)       // not finished yet
      else setFailed(err?.response?.status === 404 ? "This exam isn't available to you." : "Could not load the result.")
    })
  }, [id, router])
  useEffect(load, [load])
  // The student's programs are still being checked: look again by itself
  const checking = !!result && !result.results_open && result.waiting_for === "on_submit" && !result.unchecked
  useEffect(() => {
    if (!checking) return
    const timer = setInterval(load, 5_000)
    return () => clearInterval(timer)
  }, [checking, load])

  if (failed) return <EditorLoadError message={failed} onBack={() => router.push("/exams")} onRetry={load} />
  if (!result) return <EditorLoading />
  const partly = result.sections?.some((s) => s.partial)

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Button variant="ghost" size="sm" className="-ml-2 mb-2 text-muted-foreground" onClick={() => router.push("/exams")}><ArrowLeft className="h-4 w-4 mr-1.5" />Exams</Button>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold font-serif text-foreground">{result.title}</h1>
          {result.type && <Badge variant="outline" className="chip chip-primary">{result.type.name}</Badge>}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Submitted {formatWhen(result.submitted_at)}
          {result.submitted_by === "time" && ", when your time ran out"}
          {result.submitted_by === "tabs" && ", because you left the exam tab too many times"}
        </p>
      </div>

      {result.can_retake && (
        <GlassCard className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-foreground">You may take this exam again. Start before {formatWhen(result.ends_at)}.</p>
          <Button onClick={() => router.push(`/exams/${id}`)}>Take it again</Button>
        </GlassCard>
      )}

      {!result.results_open ? (
        <GlassCard className="space-y-2 py-14 text-center">
          <Hourglass className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="font-semibold text-foreground">Your exam is submitted</p>
          <p className="text-sm text-muted-foreground">
            {result.unchecked ? "Some of your answers could not be checked yet. Your result will appear here after your teachers have had them checked again."
              : result.waiting_for === "manual" ? "Your result will appear here when it is released."
              : result.waiting_for === "on_submit" ? "Your answers are being checked. This page updates by itself in a minute or two."
              : `Your result will appear here after everyone has finished. The exam closes on ${formatWhen(result.ends_at)}.`}
          </p>
        </GlassCard>
      ) : (
        <>
          <GlassCard className="space-y-6">
            <dl className="grid grid-cols-2 gap-4 text-center sm:grid-cols-4">
              {[
                ["Marks", `${result.score} / ${result.total}`],
                ["Percent", result.total ? `${Math.round((1000 * result.score) / result.total) / 10}%` : "–"],
                [result.is_over ? "Rank" : "Rank so far", `${result.place} of ${result.finished}`],
                ["Minutes taken", result.minutes_taken],
              ].map(([label, value]) => (
                <div key={label}>
                  <dd className="text-2xl font-bold tabular-nums text-foreground">{value}</dd>
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                </div>
              ))}
            </dl>
            {(result.passed !== null || result.standing) && (
              <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
                {result.passed !== null && (
                  <Badge variant="outline" className={cn("chip", result.passed ? "chip-success" : "chip-danger")}>
                    {result.passed ? `Passed (pass mark ${result.pass_percent}%)` : `Below the pass mark of ${result.pass_percent}%`}
                  </Badge>
                )}
                {result.standing && (
                  <span className="text-foreground">
                    You did better than <span className="font-semibold">{result.standing.percentile}%</span> of the {result.standing.students.toLocaleString()} students at {result.standing.colleges} colleges who took this paper.
                  </span>
                )}
              </div>
            )}
            <div className="overflow-x-auto border-t border-border pt-4">
              <table className="w-full text-sm text-foreground">
                <thead><tr className="text-left text-xs text-muted-foreground">{["Section", "Marks", "Correct", ...(partly ? ["Partly correct"] : []), "Wrong", "Not answered"].map((h) => <th key={h} className="py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {result.sections.map((s, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="py-2 pr-4">{s.name}</td>
                      <td className="py-2 pr-4 font-medium tabular-nums">{s.score} / {s.total}</td>
                      <td className="py-2 pr-4 tabular-nums">{s.correct}</td>
                      {partly && <td className="py-2 pr-4 tabular-nums">{s.partial ?? 0}</td>}
                      <td className="py-2 pr-4 tabular-nums">{s.wrong}</td>
                      <td className="py-2 pr-4 tabular-nums">{s.blank}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>

          {result.plan && <PlanCard plan={result.plan} />}

          {result.written?.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-foreground">Your essays and spoken answers</h2>
              {result.written.map((w) => <WrittenCard key={w.question_id} w={w} />)}
            </section>
          )}

          {result.review ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-foreground">Your answers</h2>
                <FilterSelect label="Show" all="All questions" value={show} onChange={setShow} options={Object.entries(KIND).filter(([k]) => k !== "partial" || partly).map(([value, k]) => ({ value, label: k.label }))} />
              </div>
              {result.review.map((s, i) => {
                // Essays and spoken answers have their own cards above
                const questions = s.questions.map((q, n) => ({ q, number: n + 1 })).filter(({ q }) => !q.task && (!show || kind(q) === show))
                return questions.length > 0 && (
                  <section key={i} className="space-y-4">
                    <h3 className="font-medium text-foreground">{s.name}</h3>
                    {questions.map(({ q, number }) => <ReviewCard key={q.id} q={q} number={number} />)}
                  </section>
                )
              })}
            </>
          ) : <p className="text-center text-sm text-muted-foreground">Correct answers are not shown for this exam.</p>}
        </>
      )}
    </div>
  )
}
