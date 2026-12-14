"use client"

import { useCallback, useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Shuffle } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { EditorLoadError, EditorLoading } from "@/components/admin/editor-page"
import { RichText } from "@/components/rich-text"
import { Button } from "@/components/ui/button"
import { PassageBox, QuestionText } from "@/components/exams/question-text"
import type { StudentPaper } from "@/lib/exams"
import { cn } from "@/lib/utils"
import api from "@/lib/api"

/** The saved paper as a student would get it. Nothing is timed, saved or marked. */
export default function PaperPreviewPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [paper, setPaper] = useState<StudentPaper | null>(null)
  const [failed, setFailed] = useState(false)
  const [at, setAt] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>({})

  const load = useCallback(() => {
    setFailed(false)
    api.get(`/exam-bank/papers/${id}/preview`)
      .then((r) => { setPaper(r.data); setAt(0); setAnswers({}) })
      .catch(() => setFailed(true))
  }, [id])
  useEffect(load, [load])

  const back = () => router.push(`/super-admin/exams/papers/${id}`)
  if (failed) return <EditorLoadError message="Could not load the preview." onBack={back} onRetry={load} />
  if (!paper) return <EditorLoading />

  // Every question in one list, so Next and Previous cross sections
  const all = paper.sections.flatMap((section) => section.questions.map((q, n) => ({ section, q, number: n + 1 })))
  const shown = all[at]

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" className="-ml-2 mb-2 text-muted-foreground" onClick={back}>
          <ArrowLeft className="h-4 w-4 mr-1.5" />Back to paper
        </Button>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold font-serif text-foreground">{paper.title}</h1>
            <p className="text-sm text-muted-foreground">
              Student preview · {paper.totals.questions} questions · {paper.totals.marks} marks
              {paper.totals.minutes && ` · ${paper.totals.minutes} minutes`}
            </p>
          </div>
          <Button variant="outline" className="border-border" onClick={load}><Shuffle className="h-4 w-4 mr-2" />Show as another student</Button>
        </div>
      </div>

      {paper.instructions && <GlassCard className="text-sm text-foreground"><RichText text={paper.instructions} /></GlassCard>}

      {!shown ? (
        <GlassCard className="py-12 text-center text-sm text-muted-foreground">This paper has no questions yet.</GlassCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_18rem] gap-6 items-start">
          <GlassCard className="min-w-0 space-y-5">
            <div className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
              <span>{shown.section.name} · Question {shown.number} of {shown.section.questions.length}</span>
              <span>+{shown.q.marks}{shown.q.negative_marks > 0 && ` / −${shown.q.negative_marks}`} marks</span>
            </div>
            {shown.q.passage && <PassageBox passage={shown.q.passage} />}
            <QuestionText text={shown.q.question} image={shown.q.image_url} />
            <div role="radiogroup" aria-label="Options" className="space-y-2">
              {shown.q.options.map((o, n) => {
                const chosen = answers[shown.q.id] === o.id
                return (
                  <button key={o.id} type="button" role="radio" aria-checked={chosen}
                    onClick={() => setAnswers({ ...answers, [shown.q.id]: o.id })}
                    className={cn("flex w-full gap-3 rounded-lg border px-4 py-3 text-left text-sm text-foreground transition-colors",
                      chosen ? "border-primary bg-primary/10" : "border-border hover:bg-secondary/40")}>
                    <span className="font-medium text-muted-foreground">{String.fromCharCode(65 + n)}</span>
                    <span className="min-w-0 break-words">{o.text}</span>
                  </button>
                )
              })}
            </div>
            <div className="flex justify-between">
              <Button variant="outline" className="border-border" disabled={at === 0} onClick={() => setAt(at - 1)}>Previous</Button>
              <Button disabled={at === all.length - 1} onClick={() => setAt(at + 1)}>Next</Button>
            </div>
          </GlassCard>

          <GlassCard className="space-y-4">
            {paper.sections.map((section, s) => (
              <div key={s} className="space-y-2">
                <p className="text-sm font-medium text-foreground">
                  {section.name}
                  {paper.timer_mode === "section" && section.duration_mins && (
                    <span className="font-normal text-muted-foreground"> · {section.duration_mins} min</span>
                  )}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {all.map((x, i) => x.section === section && (
                    <button key={x.q.id} type="button" onClick={() => setAt(i)} aria-label={`${section.name}, question ${x.number}`} aria-current={i === at}
                      className={cn("h-8 w-8 rounded-md border text-xs tabular-nums transition-colors",
                        i === at ? "border-primary bg-primary text-primary-foreground"
                          : answers[x.q.id] !== undefined ? "border-success/40 bg-success/10 text-success"
                          : "border-border text-muted-foreground hover:text-foreground")}>{x.number}</button>
                  ))}
                </div>
              </div>
            ))}
          </GlassCard>
        </div>
      )}
    </div>
  )
}
