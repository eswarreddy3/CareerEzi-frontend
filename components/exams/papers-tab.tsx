"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Copy, Eye, Plus } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { ModalForm } from "@/components/modal-form"
import { TextField } from "@/components/admin/text-field"
import { DataTable, type Column } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FilterSelect, SearchBox } from "@/components/exams/question-filters"
import { errorText, STATUS_CHIP, useExamMeta, usePagedList, useSettled, type PaperSummary } from "@/lib/exams"
import api from "@/lib/api"

const href = (p: { id: number }) => `/super-admin/exams/papers/${p.id}`

const columns: Column<PaperSummary>[] = [
  {
    key: "title", header: "Paper", className: "whitespace-normal min-w-56",
    render: (p) => (
      <div>
        <Link href={href(p)} className="text-sm font-medium text-foreground hover:text-primary">{p.title}</Link>
        <p className="text-xs text-muted-foreground">{[p.company?.name, ...p.sections].filter(Boolean).join(" · ") || "No sections yet"}</p>
      </div>
    ),
  },
  { key: "questions", header: "Questions", render: (p) => p.totals.questions },
  { key: "marks", header: "Marks", render: (p) => p.totals.marks },
  { key: "minutes", header: "Time", render: (p) => (p.totals.minutes ? `${p.totals.minutes} min` : "Not set") },
  { key: "status", header: "Status", render: (p) => <Badge variant="outline" className={STATUS_CHIP[p.status].className}>{STATUS_CHIP[p.status].label}</Badge> },
]

function NewPaperDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [title, setTitle] = useState("")
  const [saving, setSaving] = useState(false)
  const create = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    setSaving(true)
    try {
      const { data } = await api.post("/exam-bank/papers", { title })
      router.push(href(data))
    } catch (err) {
      toast.error(errorText(err, "Could not create the paper"))
      setSaving(false)
    }
  }
  return (
    <ModalForm title="New Paper" isOpen onClose={onClose} onSubmit={create} isLoading={saving} submitLabel="Create">
      <TextField id="paper-title" label="Title" placeholder="TCS Style Mock 1" maxLength={200} required autoFocus
        value={title} onChange={(e) => setTitle(e.target.value)} />
    </ModalForm>
  )
}

export function PapersTab() {
  const { meta } = useExamMeta()
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("")
  const [company, setCompany] = useState("")
  const list = usePagedList<PaperSummary>("/exam-bank/papers", "papers", { search: useSettled(search), status, company_id: company })
  const [creating, setCreating] = useState(false)

  const copy = async (p: PaperSummary) => {
    try {
      await api.post(`/exam-bank/papers/${p.id}/copy`)
      toast.success(`Copied as "Copy of ${p.title}"`)
      list.reload()
    } catch (err) {
      toast.error(errorText(err, "Could not copy the paper"))
    }
  }

  return (
    <GlassCard className="space-y-4">
      <div className="flex flex-col lg:flex-row justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <SearchBox value={search} onChange={setSearch} placeholder="Search papers..." />
          <FilterSelect label="Company" all="All companies" value={company} onChange={setCompany}
            options={(meta?.companies ?? []).map((c) => ({ value: String(c.id), label: c.name }))} />
          <FilterSelect label="Status" all="Draft and ready" value={status} onChange={setStatus}
            options={Object.entries(STATUS_CHIP).map(([value, s]) => ({ value, label: s.label }))} />
        </div>
        <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4 mr-2" />New paper</Button>
      </div>
      <DataTable columns={columns} data={list.rows} keyField="id" isLoading={list.loading} server={list.paging} itemLabel="papers"
        emptyMessage={list.failed ? "Could not load the papers. Please try again." : "No papers found"}
        actions={(p) => (
          <div className="flex justify-end gap-1">
            <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground" title="Preview">
              <Link href={`${href(p)}/preview`} aria-label={`Preview: ${p.title}`}><Eye className="h-3.5 w-3.5" /></Link>
            </Button>
            <Button size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground" title="Make a copy" aria-label={`Copy: ${p.title}`}
              onClick={() => copy(p)}><Copy className="h-3.5 w-3.5" /></Button>
          </div>
        )} />
      {creating && <NewPaperDialog onClose={() => setCreating(false)} />}
    </GlassCard>
  )
}
