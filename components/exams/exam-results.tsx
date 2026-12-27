"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { ArrowLeft, ChevronDown, Clock, Code2, Download, FileSpreadsheet, FileText, History, Loader2, MoreHorizontal, RotateCcw, Undo2 } from "lucide-react"
import { toast } from "sonner"
import { EditorLoadError, EditorLoading } from "@/components/admin/editor-page"
import { DataTable, type Column } from "@/components/data-table"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ExamReport, QuestionReport, ReportState, useExamReport } from "@/components/exams/exam-report"
import { FilterSelect, SearchBox } from "@/components/exams/question-filters"
import { StudentHistoryDialog } from "@/components/exams/student-history"
import { SimilarCode, StudentCodeDialog } from "@/components/exams/student-code"
import { StudentWrittenDialog } from "@/components/exams/student-written"
import { StudentExamDialog, type StudentAction } from "@/components/exams/student-exam-dialog"
import type { SortState } from "@/components/sort-button"
import { errorText, formatWhen, PHASE_CHIP, usePagedList, useSettled, type ExamPhase, type ExamType, type Totals } from "@/lib/exams"
import api from "@/lib/api"

interface Summary {
  title: string; type: ExamType | null; college: string; phase: ExamPhase; is_over: boolean; students_see_results: boolean
  starts_at: string; ends_at: string; totals: Totals
  invited: number; started: number; finished: number; writing: number; offline: number; can_manage: boolean; left_to_mark: number; unchecked: number; has_coding: boolean; has_written: boolean; pass_percent: number | null; passed: number | null; average: number | null; highest: number | null; lowest: number | null
  sections: { name: string; average: number | null; total: number | null }[]
  branches: { name: string; sections: string[] }[]
  /** College admins and HODs only. A vendor's exam shows as CareerEzi */
  conducted_by?: { kind: string; label: string }; for_students?: string
}

interface Row {
  user_id: number; name: string; email: string; branch: string | null; section: string | null; roll_number: string | null
  status: "not_started" | "in_progress" | "submitted"
  place: number | null; score: number | null; total: number | null
  sections: { score: number; total: number; correct: number; partial?: number; wrong: number; blank: number }[]
  /** When they ticked "I agree" to the exam rules; null for exams started before this was saved */
  agreed_at?: string | null
  started_at: string | null; submitted_at: string | null; submitted_by: "student" | "time" | "tabs" | "staff" | null
  events: Record<string, number>
  /** A program of theirs could not be checked: it has 0 marks until it is run again */
  unchecked: boolean
  /** Against the pass mark; null without one, or not finished */
  passed: boolean | null
  extra_mins: number
  /** Writing, but their page has stopped calling */
  offline: boolean
  /** What the conductor allowed this student beyond the others */
  allowed: { extra_mins: number; open_until: string | null; retake: boolean } | null
}

/** How often the page updates itself while students are writing. */
const REFRESH_MS = 20_000

const STATUS = {
  not_started: { label: "Not started", className: "chip chip-neutral" },
  in_progress: { label: "Writing", className: "chip chip-primary" },
  submitted: { label: "Finished", className: "chip chip-success" },
}

/** Things worth a look, in words. Never proof of cheating. */
function notes(r: Row): string[] {
  const n = (kind: string) => r.events[kind] ?? 0
  const times = (count: number, text: string) => (count ? [`${text} ${count}×`] : [])
  const a = r.allowed, until = a?.open_until ? ` until ${formatWhen(a.open_until)}` : ""
  return [
    ...(r.unchecked ? ["Not all answers could be checked"] : []),
    ...(a?.retake ? [`May take it again${until}${a.extra_mins ? ` with ${a.extra_mins} extra minutes` : ""}`] : until ? [`May start late${until}`] : []),
    ...(r.extra_mins ? [`${r.extra_mins} extra minutes`] : a?.extra_mins && r.status === "not_started" ? [`Will get ${a.extra_mins} extra minutes`] : []),
    ...(r.submitted_by === "tabs" ? ["Submitted for leaving the tab"] : r.submitted_by === "time" ? ["Time ran out"] : r.submitted_by === "staff" ? ["Exam was ended for everyone"] : []),
    ...times(n("tab_switch"), "Left the tab"), ...times(n("left_window"), "Used another window"), ...times(n("left_page"), "Closed the exam page"), ...times(n("left_full_screen"), "Left full screen"),
    ...(n("no_full_screen") ? ["No full screen"] : []), ...(n("no_camera") ? ["No camera"] : []), ...(n("no_mic") ? ["No mic"] : []),
    ...times(n("camera_stopped"), "Camera stopped"), ...times(n("mic_stopped"), "Mic stopped"), ...times(n("copy_blocked"), "Tried to copy"), ...times(n("paste_blocked"), "Tried to paste code"),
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
  const [result, setResult] = useState("")
  // Until one is chosen: the report once the exam is over, the students before
  const [chosenTab, setTab] = useState<string | null>(null)
  const [sort, setSort] = useState<SortState>({ key: "place", dir: "asc" })
  const [downloading, setDownloading] = useState(false)
  const [historyOf, setHistoryOf] = useState<Row | null>(null)
  const [reportKey, setReportKey] = useState(0)
  const pathname = usePathname()
  const filters = { search: useSettled(search), branch, section, result, status }
  const list = usePagedList<Row>(`/exam-results/exams/${id}/students`, "students", { ...filters, sort: sort.key, order: sort.dir }, 50)

  const load = useCallback(() => {
    setFailed(null)
    api.get(`/exam-results/exams/${id}`).then((r) => setSummary(r.data))
      .catch((err) => setFailed(err?.response?.status === 404 ? "This exam no longer exists." : "Could not load the results."))
  }, [id])
  useEffect(load, [load])

  const tab = chosenTab ?? (summary?.is_over && summary.finished ? "report" : "students")
  const report = useExamReport(id, { branch, section, result }, !!summary && tab !== "students", reportKey)

  // Live: while the exam is open or someone is writing, the page keeps itself up to date
  const [codeOf, setCodeOf] = useState<number | null>(null)
  const [writtenOf, setWrittenOf] = useState<number | null>(null)
  const [dialog, setDialog] = useState<{ row: Row; action: StudentAction } | null>(null)
  const live = !!summary && (summary.phase === "live" || summary.writing > 0 || summary.left_to_mark > 0)
  const refreshRows = useRef(list.refresh)
  refreshRows.current = list.refresh
  const refresh = useCallback(() => {
    api.get(`/exam-results/exams/${id}`).then((r) => setSummary(r.data)).catch(() => {})
    refreshRows.current()
    setReportKey((k) => k + 1)
  }, [id])
  useEffect(() => {
    if (!live) return
    const timer = setInterval(() => { if (!document.hidden) refresh() }, REFRESH_MS)
    return () => clearInterval(timer)
  }, [live, refresh])

  if (failed) return <EditorLoadError message={failed} onBack={() => router.push(back)} onRetry={load} />
  if (!summary) return <EditorLoading />

  const download = async (kind: "csv" | "xlsx" | "pdf", names = true) => {
    setDownloading(true)
    const path = { csv: "export", xlsx: "report.xlsx", pdf: "report.pdf" }[kind]
    const name = { csv: "results.csv", xlsx: "report.xlsx", pdf: "report.pdf" }[kind]
    try {
      // Every file is about the students chosen on the page; the search and status only count while their list is open
      const params = kind === "pdf" ? { branch, section, result, ...(names ? {} : { names: 0 }) } : tab === "students" ? filters : { branch, section, result }
      const { data } = await api.get(`/exam-results/exams/${id}/${path}`, { params, responseType: "blob" })
      const url = URL.createObjectURL(data)
      const a = document.createElement("a")
      a.href = url
      a.download = `${summary.title.replace(/[^\w-]+/g, "_")}_${name}`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error("Could not download the file. Please try again.")
    } finally {
      setDownloading(false)
    }
  }

  const takeBack = async (r: Row) => {
    try {
      toast.success((await api.delete(`/exam-live/exams/${id}/students/${r.user_id}/allow`)).data.message)
      refresh()
    } catch (err) {
      toast.error(errorText(err, "Could not save. Please try again."))
    }
  }
  const chosen = !!(branch || section || result)
  const showStudents = (which: string) => { setStatus(which); setSearch(""); setResult(""); setTab("students") }
  const sections = [...new Set(summary.branches.filter((b) => !branch || b.name === branch).flatMap((b) => b.sections))].sort()
  const closed = summary.phase === "ended"
  const seeCode = (r: Row) => summary.has_coding && r.status !== "not_started"
  const actions = (r: Row) => {
    const pass = !!r.allowed && (r.allowed.retake || !!r.allowed.open_until)
    const choices = [
      ...(r.status === "submitted" ? [{ label: "Exam history", icon: History, run: () => setHistoryOf(r) }] : []),
      ...(seeCode(r) ? [{ label: "See the code", icon: Code2, run: () => setCodeOf(r.user_id) }] : []),
      ...(summary.has_written && r.status === "submitted" ? [{ label: "Written answers", icon: FileText, run: () => setWrittenOf(r.user_id) }] : []),
      ...(!summary.can_manage ? [] : r.status !== "submitted" || r.allowed?.retake ? [{ label: "Extra time", icon: Clock, run: () => setDialog({ row: r, action: "time" }) }] : []),
      ...(summary.can_manage && r.status === "submitted" ? [{ label: "Allow a retake", icon: RotateCcw, run: () => setDialog({ row: r, action: "allow" }) }] : []),
      ...(summary.can_manage && r.status === "not_started" && closed ? [{ label: "Let them start late", icon: RotateCcw, run: () => setDialog({ row: r, action: "allow" }) }] : []),
      ...(summary.can_manage && pass && r.status !== "in_progress" ? [{ label: r.allowed?.retake ? "Take back the retake" : "Take back the late start", icon: Undo2, run: () => takeBack(r) }] : []),
    ]
    if (!choices.length) return null
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground" aria-label={`Actions for ${r.name}`}><MoreHorizontal className="h-4 w-4" /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {choices.map(({ label, icon: Icon, run }) => <DropdownMenuItem key={label} onSelect={run}><Icon className="h-4 w-4 mr-2" />{label}</DropdownMenuItem>)}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  const marks = (n: number | null) => (n === null ? "–" : n)
  const figures: [string, React.ReactNode][] = [
    ["Students", summary.invited], ["Started", summary.started], ["Finished", summary.finished],
    ...(live ? [["Writing", summary.writing - summary.offline], ["Disconnected", <span key="off" className={summary.offline ? "text-warning" : undefined}>{summary.offline}</span>]] as [string, React.ReactNode][] : []),
    ["Average", marks(summary.average)], ["Highest", marks(summary.highest)], ["Lowest", marks(summary.lowest)],
    ...(summary.pass_percent !== null ? [[`Passed (${summary.pass_percent}%)`, summary.passed ?? 0]] as [string, React.ReactNode][] : []),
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
    {
      key: "score", header: "Marks", render: (r) => (r.status === "submitted" ? (
        <span className="whitespace-nowrap">
          <span className="font-semibold text-foreground">{r.score} / {r.total}</span>
          {r.passed !== null && <Badge variant="outline" className={`chip ml-2 ${r.passed ? "chip-success" : "chip-danger"}`}>{r.passed ? "Passed" : "Not passed"}</Badge>}
        </span>
      ) : "–"),
    },
    ...summary.sections.map((s, n): Column<Row> => ({
      key: `section-${n}`, header: s.name,
      render: (r) => (r.sections[n] ? <span title={`${r.sections[n].correct} right, ${r.sections[n].partial ? `${r.sections[n].partial} partly right, ` : ""}${r.sections[n].wrong} wrong, ${r.sections[n].blank} blank`}>{r.sections[n].score}</span> : "–"),
    })),
    { key: "status", header: "Status", render: (r) => (r.offline ? <Badge variant="outline" className="chip chip-warning">Disconnected</Badge>
      : <Badge variant="outline" className={STATUS[r.status].className}>{STATUS[r.status].label}</Badge>) },
    { key: "agreed", header: "Agreed to the rules", className: "whitespace-nowrap text-xs text-muted-foreground", render: (r) => (r.agreed_at ? formatWhen(r.agreed_at) : "–") },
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
            {summary.conducted_by && (
              <p className="text-sm text-muted-foreground">Conducted by {summary.conducted_by.label}{summary.for_students && <> · For {summary.for_students}</>}</p>
            )}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="border-border" disabled={downloading}>
                {downloading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}Download<ChevronDown className="h-4 w-4 ml-1.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {chosen && <p className="px-2 py-1.5 text-xs text-muted-foreground">Only the students chosen below</p>}
              <DropdownMenuItem onSelect={() => download("xlsx")} disabled={!summary.finished}><FileSpreadsheet className="h-4 w-4 mr-2" />Full report (Excel)</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => download("pdf")} disabled={!summary.finished}><FileText className="h-4 w-4 mr-2" />Report for the college (PDF)</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => download("pdf", false)} disabled={!summary.finished}><FileText className="h-4 w-4 mr-2" />The same without student names (PDF)</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => download("csv")}><Download className="h-4 w-4 mr-2" />Student list (CSV)</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {!summary.is_over && "Students can still take this exam, so ranks and averages can change. "}
          {live && "This page updates by itself. "}
          {summary.students_see_results ? "Students can see their own result." : "Students can't see their result yet."}
        </p>
        {summary.left_to_mark > 0 && (
          <p role="status" className="mt-1 text-sm text-warning">
            {summary.left_to_mark} {summary.left_to_mark === 1 ? "paper is" : "papers are"} still being marked: programs or written answers are waiting to be checked, or a question was changed. Marks and ranks can change for a few minutes.
          </p>
        )}
        {summary.unchecked > 0 && (
          <p role="status" className="mt-1 text-sm text-danger">
            Answers of {summary.unchecked} {summary.unchecked === 1 ? "student" : "students"} could not be checked. They have 0 marks for now, and the students can&apos;t see their result.{" "}
            {summary.can_manage ? 'Open "See the code" or "Written answers" in their row and choose "Check again" or "Mark again". ' : "Whoever conducted the exam can have them checked again. "}
            {status !== "unchecked" && <button type="button" className="underline" onClick={() => showStudents("unchecked")}>Show them</button>}
          </p>
        )}
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <TabsList className="mr-auto bg-secondary/50">
            <TabsTrigger value="report">Report</TabsTrigger>
            <TabsTrigger value="questions">Questions</TabsTrigger>
            <TabsTrigger value="students">Students</TabsTrigger>
          </TabsList>
          {summary.branches.length > 1 && (
            <FilterSelect label="Branch" all="All branches" value={branch} onChange={(b) => { setBranch(b); setSection("") }} options={summary.branches.map((b) => ({ value: b.name, label: b.name }))} className="min-w-36 flex-1 sm:w-40 sm:flex-none" />
          )}
          {sections.length > 0 && <FilterSelect label="Section" all="All sections" value={section} onChange={setSection} options={sections.map((s) => ({ value: s, label: `Section ${s}` }))} className="min-w-36 flex-1 sm:w-40 sm:flex-none" />}
          {summary.pass_percent !== null && (
            <FilterSelect label="Result" all="Any result" value={result} onChange={setResult} options={[{ value: "passed", label: "Passed" }, { value: "not_passed", label: "Not passed" }]} className="min-w-36 flex-1 sm:w-40 sm:flex-none" />
          )}
          {chosen && <Button variant="ghost" size="sm" onClick={() => { setBranch(""); setSection(""); setResult("") }}>Clear</Button>}
        </div>
        <TabsContent value="report">
          <ReportState {...report} onRetry={report.retry} filtered={chosen}>
            {(r) => <ExamReport examId={id} report={r} onQuestions={() => setTab("questions")} onRefresh={() => setReportKey((k) => k + 1)} onAbsent={() => showStudents("not_started")} onBranch={branch && section ? undefined : (b, s) => { setBranch(b); setSection(s) }} />}
          </ReportState>
        </TabsContent>
        <TabsContent value="questions">
          <ReportState {...report} onRetry={report.retry} filtered={chosen}>{(r) => <QuestionReport report={r} filtered={chosen} />}</ReportState>
        </TabsContent>
        <TabsContent value="students" className="space-y-6">
      <GlassCard className="space-y-5">
        <dl className="grid grid-cols-3 gap-4 text-center sm:grid-cols-4 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
          {figures.map(([label, value]) => (
            <div key={label}>
              <dd className="text-2xl font-bold tabular-nums text-foreground">{value}</dd>
              <dt className="text-xs text-muted-foreground">{label}</dt>
            </div>
          ))}
        </dl>
        {chosen && <p className="text-center text-xs text-muted-foreground">These figures are about all students. The report has them for the students you chose.</p>}
        {summary.finished > 0 && summary.sections.length > 1 && (
          <ul className="space-y-2 border-t border-border pt-4">
            {summary.sections.map((s, n) => {
              const percent = s.total ? Math.max(0, Math.round((100 * (s.average ?? 0)) / s.total)) : 0
              return (
                <li key={n} className="flex items-center gap-3 text-sm">
                  <span className="w-32 truncate text-foreground sm:w-48">{s.name}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-secondary"><span className="block h-full rounded-full bg-primary" style={{ width: `${percent}%` }} /></span>
                  <span className="w-36 text-right tabular-nums text-muted-foreground">average {s.average} / {s.total}</span>
                </li>
              )
            })}
          </ul>
        )}
      </GlassCard>
      <GlassCard className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <SearchBox value={search} onChange={setSearch} placeholder="Search name or roll number..." />
          <FilterSelect label="Status" all="Any status" value={status} onChange={setStatus} options={[...Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label })), { value: "offline", label: "Disconnected" },
            ...(summary.has_coding || summary.has_written ? [{ value: "unchecked", label: "Not checked" }] : [])]} />
        </div>
        <DataTable columns={columns} data={list.rows} keyField="user_id" isLoading={list.loading} itemLabel="students" actions={actions}
          server={{ ...list.paging, sort, onSortChange: setSort }}
          emptyMessage={list.failed ? "Could not load the students. Please try again." : "No students found"} />
        <p className="text-xs text-muted-foreground">Notes show what the browser reported. They are a reason to ask, not proof of cheating.{live && " Disconnected means their exam page stopped responding: closed, or no internet. Their timer keeps running."}</p>
      </GlassCard>
      {summary.has_coding && summary.finished > 1 && <SimilarCode examId={id} />}
        </TabsContent>
      </Tabs>
      {historyOf && (
        <StudentHistoryDialog userId={historyOf.user_id} name={historyOf.name} onClose={() => setHistoryOf(null)}
          examLink={(examId) => pathname.replace(new RegExp(`/${id}(/|$)`), `/${examId}$1`)} />
      )}
      {writtenOf !== null && <StudentWrittenDialog examId={id} userId={writtenOf} onClose={() => setWrittenOf(null)} onChanged={refresh} />}
      {codeOf !== null && <StudentCodeDialog examId={id} userId={codeOf} canManage={summary.can_manage} onClose={() => setCodeOf(null)} onChanged={refresh} />}
      {dialog && (
        <StudentExamDialog url={`/exam-live/exams/${id}/students/${dialog.row.user_id}`} name={dialog.row.name} status={dialog.row.status}
          action={dialog.action} closed={closed} onClose={() => setDialog(null)} onDone={refresh} />
      )}
    </div>
  )
}
