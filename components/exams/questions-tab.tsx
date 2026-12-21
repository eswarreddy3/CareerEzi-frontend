"use client"

import { useCallback, useEffect, useState } from "react"
import { AlertTriangle, Archive, ArchiveRestore, ListChecks, Pencil, Plus, Sparkles, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { DataTable, type Column } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FilterSelect, NO_FILTERS, QuestionFilters } from "@/components/exams/question-filters"
import { QuestionDialog } from "@/components/exams/question-dialog"
import { flagText } from "@/components/exams/exam-report"
import { UploadQuestionsDialog } from "@/components/exams/upload-questions-dialog"
import { SecondLook, VariantsDialog } from "@/components/exams/variants-dialog"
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

interface VariantTotals { made: number; approved: number; rejected: number; cost_usd: number; each_usd: number | null }

/** How useful the AI versions were, for the people who approve them. */
function Usefulness({ t }: { t: VariantTotals }) {
  const seen = t.approved + t.rejected
  return (
    <p className="text-xs text-muted-foreground">
      So far AI wrote {t.made}: {t.approved} approved, {t.rejected} deleted, {Math.max(0, t.made - seen)} to check.
      {seen > 0 && ` ${Math.round((100 * t.approved) / seen)}% of those checked were usable.`}
      {t.each_usd !== null && ` Cost: $${t.cost_usd.toFixed(2)} in all, about $${t.each_usd.toFixed(4)} each.`}
    </p>
  )
}

export function QuestionsTab() {
  const { meta, reload: reloadMeta } = useExamMeta()
  const [filters, setFilters] = useState(NO_FILTERS)
  const [status, setStatus] = useState("")
  const [quality, setQuality] = useState("")
  const settled = useSettled(filters)
  const list = usePagedList<ExamQuestion>("/exam-bank/questions", "questions", { ...settled, status, quality })
  const [dialog, setDialog] = useState<"new" | "upload" | ExamQuestion | null>(null)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)
  const [versionsOf, setVersionsOf] = useState<ExamQuestion | null>(null)
  const [ai, setAi] = useState<{ drafts: number; available: boolean; totals?: VariantTotals } | null>(null)
  const loadAi = useCallback(() => { api.get("/exam-bank/variants").then((r) => setAi(r.data)).catch(() => {}) }, [])
  useEffect(loadAi, [loadAi])

  const refresh = () => { list.reload(); reloadMeta(); loadAi() }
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
          <FilterSelect label="Status" all="In use" value={status} className="w-full sm:w-36"
            options={[...(ai?.drafts || status === "draft" ? [{ value: "draft", label: `AI drafts (${ai?.drafts ?? 0})` }] : []), { value: "retired", label: "Retired" }]} onChange={setStatus} />
          <FilterSelect label="In exams" all="Any" value={quality} className="w-full sm:w-44" onChange={setQuality}
            options={[{ value: "flagged", label: "Needs a look" }, { value: "used", label: "Taken in an exam" }]} />
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Button variant="outline" className="border-border" onClick={() => setDialog("upload")}>
            <Upload className="h-4 w-4 mr-2" />Upload CSV
          </Button>
          <Button onClick={() => setDialog("new")}><Plus className="h-4 w-4 mr-2" />Add question</Button>
        </div>
      </div>

      {status !== "draft" && !!ai?.drafts && meta?.can_publish && (
        <p className="flex flex-wrap items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-4 py-2 text-sm text-foreground">
          <Sparkles className="h-4 w-4 text-warning" aria-hidden />{ai.drafts} {ai.drafts === 1 ? "question" : "questions"} written by AI {ai.drafts === 1 ? "waits" : "wait"} for approval.
          <Button variant="link" size="sm" className="h-auto p-0" onClick={() => setStatus("draft")}>Check them</Button>
        </p>
      )}
      {status === "draft" && ai?.totals && ai.totals.made > 0 && <Usefulness t={ai.totals} />}

      <DataTable
        columns={[...questionColumns, {
          key: "papers", header: "Papers", render: (q) => <span className="text-sm text-muted-foreground">{q.papers}</span>,
        }, {
          key: "quality", header: "In exams", className: "whitespace-normal min-w-40",
          render: (q) => q.is_draft ? <SecondLook q={q} /> : !q.quality ? <span className="text-xs text-muted-foreground">Not taken yet</span> : (
            <div className="text-xs">
              <p className="text-foreground">{q.quality.percent ?? "–"}% right <span className="text-muted-foreground">· {q.quality.shown} students, {q.quality.exams} {q.quality.exams === 1 ? "exam" : "exams"}</span></p>
              {q.quality.flags.map((f) => (
                <p key={f} className={f === "check_key" || f === "reversed" ? "flex gap-1 text-danger" : "flex gap-1 text-warning"}>
                  <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />{flagText(f, q.quality!.popular)}
                </p>
              ))}
            </div>
          ),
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
              {q.is_draft && button("Compare and approve", <ListChecks className="h-3.5 w-3.5 text-primary" />, () => setVersionsOf(q))}
              {!q.is_draft && q.is_active && q.can_vary && ai?.available && button("Make AI versions", <Sparkles className="h-3.5 w-3.5" />, () => setVersionsOf(q))}
              {button("Edit", <Pencil className="h-3.5 w-3.5" />, () => setDialog(q))}
              {!q.is_active && !q.is_draft ? button("Use again", <ArchiveRestore className="h-3.5 w-3.5" />, () => setActive(q, true))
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
      {versionsOf && <VariantsDialog question={versionsOf} meta={meta} onClose={() => setVersionsOf(null)} onChanged={refresh} />}
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
    </GlassCard>
  )
}
