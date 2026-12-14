"use client"

import { useParams } from "next/navigation"
import { PaperPreview } from "@/components/exams/paper-preview"

export default function ExamPreviewPage() {
  const { id } = useParams<{ id: string }>()
  return <PaperPreview url={`/exam-manage/exams/${id}/preview`} back={`/super-admin/exams/conduct/${id}`} />
}
