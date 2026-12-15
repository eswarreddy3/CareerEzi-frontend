import { ExamResultsTable } from "@/components/exams/exam-results-list"
import { OwnExams } from "@/components/exams/own-exams"

export default function ExamsPage() {
  return <OwnExams subtitle="Every exam given to your college's students." results={<ExamResultsTable base="/admin/exams" />} />
}
