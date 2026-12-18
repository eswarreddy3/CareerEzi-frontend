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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ExamTypesDialog } from "@/components/exams/exam-types"
import { FilterSelect, SearchBox } from "@/components/exams/question-filters"
import {
  errorText, formatWhen, PHASE_CHIP, useConductMeta, useExamBase, usePagedList, useSettled,
  type ConductMeta, type ExamSummary,
} from "@/lib/exams"
import { useAuthStore } from "@/store/authStore"
import api from "@/lib/api"

const columns = (base: string): Column<ExamSummary>[] => [
  {
    key: "title", header: "Exam", className: "whitespace-normal min-w-56",
    render: (e) => (
      <div>
        <Link href={`${base}/conduct/${e.id}`} className="text-sm font-medium text-foreground hover:text-primary">{e.title}</Link>
        <p className="text-xs text-muted-foreground">{[e.type?.name, e.college.name, e.owner_name && `Conducted by ${e.owner_name}`].filter(Boolean).join(" · ")}</p>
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

/** The same exam once more, as a new draft. */
function AgainDialog({ meta, from, onClose }: { meta: ConductMeta | null; from: ExamSummary; onClose: () => void }) {
  const router = useRouter()
  const base = useExamBase()
  const only = meta?.colleges.length === 1 ? String(meta.colleges[0].id) : ""
  const [college, setCollege] = useState(meta?.colleges.some((c) => c.id === from.college.id) ? String(from.college.id) : only)
  const [saving, setSaving] = useState(false)
  const create = async (e: FormEvent) => {
    e.preventDefault()
    if (!college) { toast.error("Choose a college"); return }
    setSaving(true)
    try {
      const { data } = await api.post(`/exam-manage/exams/${from.id}/copy`, { college_id: Number(college) })
      router.push(`${base}/conduct/${data.id}`)
    } catch (err) {
      toast.error(errorText(err, "Could not create the exam"))
      setSaving(false)
    }
  }
  return (
    <ModalForm title="Conduct Again" isOpen onClose={onClose} onSubmit={create} isLoading={saving} submitLabel="Create draft"
      description={`A new draft with the same questions and settings as "${from.title}".`}>
      <CollegeSelect meta={meta} value={college} onChange={setCollege} />
    </ModalForm>
  )
}

export function ExamsTab() {
  const { meta, reload: reloadMeta } = useConductMeta()
  const base = useExamBase()
  // The super admin conducts exams but never sees results
  const isSuperAdmin = useAuthStore((s) => s.user?.role === "super_admin")
  const [others, setOthers] = useState("")
  const canConduct = !!meta?.colleges.length && !others
  const [search, setSearch] = useState("")
  const [phase, setPhase] = useState("")
  const [college, setCollege] = useState("")
  const [type, setType] = useState("")
  const list = usePagedList<ExamSummary>("/exam-manage/exams", "exams", { search: useSettled(search), phase, college_id: college, type_id: type, others })
  const [dialog, setDialog] = useState<"types" | ExamSummary | null>(null)

  return (
    <GlassCard className="space-y-4">
      <div className="flex flex-col xl:flex-row justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <SearchBox value={search} onChange={setSearch} placeholder="Search exams..." />
          <FilterSelect label="Test type" all="All types" value={type} onChange={setType} options={(meta?.types ?? []).map((t) => ({ value: String(t.id), label: t.name }))} />
          {(meta?.colleges.length ?? 0) > 1 && <FilterSelect label="College" all="All colleges" value={college} onChange={setCollege} options={(meta?.colleges ?? []).map((c) => ({ value: String(c.id), label: c.name }))} />}
          <FilterSelect label="Status" all="Any status" value={phase} onChange={setPhase} options={Object.entries(PHASE_CHIP).map(([value, p]) => ({ value, label: p.label }))} />
          {isSuperAdmin && <FilterSelect label="Conducted by" all="By CareerEzi" value={others} onChange={setOthers} options={[{ value: "1", label: "By vendors and colleges" }]} />}
        </div>
        {canConduct && <div className="flex gap-2">
          <Button variant="outline" className="border-border" onClick={() => setDialog("types")}><Tags className="h-4 w-4 mr-2" />Test types</Button>
          <Button asChild><Link href={`${base}/new`}><Plus className="h-4 w-4 mr-2" />New exam</Link></Button>
        </div>}
      </div>
      <DataTable columns={columns(base)} data={list.rows} keyField="id" isLoading={list.loading} server={list.paging} itemLabel="exams"
        emptyMessage={list.failed ? "Could not load the exams. Please try again." : "No exams found"}
        actions={(e) => (
          <div className="flex justify-end gap-1">
            {!isSuperAdmin && e.started > 0 && (
              <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground" title="Results">
                <Link href={`${base}/conduct/${e.id}/results`} aria-label={`Results: ${e.title}`}><BarChart3 className="h-3.5 w-3.5" /></Link>
              </Button>
            )}
            {canConduct && <Button size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground" title="Conduct again" aria-label={`Conduct again: ${e.title}`}
              onClick={() => setDialog(e)}><Copy className="h-3.5 w-3.5" /></Button>}
          </div>
        )} />
      {dialog === "types" ? (
        <ExamTypesDialog types={meta?.types ?? []} onClose={() => setDialog(null)} onChanged={() => { reloadMeta(); list.reload() }} />
      ) : dialog && (
        <AgainDialog meta={meta} from={dialog} onClose={() => setDialog(null)} />
      )}
    </GlassCard>
  )
}
