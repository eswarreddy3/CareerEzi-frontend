"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Download, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { EditorLoadError, EditorLoading } from "@/components/admin/editor-page"
import { DataTable, type Column } from "@/components/data-table"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FilterSelect, SearchBox } from "@/components/exams/question-filters"
import type { SortState } from "@/components/sort-button"
import { formatWhen, PHASE_CHIP, usePagedList, useSettled, type ExamPhase, type ExamType, type Totals } from "@/lib/exams"
import api from "@/lib/api"

interface Summary {
  title: string; type: ExamType | null; college: string; phase: ExamPhase; is_over: boolean; students_see_results: boolean
  starts_at: string; ends_at: string; totals: Totals
  invited: number; started: number; finished: number; average: number | null; highest: number | null; lowest: number | null
  sections: { name: string; average: number | null; total: number | null }[]
  branches: { name: string; sections: string[] }[]
}

interface Row {
  user_id: number; name: string; email: string; branch: string | null; section: string | null; roll_number: string | null
  status: "not_started" | "in_progress" | "submitted"
  place: number | null; score: number | null; total: number | null
  sections: { score: number; total: number; correct: number; wrong: number; blank: number }[]
  started_at: string | null; submitted_at: string | null; submitted_by: "student" | "time" | "tabs" | null
  events: Record<string, number>
}

const STATUS = {
  not_started: { label: "Not started", className: "chip chip-neutral" },
  in_progress: { label: "Writing", className: "chip chip-primary" },
  submitted: { label: "Finished", className: "chip chip-success" },
}

/** Things worth a look, in words. Never proof of cheating. */
function notes(r: Row): string[] {
  const n = (kind: string) => r.events[kind] ?? 0
  const times = (count: number, text: string) => (count ? [`${text} ${count}×`] : [])
  return [
    ...(r.submitted_by === "tabs" ? ["Submitted for leaving the tab"] : r.submitted_by === "time" ? ["Time ran out"] : []),
    ...times(n("tab_switch"), "Left the tab"), ...times(n("left_full_screen"), "Left full screen"),
    ...(n("no_full_screen") ? ["No full screen"] : []), ...(n("no_camera") ? ["No camera"] : []), ...(n("no_mic") ? ["No mic"] : []),
    ...times(n("camera_stopped"), "Camera stopped"), ...times(n("mic_stopped"), "Mic stopped"), ...times(n("copy_blocked"), "Tried to copy"),
  ]
}

/** One exam's results. `back` is the list this was opened from. */
export function ExamResults({ id, back }: { id: string; back: string }) {
  const router = useRouter()
  const [summary, setSummary] = useState<Summary | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [branch, setBranch] = useState("")
  const [section, setSection] = useState("")
  const [status, setStatus] = useState("")
  const [sort, setSort] = useState<SortState>({ key: "place", dir: "asc" })
  const [downloading, setDownloading] = useState(false)
  const filters = { search: useSettled(search), branch, section, status }
  const list = usePagedList<Row>(`/exam-results/exams/${id}/students`, "students", { ...filters, sort: sort.key, order: sort.dir }, 50)

  const load = useCallback(() => {
    setFailed(null)
    api.get(`/exam-results/exams/${id}`).then((r) => setSummary(r.data))
      .catch((err) => setFailed(err?.response?.status === 404 ? "This exam no longer exists." : "Could not load the results."))
  }, [id])
  useEffect(load, [load])

  if (failed) return <EditorLoadError message={failed} onBack={() => router.push(back)} onRetry={load} />
  if (!summary) return <EditorLoading />

  const download = async () => {
    setDownloading(true)
    try {
      const { data } = await api.get(`/exam-results/exams/${id}/export`, { params: filters, responseType: "blob" })
      const url = URL.createObjectURL(data)
      const a = document.createElement("a")
      a.href = url
      a.download = `${summary.title.replace(/[^\w-]+/g, "_")}_results.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error("Could not download the results")
    } finally {
      setDownloading(false)
    }
  }

  const marks = (n: number | null) => (n === null ? "–" : n)
  const figures: [string, React.ReactNode][] = [
    ["Students", summary.invited], ["Started", summary.started], ["Finished", summary.finished],
    ["Average", marks(summary.average)], ["Highest", marks(summary.highest)], ["Lowest", marks(summary.lowest)],
  ]
  const columns: Column<Row>[] = [
    { key: "place", header: "Rank", sortable: true, render: (r) => r.place ?? "–" },
    {
      key: "name", header: "Student", sortable: true, className: "min-w-44",
      render: (r) => (
        <div>
          <p className="text-sm font-medium text-foreground">{r.name}</p>
          <p className="text-xs text-muted-foreground">{[r.roll_number, r.branch, r.section].filter(Boolean).join(" · ")}</p>
        </div>
      ),
    },
    { key: "score", header: "Marks", render: (r) => (r.status === "submitted" ? <span className="font-semibold text-foreground">{r.score} / {r.total}</span> : "–") },
    ...summary.sections.map((s, n): Column<Row> => ({
      key: `section-${n}`, header: s.name,
      render: (r) => (r.sections[n] ? <span title={`${r.sections[n].correct} right, ${r.sections[n].wrong} wrong, ${r.sections[n].blank} blank`}>{r.sections[n].score}</span> : "–"),
    })),
    { key: "status", header: "Status", render: (r) => <Badge variant="outline" className={STATUS[r.status].className}>{STATUS[r.status].label}</Badge> },
    { key: "notes", header: "Notes", className: "whitespace-normal min-w-48 text-xs text-muted-foreground", render: (r) => notes(r).join(", ") },
  ]

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" className="-ml-2 mb-2 text-muted-foreground" onClick={() => router.push(back)}><ArrowLeft className="h-4 w-4 mr-1.5" />Back</Button>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold font-serif text-foreground">{summary.title}</h1>
              <Badge variant="outline" className={PHASE_CHIP[summary.phase].className}>{PHASE_CHIP[summary.phase].label}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {[summary.type?.name, summary.college, `${formatWhen(summary.starts_at)} to ${formatWhen(summary.ends_at)}`].filter(Boolean).join(" · ")}
            </p>
          </div>
          <Button variant="outline" className="border-border" onClick={download} disabled={downloading}>
            {downloading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}Download CSV
          </Button>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {!summary.is_over && "Students can still take this exam, so ranks and averages can change. "}
          {summary.students_see_results ? "Students can see their own result." : "Students can't see their result yet."}
        </p>
      </div>

      <GlassCard className="space-y-5">
        <dl className="grid grid-cols-3 gap-4 text-center sm:grid-cols-6">
          {figures.map(([label, value]) => (
            <div key={label}>
              <dd className="text-2xl font-bold tabular-nums text-foreground">{value}</dd>
              <dt className="text-xs text-muted-foreground">{label}</dt>
            </div>
          ))}
        </dl>
        {summary.finished > 0 && summary.sections.length > 1 && (
          <ul className="space-y-2 border-t border-border pt-4">
            {summary.sections.map((s, n) => {
              const percent = s.total ? Math.max(0, Math.round((100 * (s.average ?? 0)) / s.total)) : 0
              return (
                <li key={n} className="flex items-center gap-3 text-sm">
                  <span className="w-32 truncate text-foreground sm:w-48">{s.name}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-secondary"><span className="block h-full rounded-full bg-primary" style={{ width: `${percent}%` }} /></span>
                  <span className="w-28 text-right tabular-nums text-muted-foreground">average {s.average} / {s.total}</span>
                </li>
              )
            })}
          </ul>
        )}
      </GlassCard>

      <GlassCard className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <SearchBox value={search} onChange={setSearch} placeholder="Search name or roll number..." />
          {summary.branches.length > 1 && (
            <FilterSelect label="Branch" all="All branches" value={branch} onChange={(b) => { setBranch(b); setSection("") }} options={summary.branches.map((b) => ({ value: b.name, label: b.name }))} />
          )}
          <FilterSelect label="Section" all="All sections" value={section} onChange={setSection}
            options={[...new Set(summary.branches.filter((b) => !branch || b.name === branch).flatMap((b) => b.sections))].sort().map((s) => ({ value: s, label: `Section ${s}` }))} />
          <FilterSelect label="Status" all="Any status" value={status} onChange={setStatus} options={Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label }))} />
        </div>
        <DataTable columns={columns} data={list.rows} keyField="user_id" isLoading={list.loading} itemLabel="students"
          server={{ ...list.paging, sort, onSortChange: setSort }}
          emptyMessage={list.failed ? "Could not load the students. Please try again." : "No students found"} />
        <p className="text-xs text-muted-foreground">Notes show what the browser reported. They are a reason to ask, not proof of cheating.</p>
      </GlassCard>
    </div>
  )
}
