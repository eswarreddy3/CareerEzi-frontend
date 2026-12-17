"use client"

import { useState } from "react"
import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { DataTable, type Column } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FilterSelect, NO_FILTERS, QuestionFilters } from "@/components/exams/question-filters"
import { WrittenQuestionDialog } from "@/components/exams/written-question-dialog"
import { DIFFICULTY_CHIP, errorText, useExamMeta, usePagedList, useSettled, type ExamQuestion } from "@/lib/exams"
import api from "@/lib/api"

type Kind = "essay" | "speaking"

/** One line about how the answer is given */
export function writtenSummary(q: Pick<ExamQuestion, "kind" | "task">): string {
  const t = q.task ?? {}
  if (q.kind === "essay") return `Essay · ${t.min_words ?? "?"}–${t.max_words ?? "?"} words`
  if (t.mode === "read") return `Read aloud · ${t.speak_seconds ?? "?"} s`
  return `Speak on a topic · ${t.prep_seconds ?? 0} s to prepare, ${t.speak_seconds ?? "?"} s to speak`
}

export const writtenColumns: Column<ExamQuestion>[] = [
  {
    key: "question", header: "Question", className: "whitespace-normal min-w-56",
    render: (q) => (
      <div className="max-w-xl">
        <p className="text-sm text-foreground line-clamp-2">{q.question}</p>
        <p className="text-xs text-muted-foreground">{writtenSummary(q)}</p>
      </div>
    ),
  },
  { key: "topic", header: "Topic", render: (q) => <span className="text-sm text-foreground">{q.topic}</span> },
  { key: "difficulty", header: "Level", render: (q) => <Badge variant="outline" className={DIFFICULTY_CHIP[q.difficulty]}>{q.difficulty}</Badge> },
]

/** Essays and spoken-English questions, marked by AI after the exam. */
export function WrittenTab() {
  const { meta, reload: reloadMeta } = useExamMeta()
  const [kind, setKind] = useState<Kind>("essay")
  const [filters, setFilters] = useState(NO_FILTERS)
  const [status, setStatus] = useState("")
  const list = usePagedList<ExamQuestion>("/exam-bank/questions", "questions", { ...useSettled(filters), status, kind })
  const [editing, setEditing] = useState<ExamQuestion | "new" | null>(null)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)

  const changed = () => { list.reload(); reloadMeta() }
  const run = async (action: Promise<unknown>, done: string) => {
    setConfirm(null)
    try {
      await action
      toast.success(done)
      changed()
    } catch (err) {
      toast.error(errorText(err, "Something went wrong. Please try again."))
    }
  }
  const setActive = (q: ExamQuestion, is_active: boolean) =>
    run(api.patch(`/exam-bank/questions/${q.id}`, { is_active }), is_active ? "Question is back in use" : "Question retired")

  return (
    <GlassCard className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Marked by AI after the exam, so a college needs <span className="text-foreground">Exam AI marking</span> to use them.
        Spoken answers are turned into text in the student&apos;s browser (Chrome or Edge); no recording is kept.
        Reading a passage aloud is marked by rules and costs nothing.
      </p>
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Select value={kind} onValueChange={(v: Kind) => { setKind(v); setFilters(NO_FILTERS) }}>
            <SelectTrigger aria-label="Kind" className="w-full sm:w-40"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="essay">Essays</SelectItem><SelectItem value="speaking">Spoken English</SelectItem></SelectContent>
          </Select>
          <QuestionFilters meta={meta} value={filters} onChange={setFilters} written />
          <FilterSelect label="Status" all="In use" value={status} className="w-full sm:w-32"
            options={[{ value: "retired", label: "Retired" }]} onChange={setStatus} />
        </div>
        <Button className="flex-shrink-0" onClick={() => setEditing("new")}><Plus className="h-4 w-4 mr-2" />Add question</Button>
      </div>
      <DataTable
        columns={[...writtenColumns, { key: "papers", header: "Papers", render: (q) => <span className="text-sm text-muted-foreground">{q.papers}</span> }]}
        data={list.rows} keyField="id" isLoading={list.loading} server={list.paging} itemLabel="questions"
        emptyMessage={list.failed ? "Could not load the questions. Please try again." : kind === "essay" ? "No essay questions yet" : "No spoken English questions yet"}
        actions={(q) => {
          const button = (label: string, icon: React.ReactNode, onClick: () => void) => (
            <Button size="sm" variant="ghost" title={label} aria-label={`${label}: ${q.question.slice(0, 60)}`} className="h-7 px-2 text-muted-foreground" onClick={onClick}>{icon}</Button>
          )
          return (
            <div className="flex justify-end gap-1">
              {button("Edit", <Pencil className="h-3.5 w-3.5" />, () => setEditing(q))}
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
      {editing && (
        <WrittenQuestionDialog question={editing === "new" ? null : editing} kind={kind} meta={meta}
          onClose={() => setEditing(null)} onSaved={(q) => { if (q.kind !== kind) setKind(q.kind as Kind); changed() }} />
      )}
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
    </GlassCard>
  )
}
