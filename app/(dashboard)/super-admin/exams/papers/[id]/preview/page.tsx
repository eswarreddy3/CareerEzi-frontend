"use client"

import { useParams } from "next/navigation"
import { PaperPreview } from "@/components/exams/paper-preview"

export default function PaperPreviewPage() {
  const { id } = useParams<{ id: string }>()
  return <PaperPreview url={`/exam-bank/papers/${id}/preview`} back={`/super-admin/exams/papers/${id}`} />
}
