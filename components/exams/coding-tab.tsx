"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Archive, ArchiveRestore, Pencil, Plus, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { DataTable, type Column } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FilterSelect, NO_FILTERS, QuestionFilters } from "@/components/exams/question-filters"
import { UploadCodingDialog } from "@/components/exams/upload-coding-dialog"
import { DIFFICULTY_CHIP, errorText, useExamBase, useExamMeta, usePagedList, useSettled, type ExamQuestion } from "@/lib/exams"
import { LANGUAGE_NAMES } from "@/lib/exam-code"
import api from "@/lib/api"

export function TestedBadge({ tested }: { tested: boolean }) {
  return <Badge variant="outline" className={tested ? "chip chip-success" : "chip chip-warning"}>{tested ? "Tested" : "Not tested"}</Badge>
}

export const codingColumns: Column<ExamQuestion>[] = [
  {
    key: "title", header: "Problem", className: "whitespace-normal min-w-56",
    render: (q) => (
      <div className="max-w-xl">
        <p className="text-sm text-foreground">{q.title}</p>
        <p className="text-xs text-muted-foreground">{q.code?.languages.map((l) => LANGUAGE_NAMES[l]).join(", ")} · {q.code?.tests} tests</p>
      </div>
    ),
  },
  { key: "topic", header: "Topic", render: (q) => <span className="text-sm text-foreground">{q.topic}</span> },
  { key: "difficulty", header: "Level", render: (q) => <Badge variant="outline" className={DIFFICULTY_CHIP[q.difficulty]}>{q.difficulty}</Badge> },
  { key: "tested", header: "Check", render: (q) => <TestedBadge tested={!!q.code?.tested} /> },
]

/** Coding problems for exams. Writing one is a page of its own (problem-editor.tsx). */
export function CodingTab() {
  const router = useRouter()
  const base = useExamBase()
  const { meta, reload: reloadMeta } = useExamMeta()
  const [filters, setFilters] = useState(NO_FILTERS)
  const [status, setStatus] = useState("")
  const list = usePagedList<ExamQuestion>("/exam-bank/questions", "questions", { ...useSettled(filters), status, kind: "coding" })
  const [uploading, setUploading] = useState(false)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)

  const run = async (action: Promise<unknown>, done: string) => {
    setConfirm(null)
    try {
      await action
      toast.success(done)
      list.reload()
      reloadMeta()
    } catch (err) {
      toast.error(errorText(err, "Something went wrong. Please try again."))
    }
  }
  const setActive = (q: ExamQuestion, is_active: boolean) =>
    run(api.patch(`/exam-bank/questions/${q.id}`, { is_active }), is_active ? "Problem is back in use" : "Problem retired")

  return (
    <GlassCard className="space-y-4">
      {meta && !meta.compiler_ready && (
        <p role="status" className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-2.5 text-sm text-foreground">
          The compiler server is not connected yet. You can write problems, but they can&apos;t be tested or used in an exam until it is.
        </p>
      )}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <QuestionFilters meta={meta} value={filters} onChange={setFilters} coding />
          <FilterSelect label="Status" all="In use" value={status} className="w-full sm:w-32"
            options={[{ value: "retired", label: "Retired" }]} onChange={setStatus} />
        </div>
        <div className="flex flex-shrink-0 gap-2">
          <Button variant="outline" className="border-border" onClick={() => setUploading(true)}><Upload className="h-4 w-4 mr-2" />Upload</Button>
          <Button onClick={() => router.push(`${base}/coding/new`)}><Plus className="h-4 w-4 mr-2" />Add problem</Button>
        </div>
      </div>
      <DataTable
        columns={[...codingColumns, { key: "papers", header: "Papers", render: (q) => <span className="text-sm text-muted-foreground">{q.papers}</span> }]}
        data={list.rows} keyField="id" isLoading={list.loading} server={list.paging} itemLabel="problems"
        emptyMessage={list.failed ? "Could not load the problems. Please try again." : "No coding problems found"}
        actions={(q) => {
          const button = (label: string, icon: React.ReactNode, onClick: () => void) => (
            <Button size="sm" variant="ghost" title={label} aria-label={`${label}: ${q.title}`} className="h-7 px-2 text-muted-foreground" onClick={onClick}>{icon}</Button>
          )
          return (
            <div className="flex justify-end gap-1">
              {button("Edit", <Pencil className="h-3.5 w-3.5" />, () => router.push(`${base}/coding/${q.id}`))}
              {!q.is_active ? button("Use again", <ArchiveRestore className="h-3.5 w-3.5" />, () => setActive(q, true))
                : q.papers ? button("Retire", <Archive className="h-3.5 w-3.5" />, () => setConfirm({
                    title: "Retire problem?", label: "Retire", tone: "warning", run: () => setActive(q, false),
                    text: "It can't be added to new papers. Draft papers that use it need a replacement before they can be made ready.",
                  }))
                : button("Delete", <Trash2 className="h-3.5 w-3.5" />, () => setConfirm({
                    title: "Delete problem?", label: "Delete", tone: "danger", text: "This can't be undone.",
                    run: () => run(api.delete(`/exam-bank/questions/${q.id}`), "Problem deleted"),
                  }))}
            </div>
          )
        }}
      />
      {uploading && <UploadCodingDialog onClose={() => setUploading(false)} onChanged={() => { list.reload(); reloadMeta() }} />}
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
    </GlassCard>
  )
}
