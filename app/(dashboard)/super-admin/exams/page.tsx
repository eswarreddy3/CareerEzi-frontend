"use client"

import { ExamTabs } from "@/components/exams/exam-tabs"
import { ExamsTab } from "@/components/exams/exams-tab"
import { PapersTab } from "@/components/exams/papers-tab"
import { can, EXAMS_CONDUCT } from "@/lib/permissions"
import { useAuthStore } from "@/store/authStore"

export default function ExamBankPage() {
  const canConduct = useAuthStore((s) => can(s.user, EXAMS_CONDUCT))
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
        { key: "papers", label: "Papers", body: <PapersTab /> },
      ]} />
    </div>
  )
}
