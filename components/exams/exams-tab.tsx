"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, BarChart3, CalendarClock, Copy, FileCheck2, ListChecks, PencilLine, Plus, Radio, Tags } from "lucide-react"
import { toast } from "sonner"
import { AdminStatCard, SectionHeading, adminCardColor } from "@/components/admin-stat-card"
import { ModalForm } from "@/components/modal-form"
import { PaginationBar } from "@/components/pagination-bar"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CARD_LINK, CardGrid, EdgeCard, inWords, Num, PHASE_EDGE, PhaseBadge, plural, StatusPills, TurnoutBar, useLiveRefresh } from "@/components/exams/card-parts"
import { ExamTypesDialog } from "@/components/exams/exam-types"
import { FilterSelect, SearchBox } from "@/components/exams/question-filters"
import {
  errorText, formatWhen, PHASE_CHIP, useConductMeta, useExamBase, usePagedList, useSettled,
  type ConductMeta, type ExamPhase, type ExamSummary,
} from "@/lib/exams"
import { useAuthStore } from "@/store/authStore"
import api from "@/lib/api"
import { cn } from "@/lib/utils"

/** The four figures at the top are also the status filter. */
const FIGURES = [
  { phase: "live", index: 2, icon: Radio, sub: "Students can write now" },
  { phase: "upcoming", index: 0, icon: CalendarClock, sub: "Scheduled, not open yet" },
  { phase: "draft", index: 3, icon: PencilLine, sub: "Students can't see these" },
  { phase: "ended", index: 1, icon: FileCheck2, sub: "Finished exams" },
] as const

function when(e: ExamSummary) {
  if (!e.starts_at || !e.ends_at) return e.phase === "draft" ? "Date not chosen yet" : "No date"
  if (e.phase === "live") return `Closes ${inWords(e.ends_at)}, ${formatWhen(e.ends_at)}`
  if (e.phase === "upcoming") return `Opens ${inWords(e.starts_at)}, ${formatWhen(e.starts_at)}`
  return `${formatWhen(e.starts_at)} to ${formatWhen(e.ends_at)}`
}

function ExamCard({ exam: e, base, index, results, onAgain }: { exam: ExamSummary; base: string; index: number; results: boolean; onAgain?: () => void }) {
  return (
    <EdgeCard index={index} edge={PHASE_EDGE[e.phase]}>
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2"><PhaseBadge phase={e.phase} />{e.type && <span className="text-xs text-muted-foreground">{e.type.name}</span>}</div>
        <h3 className="font-semibold leading-snug text-foreground transition-colors group-hover:text-primary"><Link href={`${base}/conduct/${e.id}`} className={CARD_LINK}>{e.title}</Link></h3>
        <p className="text-xs text-muted-foreground">{[e.college.name, e.owner_name && `Conducted by ${e.owner_name}`].filter(Boolean).join(" · ")}</p>
        <p className="flex items-center gap-1.5 text-xs text-soft-foreground"><CalendarClock className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />{when(e)}</p>
      </div>
      <div className="mt-auto space-y-3">
        {e.phase === "live" || e.phase === "ended" || e.started > 0 ? <TurnoutBar invited={e.invited} started={e.started} finished={e.finished} /> : (
          <p className="text-sm text-soft-foreground">{[plural(e.totals.questions, "question"), e.totals.minutes && `${e.totals.minutes} minutes`, e.phase === "upcoming" && e.invited !== undefined && `${plural(e.invited, "student")} invited`].filter(Boolean).join(" · ")}</p>
        )}
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1 text-xs font-medium text-primary" aria-hidden>
            {e.phase === "draft" ? "Open the draft" : "Open this exam"}<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
          </span>
          <div className="relative z-10 flex gap-1">
            {results && <Button asChild size="sm" variant="outline" className="h-8 border-border"><Link href={`${base}/conduct/${e.id}/results`} aria-label={`Results: ${e.title}`}><BarChart3 className="mr-1.5 h-3.5 w-3.5" />Results</Link></Button>}
            {onAgain && <Button size="sm" variant="ghost" className="h-8 text-soft-foreground" aria-label={`Conduct again: ${e.title}`} onClick={onAgain}><Copy className="mr-1.5 h-3.5 w-3.5" />Conduct again</Button>}
          </div>
        </div>
      </div>
    </EdgeCard>
  )
}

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
  const list = usePagedList<ExamSummary>("/exam-manage/exams", "exams", { search: useSettled(search), phase, college_id: college, type_id: type, others }, 10)
  const [dialog, setDialog] = useState<"types" | ExamSummary | null>(null)

  const counts = (list.data?.phases ?? {}) as Partial<Record<ExamPhase, number>>
  const all = Object.values(counts).reduce((sum, n) => sum + n, 0)
  useLiveRefresh((counts.live ?? 0) > 0, list.refresh)
  const clear = () => { setSearch(""); setPhase(""); setCollege(""); setType("") }

  return (
    <div className="space-y-6">
      <div role="group" aria-label="Exams by status" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {FIGURES.map((f, i) => (
          <button key={f.phase} type="button" aria-pressed={phase === f.phase} onClick={() => setPhase(phase === f.phase ? "" : f.phase)}
            className={cn("rounded-2xl text-left outline-none ring-offset-2 ring-offset-background focus-visible:ring-2 focus-visible:ring-primary", phase === f.phase && "ring-2 ring-primary")}>
            <AdminStatCard index={f.index} icon={f.icon} label={PHASE_CHIP[f.phase].label} value={<Num value={counts[f.phase] ?? 0} />} sub={f.sub} delay={i * 0.07} badge={phase === f.phase ? "Shown below" : undefined} />
          </button>
        ))}
      </div>

      <section className="space-y-4">
        <SectionHeading icon={ListChecks} color={adminCardColor(6)} title={phase ? `${PHASE_CHIP[phase as ExamPhase].label}: exams` : "Exams"} subtitle="Choose one to change it, or to see who is writing"
          right={canConduct && <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" className="border-border" onClick={() => setDialog("types")}><Tags className="mr-2 h-4 w-4" />Test types</Button>
            {base === "/super-admin/exams" && <Button asChild><Link href={`${base}/new`}><Plus className="mr-2 h-4 w-4" />New exam</Link></Button>}
          </div>} />
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <StatusPills value={phase} onChange={setPhase} options={[{ value: "", label: "All", count: all }, ...(counts.cancelled || phase === "cancelled" ? [{ value: "cancelled", label: "Cancelled", count: counts.cancelled ?? 0 }] : [])]} />
          <div className="flex flex-wrap gap-2">
            <SearchBox value={search} onChange={setSearch} placeholder="Search exams..." />
            <FilterSelect label="Test type" all="All types" value={type} onChange={setType} options={(meta?.types ?? []).map((t) => ({ value: String(t.id), label: t.name }))} />
            {(meta?.colleges.length ?? 0) > 1 && <FilterSelect label="College" all="All colleges" value={college} onChange={setCollege} options={(meta?.colleges ?? []).map((c) => ({ value: String(c.id), label: c.name }))} />}
            {isSuperAdmin && <FilterSelect label="Conducted by" all="By CareerEzi" value={others} onChange={setOthers} options={[{ value: "1", label: "By vendors, colleges and HODs" }]} />}
          </div>
        </div>
        <CardGrid loading={list.loading} failed={list.failed} empty={!list.rows.length} noun="exam" chosen={!!(search || phase || college || type)} onRetry={list.reload} onClear={clear}>
          {list.rows.map((e, i) => <ExamCard key={e.id} exam={e} base={base} index={i} results={!isSuperAdmin && e.started > 0} onAgain={canConduct ? () => setDialog(e) : undefined} />)}
        </CardGrid>
        <PaginationBar {...list.paging} disabled={list.loading} itemLabel="exams" />
      </section>
      {dialog === "types" ? (
        <ExamTypesDialog types={meta?.types ?? []} onClose={() => setDialog(null)} onChanged={() => { reloadMeta(); list.reload() }} />
      ) : dialog && (
        <AgainDialog meta={meta} from={dialog} onClose={() => setDialog(null)} />
      )}
    </div>
  )
}
