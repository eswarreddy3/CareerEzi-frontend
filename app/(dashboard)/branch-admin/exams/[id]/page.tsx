"use client"

import { useParams } from "next/navigation"
import { ExamResults } from "@/components/exams/exam-results"

export default function ExamResultsPage() {
  const { id } = useParams<{ id: string }>()
  return <ExamResults id={id} back="/branch-admin/exams" />
}
