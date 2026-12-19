import { ExamResultsTable } from "@/components/exams/exam-results-list"
import { OwnExams } from "@/components/exams/own-exams"

export default function ExamsPage() {
  return <OwnExams subtitle="Exams given to students of your branch." results={<ExamResultsTable base="/branch-admin/exams" />} />
}
