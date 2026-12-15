"use client"

import { useCallback, useEffect, useState } from "react"
import { ClipboardCheck } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { FilterSelect } from "@/components/exams/question-filters"
import { isOpenNow, StudentExamCard } from "@/components/exams/student-exam-card"
import { type ExamType, type StudentExam } from "@/lib/exams"
import api from "@/lib/api"

const GROUPS: { title: string; has: (e: StudentExam) => boolean }[] = [
  { title: "Open now", has: isOpenNow },
  { title: "Upcoming", has: (e) => e.state === "upcoming" },
  { title: "Past", has: (e) => !isOpenNow(e) && e.state !== "upcoming" },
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

  // By name: two conductors can each have a type with the same name
  const types = new Map<string, ExamType>()
  for (const e of exams ?? []) if (e.type) types.set(e.type.name.toLowerCase(), e.type)
  const shown = (exams ?? []).filter((e) => !type || e.type?.name.toLowerCase() === type.toLowerCase())

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold font-serif text-foreground">Exams</h1>
          <p className="text-muted-foreground mt-1">Tests given to you by your college, and your results.</p>
        </div>
        {types.size > 1 && (
          <FilterSelect label="Test type" all="All types" value={type} onChange={setType} options={[...types.values()].map((t) => ({ value: t.name, label: t.name }))} />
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
      ) : GROUPS.map(({ title, has }) => {
        const group = shown.filter(has)
        if (title === "Upcoming") group.reverse()          // the list is newest first; here the next one comes first
        return group.length > 0 && (
          <section key={title} className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">{title}</h2>
            {group.map((e) => <StudentExamCard key={e.id} exam={e} />)}
          </section>
        )
      })}
    </div>
  )
}
