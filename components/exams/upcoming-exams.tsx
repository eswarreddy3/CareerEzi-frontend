"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ChevronRight, FileCheck2 } from "lucide-react"
import { SectionHeading, adminCardColor } from "@/components/admin-stat-card"
import { isOpenNow, StudentExamCard } from "@/components/exams/student-exam-card"
import type { StudentExam } from "@/lib/exams"
import api from "@/lib/api"

const SHOWN = 3

/** Started first, then open (closing soonest first), then upcoming (opening soonest first). */
const rank = (e: StudentExam) => (e.state === "in_progress" ? 0 : isOpenNow(e) ? 1 : 2)
const when = (e: StudentExam) => Date.parse(isOpenNow(e) ? e.ends_at : e.starts_at)

/** On the student dashboard: exams they can write now or soon. Nothing at all when there are none. */
export function UpcomingExams() {
  const [exams, setExams] = useState<StudentExam[]>([])
  useEffect(() => {
    api.get<StudentExam[]>("/exams")
      .then((r) => setExams(r.data.filter((e) => isOpenNow(e) || e.state === "upcoming").sort((a, b) => rank(a) - rank(b) || when(a) - when(b))))
      .catch(() => {})          // the Exams page says so when this fails
  }, [])
  if (!exams.length) return null
  const more = exams.length - SHOWN
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <SectionHeading icon={FileCheck2} color={adminCardColor(3)} title="Your exams" subtitle="Open now and coming up" />
        <Link href="/exams" className="flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline">
          {more > 0 ? `${more} more` : "All exams"}<ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      {exams.slice(0, SHOWN).map((e) => <StudentExamCard key={e.id} exam={e} />)}
    </section>
  )
}
