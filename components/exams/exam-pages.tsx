"use client"

// Small pages that are the same for the CareerEzi team, vendors and college admins.
import { useParams } from "next/navigation"
import { ExamResults } from "@/components/exams/exam-results"
import { PaperPreview } from "@/components/exams/paper-preview"
import { useExamBase } from "@/lib/exams"

export function ExamPreviewPage() {
  const { id } = useParams<{ id: string }>()
  return <PaperPreview url={`/exam-manage/exams/${id}/preview`} back={`${useExamBase()}/conduct/${id}`} />
}

export function PaperPreviewPage() {
  const { id } = useParams<{ id: string }>()
  return <PaperPreview url={`/exam-bank/papers/${id}/preview`} back={`${useExamBase()}/papers/${id}`} />
}

/** Results of an exam this person conducted. */
export function ConductedResultsPage() {
  const { id } = useParams<{ id: string }>()
  return <ExamResults id={id} back={`${useExamBase()}/conduct/${id}`} />
}
