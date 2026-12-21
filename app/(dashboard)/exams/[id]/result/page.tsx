"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, Hourglass, Target, ThumbsUp } from "lucide-react"
import { EditorLoadError, EditorLoading } from "@/components/admin/editor-page"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AnswerReview, answerKind, type Kind, type ReviewQuestion, type Written } from "@/components/exams/answer-review"
import { StudyNote, type Note } from "@/components/exams/study-note"
import { formatWhen, type ExamType, type StudentSection, type Totals } from "@/lib/exams"
import { cn } from "@/lib/utils"
import api from "@/lib/api"

interface Result {
  title: string; type: ExamType | null; totals: Totals; ends_at: string
  results_open: boolean
  can_retake: boolean
  waiting_for?: "after_end" | "manual" | "on_submit"
  /** Some of their code could not be checked; staff have to run it again */
  unchecked?: boolean
  submitted_at: string; submitted_by: "student" | "time" | "tabs" | "staff"
  // Only when results are open:
  minutes_taken: number; score: number; total: number; place: number; finished: number; is_over: boolean
  sections: { name: string; score: number; total: number; correct: number; partial?: number; wrong: number; blank: number }[]
  /** The exam's pass mark (percent of the total) and whether they reached it; null without one */
  pass_percent: number | null; passed: boolean | null
  /** Among every college that took the same paper; null until enough have */
  standing: { percentile: number; students: number; colleges: number } | null
  plan: Plan
  /** Their own AI study note; null when it is not offered */
  note?: Note | null
  review: StudentSection<ReviewQuestion>[] | null
  /** Their essays and spoken answers with the AI's feedback: shown whenever results are open */
  written: Written[]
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

export default function ExamResultPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [result, setResult] = useState<Result | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [tab, setTab] = useState("result")
  const [show, setShow] = useState<Kind | "">("")           // which answers are listed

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
  const wrong = result.review?.flatMap((s) => s.questions).filter((q) => !q.task && answerKind(q) === "wrong").length ?? 0
  const hasAnswers = !!result.review || !!result.written?.length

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
          {result.submitted_by === "staff" && ", when the exam was ended for everyone"}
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
        <Tabs value={tab} onValueChange={setTab}>
          {hasAnswers && (
            <TabsList className="mb-4 bg-secondary/50">
              <TabsTrigger value="result">Result</TabsTrigger>
              <TabsTrigger value="answers">My answers</TabsTrigger>
            </TabsList>
          )}
          <TabsContent value="result" className="space-y-6">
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
            {result.note && <StudyNote examId={id} first={result.note} />}

            {result.review ? wrong > 0 && (
              <Button variant="outline" className="border-border" onClick={() => { setShow("wrong"); setTab("answers") }}>
                See what went wrong ({wrong})<ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            ) : <p className="text-center text-sm text-muted-foreground">Correct answers are not shown for this exam.</p>}
          </TabsContent>
          {hasAnswers && (
            <TabsContent value="answers">
              <AnswerReview review={result.review} written={result.written ?? []} show={show} onShow={setShow} />
            </TabsContent>
          )}
        </Tabs>
      )}
    </div>
  )
}
