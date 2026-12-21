"use client"

import { ExamTabs } from "@/components/exams/exam-tabs"
import { ExamProgress } from "@/components/exams/exam-progress"
import { ExamsTab } from "@/components/exams/exams-tab"
import { PapersTab } from "@/components/exams/papers-tab"
import { can, EXAMS_CONDUCT } from "@/lib/permissions"
import { useAuthStore } from "@/store/authStore"

export default function ExamBankPage() {
  const canConduct = useAuthStore((s) => can(s.user, EXAMS_CONDUCT))
  // The super admin does not see results of students
  const seesResults = useAuthStore((s) => s.user?.role === "exam_manager")
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-serif text-foreground">Exams</h1>
        <p className="text-muted-foreground mt-1">
          Questions and papers used only in exams. Students never see them while practising.
        </p>
      </div>
      <ExamTabs questions="Question bank" tabs={[
        ...(canConduct ? [{ key: "exams", label: "Exams", body: <ExamsTab /> }] : []),
        ...(seesResults ? [{ key: "progress", label: "Progress", body: <ExamProgress examLink={(id) => `/super-admin/exams/conduct/${id}/results`} /> }] : []),
        { key: "papers", label: "Papers", body: <PapersTab /> },
      ]} />
    </div>
  )
}
