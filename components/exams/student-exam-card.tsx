"use client"

import Link from "next/link"
import { CalendarClock, ChevronRight, Clock } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { examHref, formatWhen, STATE_CHIP, type StudentExam } from "@/lib/exams"

/** The student can write it now: open, started, or allowed again. */
export const isOpenNow = (e: StudentExam) => e.state === "in_progress" || e.state === "open" || e.can_retake

export function StudentExamCard({ exam }: { exam: StudentExam }) {
  const state = STATE_CHIP[exam.state]
  return (
    <Link href={examHref(exam)} className="block">
      <GlassCard hover className="flex items-center gap-4 p-5">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-foreground">{exam.title}</h3>
            {exam.type && <Badge variant="outline" className="chip chip-primary">{exam.type.name}</Badge>}
            <Badge variant="outline" className={state.className}>{exam.can_retake ? "You may take it again" : exam.results_open ? "Result ready" : state.label}</Badge>
          </div>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{exam.totals.questions} questions, {exam.totals.marks} marks, {exam.totals.minutes} minutes</span>
            <span className="flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" />
              {exam.state === "in_progress" ? "Started, the timer is running" : exam.state === "upcoming" ? `Opens ${formatWhen(exam.starts_at)}` : `Start by ${formatWhen(exam.ends_at)}`}
            </span>
          </p>
        </div>
        <ChevronRight className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
      </GlassCard>
    </Link>
  )
}
