"use client"

import { useState } from "react"
import { Archive, ArchiveRestore, Pencil, Plus, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { DataTable, type Column } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FilterSelect, NO_FILTERS, QuestionFilters } from "@/components/exams/question-filters"
import { QuestionDialog } from "@/components/exams/question-dialog"
import { UploadQuestionsDialog } from "@/components/exams/upload-questions-dialog"
import { DIFFICULTY_CHIP, errorText, useExamMeta, usePagedList, useSettled, type ExamQuestion } from "@/lib/exams"
import api from "@/lib/api"

export const questionColumns: Column<ExamQuestion>[] = [
  {
    key: "question", header: "Question", className: "whitespace-normal min-w-64",
    render: (q) => (
      <div className="max-w-xl">
        <p className="text-sm text-foreground line-clamp-2">{q.question}</p>
        <p className="text-xs text-muted-foreground line-clamp-1">
          Answer: {q.options[q.correct_index ?? -1]}{q.set && ` · Passage: ${q.set.title}`}
        </p>
      </div>
    ),
  },
  {
    key: "topic", header: "Topic",
    render: (q) => (
      <div>
        <p className="text-sm text-foreground">{q.topic}</p>
        <p className="text-xs text-muted-foreground">{q.category}{q.sub_topic && ` · ${q.sub_topic}`}</p>
      </div>
    ),
  },
  { key: "difficulty", header: "Level", render: (q) => <Badge variant="outline" className={DIFFICULTY_CHIP[q.difficulty]}>{q.difficulty}</Badge> },
]

export function QuestionsTab() {
  const { meta, reload: reloadMeta } = useExamMeta()
  const [filters, setFilters] = useState(NO_FILTERS)
  const [status, setStatus] = useState("")
  const settled = useSettled(filters)
  const list = usePagedList<ExamQuestion>("/exam-bank/questions", "questions", { ...settled, status })
  const [dialog, setDialog] = useState<"new" | "upload" | ExamQuestion | null>(null)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)

  const refresh = () => { list.reload(); reloadMeta() }
  const run = async (action: Promise<unknown>, done: string) => {
    setConfirm(null)
    try {
      await action
      toast.success(done)
      refresh()
    } catch (err) {
      toast.error(errorText(err, "Something went wrong. Please try again."))
    }
  }
  const setActive = (q: ExamQuestion, is_active: boolean) =>
    run(api.patch(`/exam-bank/questions/${q.id}`, { is_active }), is_active ? "Question is back in use" : "Question retired")

  return (
    <GlassCard className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <QuestionFilters meta={meta} value={filters} onChange={setFilters} />
          <FilterSelect label="Status" all="In use" value={status} className="w-full sm:w-32"
            options={[{ value: "retired", label: "Retired" }]} onChange={setStatus} />
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Button variant="outline" className="border-border" onClick={() => setDialog("upload")}>
            <Upload className="h-4 w-4 mr-2" />Upload CSV
          </Button>
          <Button onClick={() => setDialog("new")}><Plus className="h-4 w-4 mr-2" />Add question</Button>
        </div>
      </div>

      <DataTable
        columns={[...questionColumns, {
          key: "papers", header: "Papers", render: (q) => <span className="text-sm text-muted-foreground">{q.papers}</span>,
        }]}
        data={list.rows} keyField="id" isLoading={list.loading} server={list.paging} itemLabel="questions"
        emptyMessage={list.failed ? "Could not load the questions. Please try again." : "No questions found"}
        actions={(q) => {
          const button = (label: string, icon: React.ReactNode, onClick: () => void) => (
            <Button size="sm" variant="ghost" title={label} aria-label={`${label}: ${q.question.slice(0, 60)}`}
              className="h-7 px-2 text-muted-foreground" onClick={onClick}>{icon}</Button>
          )
          return (
            <div className="flex justify-end gap-1">
              {button("Edit", <Pencil className="h-3.5 w-3.5" />, () => setDialog(q))}
              {!q.is_active ? button("Use again", <ArchiveRestore className="h-3.5 w-3.5" />, () => setActive(q, true))
                : q.papers ? button("Retire", <Archive className="h-3.5 w-3.5" />, () => setConfirm({
                    title: "Retire question?", label: "Retire", tone: "warning", run: () => setActive(q, false),
                    text: "It can't be added to new papers. Draft papers that use it need a replacement before they can be made ready.",
                  }))
                : button("Delete", <Trash2 className="h-3.5 w-3.5" />, () => setConfirm({
                    title: "Delete question?", label: "Delete", tone: "danger", text: "This can't be undone.",
                    run: () => run(api.delete(`/exam-bank/questions/${q.id}`), "Question deleted"),
                  }))}
            </div>
          )
        }}
      />

      {dialog === "upload" && <UploadQuestionsDialog onClose={() => setDialog(null)} onUploaded={refresh} />}
      {dialog && dialog !== "upload" && (
        <QuestionDialog question={dialog === "new" ? null : dialog} meta={meta} onClose={() => setDialog(null)} onSaved={refresh} />
      )}
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
    </GlassCard>
  )
}
