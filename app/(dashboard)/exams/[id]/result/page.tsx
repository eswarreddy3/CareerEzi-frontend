"use client"

import { useCallback, useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, CheckCircle2, Hourglass, XCircle } from "lucide-react"
import { EditorLoadError, EditorLoading } from "@/components/admin/editor-page"
import { GlassCard } from "@/components/glass-card"
import { RichText } from "@/components/rich-text"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PassageBox, QuestionText } from "@/components/exams/question-text"
import { FilterSelect } from "@/components/exams/question-filters"
import { formatWhen, type ExamType, type StudentQuestion, type StudentSection, type Totals } from "@/lib/exams"
import { cn } from "@/lib/utils"
import api from "@/lib/api"

type ReviewQuestion = StudentQuestion & {
  correct: number; selected: number | null; explanation: string | null; change: "cancel" | "full" | null
}

interface Result {
  title: string; type: ExamType | null; totals: Totals; ends_at: string
  results_open: boolean
  can_retake: boolean
  waiting_for?: "after_end" | "manual"
  submitted_at: string; submitted_by: "student" | "time" | "tabs"
  // Only when results are open:
  minutes_taken: number; score: number; total: number; place: number; finished: number; is_over: boolean
  sections: { name: string; score: number; total: number; correct: number; wrong: number; blank: number }[]
  review: StudentSection<ReviewQuestion>[] | null
}

const kind = (q: ReviewQuestion) => (q.selected === null ? "blank" : q.selected === q.correct ? "correct" : "wrong")
const KIND = {
  correct: { label: "Correct", className: "chip chip-success" },
  wrong: { label: "Wrong", className: "chip chip-danger" },
  blank: { label: "Not answered", className: "chip chip-neutral" },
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
      <QuestionText text={q.question} image={q.image_url} />
      <ul className="space-y-2">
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
      </ul>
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

  if (failed) return <EditorLoadError message={failed} onBack={() => router.push("/exams")} onRetry={load} />
  if (!result) return <EditorLoading />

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
            {result.waiting_for === "manual" ? "Your result will appear here when it is released."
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
            <div className="overflow-x-auto border-t border-border pt-4">
              <table className="w-full text-sm text-foreground">
                <thead><tr className="text-left text-xs text-muted-foreground">{["Section", "Marks", "Correct", "Wrong", "Not answered"].map((h) => <th key={h} className="py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {result.sections.map((s, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="py-2 pr-4">{s.name}</td>
                      <td className="py-2 pr-4 font-medium tabular-nums">{s.score} / {s.total}</td>
                      <td className="py-2 pr-4 tabular-nums">{s.correct}</td>
                      <td className="py-2 pr-4 tabular-nums">{s.wrong}</td>
                      <td className="py-2 pr-4 tabular-nums">{s.blank}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>

          {result.review ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-foreground">Your answers</h2>
                <FilterSelect label="Show" all="All questions" value={show} onChange={setShow} options={Object.entries(KIND).map(([value, k]) => ({ value, label: k.label }))} />
              </div>
              {result.review.map((s, i) => {
                const questions = s.questions.map((q, n) => ({ q, number: n + 1 })).filter(({ q }) => !show || kind(q) === show)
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
