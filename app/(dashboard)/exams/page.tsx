"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { CalendarClock, ChevronRight, ClipboardCheck, Clock } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { FilterSelect } from "@/components/exams/question-filters"
import { examHref, formatWhen, STATE_CHIP, type ExamType, type StudentExam } from "@/lib/exams"
import api from "@/lib/api"

function ExamCard({ exam }: { exam: StudentExam }) {
  const state = STATE_CHIP[exam.state]
  return (
    <Link href={examHref(exam)} className="block">
      <GlassCard hover className="flex items-center gap-4 p-5">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-foreground">{exam.title}</h3>
            {exam.type && <Badge variant="outline" className="chip chip-primary">{exam.type.name}</Badge>}
            <Badge variant="outline" className={state.className}>{exam.results_open ? "Result ready" : state.label}</Badge>
          </div>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{exam.totals.questions} questions, {exam.totals.marks} marks, {exam.totals.minutes} minutes</span>
            <span className="flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" />
              {exam.state === "upcoming" ? `Opens ${formatWhen(exam.starts_at)}` : `Start by ${formatWhen(exam.ends_at)}`}
            </span>
          </p>
        </div>
        <ChevronRight className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
      </GlassCard>
    </Link>
  )
}

const GROUPS: { title: string; states: StudentExam["state"][] }[] = [
  { title: "Open now", states: ["in_progress", "open"] },
  { title: "Upcoming", states: ["upcoming"] },
  { title: "Past", states: ["submitted", "missed"] },
]

export default function ExamsPage() {
  const [exams, setExams] = useState<StudentExam[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [type, setType] = useState("")
  const load = useCallback(() => {
    setFailed(false)
    api.get("/exams").then((r) => setExams(r.data)).catch(() => setFailed(true))
  }, [])
  useEffect(load, [load])

  const types = new Map<number, ExamType>()
  for (const e of exams ?? []) if (e.type) types.set(e.type.id, e.type)
  const shown = (exams ?? []).filter((e) => !type || String(e.type?.id) === type)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold font-serif text-foreground">Exams</h1>
          <p className="text-muted-foreground mt-1">Tests given to you by your college, and your results.</p>
        </div>
        {types.size > 1 && (
          <FilterSelect label="Test type" all="All types" value={type} onChange={setType} options={[...types.values()].map((t) => ({ value: String(t.id), label: t.name }))} />
        )}
      </div>
      {failed ? (
        <GlassCard className="space-y-3 py-12 text-center text-sm text-muted-foreground">
          <p>Could not load your exams.</p><Button onClick={load}>Try again</Button>
        </GlassCard>
      ) : !exams ? (
        <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
      ) : shown.length === 0 ? (
        <GlassCard className="py-16 text-center">
          <ClipboardCheck className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No exams yet. They appear here when your college gives you one.</p>
        </GlassCard>
      ) : GROUPS.map(({ title, states }) => {
        const group = shown.filter((e) => states.includes(e.state))
        return group.length > 0 && (
          <section key={title} className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">{title}</h2>
            {group.map((e) => <ExamCard key={e.id} exam={e} />)}
          </section>
        )
      })}
    </div>
  )
}
