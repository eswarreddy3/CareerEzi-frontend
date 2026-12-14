"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { BarChart3, Copy, Plus, Tags } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { ModalForm } from "@/components/modal-form"
import { DataTable, type Column } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ExamTypesDialog, TypeSelect } from "@/components/exams/exam-types"
import { FilterSelect, SearchBox } from "@/components/exams/question-filters"
import {
  errorText, formatWhen, PHASE_CHIP, useConductMeta, usePagedList, useSettled,
  type ConductMeta, type ExamSummary, type ExamType, type PaperSummary,
} from "@/lib/exams"
import { useAuthStore } from "@/store/authStore"
import api from "@/lib/api"

const href = (e: { id: number }) => `/super-admin/exams/conduct/${e.id}`

const columns: Column<ExamSummary>[] = [
  {
    key: "title", header: "Exam", className: "whitespace-normal min-w-56",
    render: (e) => (
      <div>
        <Link href={href(e)} className="text-sm font-medium text-foreground hover:text-primary">{e.title}</Link>
        <p className="text-xs text-muted-foreground">{[e.type?.name, e.college.name].filter(Boolean).join(" · ")}</p>
      </div>
    ),
  },
  { key: "starts_at", header: "Opens", render: (e) => formatWhen(e.starts_at) },
  { key: "ends_at", header: "Closes", render: (e) => formatWhen(e.ends_at) },
  { key: "started", header: "Started / finished", render: (e) => `${e.started} / ${e.finished}` },
  { key: "phase", header: "Status", render: (e) => <Badge variant="outline" className={PHASE_CHIP[e.phase].className}>{PHASE_CHIP[e.phase].label}</Badge> },
]

function CollegeSelect({ meta, value, onChange }: { meta: ConductMeta | null; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor="exam-college">College</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id="exam-college" className="w-full"><SelectValue placeholder="Choose a college" /></SelectTrigger>
        <SelectContent>{(meta?.colleges ?? []).map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  )
}

/** A new exam from a ready paper, or from an earlier exam when `from` is given. */
function NewExamDialog({ meta, from, onClose }: { meta: ConductMeta | null; from: ExamSummary | null; onClose: () => void }) {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const papers = usePagedList<PaperSummary>("/exam-bank/papers", "papers", { status: "ready", search: useSettled(search) }, 10)
  const [paper, setPaper] = useState("")
  const [college, setCollege] = useState(from ? String(from.college.id) : "")
  const [type, setType] = useState<ExamType | null>(null)
  const [saving, setSaving] = useState(false)

  const create = async (e: FormEvent) => {
    e.preventDefault()
    if (!college || (!from && !paper)) { toast.error(from ? "Choose a college" : "Choose a paper and a college"); return }
    setSaving(true)
    try {
      const { data } = from
        ? await api.post(`/exam-manage/exams/${from.id}/copy`, { college_id: Number(college) })
        : await api.post("/exam-manage/exams", { paper_id: Number(paper), college_id: Number(college), type_id: type?.id ?? null })
      router.push(href(data))
    } catch (err) {
      toast.error(errorText(err, "Could not create the exam"))
      setSaving(false)
    }
  }
  return (
    <ModalForm title={from ? "Conduct Again" : "New Exam"} isOpen onClose={onClose} onSubmit={create} isLoading={saving} submitLabel="Create draft"
      description={from ? `A new draft with the same questions and settings as "${from.title}".` : "You choose the students, time and settings next. Students see nothing until you schedule it."}>
      {!from && (
        <div className="space-y-2">
          <Label>Paper</Label>
          <SearchBox value={search} onChange={setSearch} placeholder="Search ready papers..." />
          <RadioGroup value={paper} onValueChange={setPaper} aria-label="Paper" className="max-h-56 gap-0 overflow-y-auto rounded-lg border border-border">
            {papers.rows.map((p) => (
              <label key={p.id} className="flex cursor-pointer items-center gap-3 border-b border-border px-3 py-2 last:border-0 hover:bg-secondary/40">
                <RadioGroupItem value={String(p.id)} />
                <span className="min-w-0">
                  <span className="block truncate text-sm text-foreground">{p.title}</span>
                  <span className="block text-xs text-muted-foreground">{p.totals.questions} questions · {p.totals.marks} marks · {p.totals.minutes} min</span>
                </span>
              </label>
            ))}
            {!papers.loading && papers.rows.length === 0 && (
              <p className="px-3 py-6 text-center text-sm text-muted-foreground">{papers.failed ? "Could not load the papers" : "No ready papers found"}</p>
            )}
          </RadioGroup>
          {papers.paging.total > papers.rows.length && <p className="text-xs text-muted-foreground">Showing {papers.rows.length} of {papers.paging.total}. Search to find others.</p>}
        </div>
      )}
      <CollegeSelect meta={meta} value={college} onChange={setCollege} />
      {!from && <TypeSelect id="new-exam-type" types={meta?.types ?? []} value={type} onChange={setType} />}
    </ModalForm>
  )
}

export function ExamsTab() {
  const { meta, reload: reloadMeta } = useConductMeta()
  // The super admin conducts exams but never sees results
  const seesResults = useAuthStore((s) => s.user?.role === "exam_manager")
  const [search, setSearch] = useState("")
  const [phase, setPhase] = useState("")
  const [college, setCollege] = useState("")
  const [type, setType] = useState("")
  const list = usePagedList<ExamSummary>("/exam-manage/exams", "exams", { search: useSettled(search), phase, college_id: college, type_id: type })
  const [dialog, setDialog] = useState<"new" | "types" | ExamSummary | null>(null)

  return (
    <GlassCard className="space-y-4">
      <div className="flex flex-col xl:flex-row justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <SearchBox value={search} onChange={setSearch} placeholder="Search exams..." />
          <FilterSelect label="Test type" all="All types" value={type} onChange={setType} options={(meta?.types ?? []).map((t) => ({ value: String(t.id), label: t.name }))} />
          <FilterSelect label="College" all="All colleges" value={college} onChange={setCollege} options={(meta?.colleges ?? []).map((c) => ({ value: String(c.id), label: c.name }))} />
          <FilterSelect label="Status" all="Any status" value={phase} onChange={setPhase} options={Object.entries(PHASE_CHIP).map(([value, p]) => ({ value, label: p.label }))} />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="border-border" onClick={() => setDialog("types")}><Tags className="h-4 w-4 mr-2" />Test types</Button>
          <Button onClick={() => setDialog("new")}><Plus className="h-4 w-4 mr-2" />New exam</Button>
        </div>
      </div>
      <DataTable columns={columns} data={list.rows} keyField="id" isLoading={list.loading} server={list.paging} itemLabel="exams"
        emptyMessage={list.failed ? "Could not load the exams. Please try again." : "No exams found"}
        actions={(e) => (
          <div className="flex justify-end gap-1">
            {seesResults && e.started > 0 && (
              <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground" title="Results">
                <Link href={`${href(e)}/results`} aria-label={`Results: ${e.title}`}><BarChart3 className="h-3.5 w-3.5" /></Link>
              </Button>
            )}
            <Button size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground" title="Conduct again" aria-label={`Conduct again: ${e.title}`}
              onClick={() => setDialog(e)}><Copy className="h-3.5 w-3.5" /></Button>
          </div>
        )} />
      {dialog === "types" ? (
        <ExamTypesDialog types={meta?.types ?? []} onClose={() => setDialog(null)} onChanged={() => { reloadMeta(); list.reload() }} />
      ) : dialog && (
        <NewExamDialog meta={meta} from={dialog === "new" ? null : dialog} onClose={() => setDialog(null)} />
      )}
    </GlassCard>
  )
}
