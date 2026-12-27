"use client"

import { useEffect, useMemo, useState } from "react"
import { AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, CheckCircle2, ChevronDown, Download, FileSpreadsheet, FileText, GitBranch, IdCard, Info, LineChart as LineIcon, Loader2, TrendingUp, UserCheck, Users } from "lucide-react"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"
import { toast } from "sonner"
import { AdminStatCard, IconTile, adminCardColor } from "@/components/admin-stat-card"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import { ChartContainer, ChartTooltip } from "@/components/ui/chart"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Num, plural } from "@/components/exams/card-parts"
import { FilterSelect } from "@/components/exams/question-filters"
import { StudentHistoryDialog } from "@/components/exams/student-history"
import api from "@/lib/api"
import { downloadReportCards } from "@/lib/exams"
import { cn } from "@/lib/utils"

type Trend = "up" | "down" | "same" | null
/** null: not invited to that exam */
type Mark = number | "absent" | null
interface Student {
  user_id: number; name: string; roll_number: string | null; branch: string | null; section: string | null
  percents: Mark[]; took: number; missed: number; average_percent: number | null; move: number | null; trend: Trend
}
interface Choices {
  colleges: { id: number; name: string }[]; college_id: number | null
  offered: { id: number; title: string; starts_at: string }[]
}
interface Progress extends Choices {
  exams: { id: number; title: string; type: string | null; starts_at: string; invited: number; took: number; average_percent: number | null
    /** Every student of the exam, when this report is about some of them */
    everyone_percent: number | null; pass_percent: number | null; pass_rate: number | null }[]
  students: Student[]; took_any: number; average_percent: number | null; attendance_percent: number | null
  by: "branch" | "section"
  groups: { name: string; students: number; percents: (number | null)[]; average_percent: number | null; move: number | null; trend: Trend }[]
  compared: number; improved: number; slipped: number
  lists: Record<"improved" | "slipped" | "missing" | "weak", number[]>
  missing: number; weak: number
  topics: { category: string; topic: string; before: number; after: number; change: number }[]
  summary: { points: { tone: "good" | "watch" | "info"; text: string }[]; actions: string[] }
  filters: { branches: { name: string; sections: string[] }[]; sections: string[]; years: number[] }
}
type Answer = Progress | (Choices & { exams: [] })
const hasFigures = (a: Answer): a is Progress => a.exams.length > 0

const PERIODS = [{ value: "90", label: "Last 3 months" }, { value: "180", label: "Last 6 months" }, { value: "365", label: "Last year" }]
const ROWS = 15, FEW_TOPICS = 8
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
const pct = (n: number | null) => (n === null ? "–" : `${n}%`)
const TONE = {
  good: { icon: CheckCircle2, className: "text-success", label: "Good" },
  watch: { icon: AlertTriangle, className: "text-warning", label: "Look at this" },
  info: { icon: Info, className: "text-primary", label: "" },
} as const

/** Up or down against the others, never by colour alone. */
function TrendMark({ trend, move }: { trend: Trend; move: number | null }) {
  if (!trend || move === null) return <span className="text-muted-foreground">–</span>
  const [Icon, tone, word] = trend === "up" ? [ArrowUpRight, "text-success", "moved up"] as const
    : trend === "down" ? [ArrowDownRight, "text-danger", "moved down"] as const : [ArrowRight, "text-muted-foreground", "about the same"] as const
  return (
    <span className={cn("relative inline-flex items-center gap-1 whitespace-nowrap tabular-nums", tone)}>
      <Icon className="h-4 w-4" aria-hidden />{move > 0 && "+"}{move}<span className="sr-only">points, {word}</span>
    </span>
  )
}

function Head({ icon, color, title, note }: { icon: typeof Users; color: number; title: string; note: string }) {
  return (
    <div className="mb-4 flex items-center gap-2.5">
      <IconTile icon={icon} color={adminCardColor(color)} />
      <div><h3 className="font-serif font-semibold text-foreground">{title}</h3><p className="text-xs text-muted-foreground">{note}</p></div>
    </div>
  )
}

function StudentList({ title, note, ids, total, people, right, onOpen }: {
  title: string; note: string; ids: number[]; total?: number; people: Map<number, Student>; right: (s: Student) => React.ReactNode; onOpen: (s: Student) => void
}) {
  if (!ids.length) return null
  return (
    <GlassCard className="p-5">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="text-xs text-muted-foreground">{note}{total && total > ids.length ? ` ${ids.length} of ${total} are shown.` : ""}</p>
      <ul className="mt-3 divide-y divide-border">
        {ids.map((id) => people.get(id)).map((s) => s && (
          <li key={s.user_id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <button type="button" onClick={() => onOpen(s)} className="min-w-0 text-left hover:text-primary">
              <span className="block truncate font-medium">{s.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{[s.roll_number, s.branch, s.section && `Section ${s.section}`].filter(Boolean).join(" · ")}</span>
            </button>
            <span className="shrink-0 text-right">{right(s)}</span>
          </li>
        ))}
      </ul>
    </GlassCard>
  )
}

/** One report over many exams: how a batch, branch or section develops. `examLink`: where the results of one exam are. */
export function ExamProgress({ examLink, types = [] }: { examLink: (id: number) => string; types?: string[] }) {
  const [data, setData] = useState<Answer | null>(null)
  const [state, setState] = useState<"loading" | "failed" | "ready">("loading")
  const [filters, setFilters] = useState({ college_id: "", days: "180", type: "", branch: "", section: "", year: "" })
  /** Exams left out */
  const [without, setWithout] = useState<number[]>([])
  const [tries, setTries] = useState(0)
  const [search, setSearch] = useState("")
  const [rows, setRows] = useState(ROWS)
  const [allTopics, setAllTopics] = useState(false)
  const [historyOf, setHistoryOf] = useState<Student | null>(null)
  const [downloading, setDownloading] = useState(false)

  const offered = data?.offered
  const wanted = offered && without.some((id) => offered.some((e) => e.id === id)) ? offered.filter((e) => !without.includes(e.id)).map((e) => e.id).join(",") : ""
  const params = useMemo(() => ({ ...filters, exams: wanted }), [filters, wanted])
  useEffect(() => {
    const stop = new AbortController()
    setState("loading")
    api.get("/exam-results/progress", { params, signal: stop.signal })
      .then((r) => { setData(r.data); setState("ready"); setRows(ROWS) })
      .catch(() => { if (!stop.signal.aborted) setState("failed") })
    return () => stop.abort()
  }, [params, tries])

  const people = useMemo(() => new Map((data && hasFigures(data) ? data.students : []).map((s) => [s.user_id, s])), [data])
  // Another college or period brings other exams
  const set = (change: Partial<typeof filters>) => {
    if ("college_id" in change || "days" in change || "type" in change) setWithout([])
    setFilters((f) => ({ ...f, ...change }))
  }

  // Up to 400 students in one file, which takes up to about a minute
  const cards = async () => {
    setDownloading(true)
    const wait = toast.loading("Making the report cards...")
    try { await downloadReportCards(params) } catch (err: any) { toast.error(err.message) } finally { toast.dismiss(wait); setDownloading(false) }
  }

  const download = async (kind: "pdf" | "xlsx", names = true) => {
    setDownloading(true)
    try {
      const { data: file } = await api.get(`/exam-results/progress.${kind}`, { params: { ...params, ...(names ? {} : { names: 0 }) }, responseType: "blob" })
      const url = URL.createObjectURL(file)
      const a = document.createElement("a")
      a.href = url
      a.download = `exam_progress.${kind}`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error("Could not download the file. Please try again.")
    } finally {
      setDownloading(false)
    }
  }

  if (state === "failed") {
    return <GlassCard className="py-12 text-center text-sm text-muted-foreground">Could not load the progress report. <Button variant="link" className="px-1" onClick={() => setTries((t) => t + 1)}>Try again</Button></GlassCard>
  }
  if (!data) {
    return (
      <div className="space-y-4" aria-label="Loading">
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="shimmer h-32 rounded-2xl" style={{ animationDelay: `${i * 80}ms` }} />)}</div>
        <div className="shimmer h-72 rounded-xl" />
      </div>
    )
  }

  const p = hasFigures(data) ? data : null
  const sections = p ? (filters.branch ? p.filters.branches.find((b) => b.name === filters.branch)?.sections ?? [] : p.filters.sections) : []
  const found = (p?.students ?? []).filter((s) => `${s.name} ${s.roll_number ?? ""}`.toLowerCase().includes(search.trim().toLowerCase()))
  const points = (p?.exams ?? []).map((e) => ({ ...e, day: day(e.starts_at) }))
  const everyone = points.some((e) => e.everyone_percent !== null)
  const topics = p ? (allTopics ? p.topics : p.topics.slice(0, FEW_TOPICS)) : []
  const included = data.offered.filter((e) => !without.includes(e.id))
  const word = p?.by === "section" ? "Section" : "Branch"

  return (
    <div className={cn("space-y-4 transition-opacity", state === "loading" && "opacity-60")} aria-busy={state === "loading"}>
      <div className="flex flex-wrap items-center gap-2">
        {data.colleges.length > 0 && (
          <FilterSelect label="College" all={data.colleges.find((c) => c.id === data.college_id)?.name ?? "College"} value="" className="w-full sm:w-60"
            options={data.colleges.filter((c) => c.id !== data.college_id).map((c) => ({ value: String(c.id), label: c.name }))}
            onChange={(v) => v && set({ college_id: v, branch: "", section: "", year: "" })} />
        )}
        <FilterSelect label="Period" all="All exams" value={filters.days} options={PERIODS} onChange={(v) => set({ days: v })} />
        {types.length > 0 && <FilterSelect label="Test type" all="All types" value={filters.type} options={types.map((t) => ({ value: t, label: t }))} onChange={(v) => set({ type: v })} />}
        {p && p.filters.branches.length > 1 && <FilterSelect label="Branch" all="All branches" value={filters.branch} options={p.filters.branches.map((b) => ({ value: b.name, label: b.name }))} onChange={(v) => set({ branch: v, section: "" })} />}
        {(sections.length > 1 || filters.section) && <FilterSelect label="Section" all="All sections" value={filters.section} className="w-full sm:w-36" options={sections.map((s) => ({ value: s, label: `Section ${s}` }))} onChange={(v) => set({ section: v })} />}
        {p && (p.filters.years.length > 1 || filters.year) && <FilterSelect label="Passout year" all="All years" value={filters.year} className="w-full sm:w-36" options={p.filters.years.map((y) => ({ value: String(y), label: String(y) }))} onChange={(v) => set({ year: v })} />}
        {p && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="border-border sm:ml-auto" disabled={downloading}>
                {downloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}Download<ChevronDown className="ml-1.5 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => download("pdf")}><FileText className="mr-2 h-4 w-4" />Report (PDF)</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => download("pdf", false)}><FileText className="mr-2 h-4 w-4" />Report without names (PDF)</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => download("xlsx")}><FileSpreadsheet className="mr-2 h-4 w-4" />All students (Excel)</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => cards()}><IdCard className="mr-2 h-4 w-4" />Report cards, one page per student (PDF)</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {data.offered.length > 1 && (
        <div role="group" aria-label="Exams in this report" className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Exams in this report:</span>
          {data.offered.map((e) => {
            const on = !without.includes(e.id)
            return (
              <button key={e.id} type="button" aria-pressed={on} disabled={on && included.length === 1} title={on ? "Leave this exam out" : "Add this exam"}
                onClick={() => setWithout((all) => (on ? [...all, e.id] : all.filter((x) => x !== e.id)))}
                className={cn("max-w-64 truncate rounded-full border px-3 py-1 text-xs transition-colors", on ? "border-primary bg-primary/10 font-medium text-primary" : "border-dashed border-border text-muted-foreground line-through hover:border-primary/40")}>
                {e.title} · {day(e.starts_at)}
              </button>
            )
          })}
        </div>
      )}

      {!p ? (
        <GlassCard className="py-12 text-center">
          <LineIcon className="mx-auto h-8 w-8 text-muted-foreground/60" aria-hidden />
          <p className="mt-3 text-sm text-foreground">No finished exams in this choice</p>
          <p className="text-xs text-muted-foreground">The report appears once an exam is over. It needs two exams to show how students develop.</p>
        </GlassCard>
      ) : p.students.length === 0 ? (
        <GlassCard className="py-12 text-center text-sm text-muted-foreground">No students in this choice.</GlassCard>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <AdminStatCard index={0} icon={Users} label="Students" value={<Num value={p.students.length} />} sub={`${p.took_any} took at least one of ${plural(p.exams.length, "exam")}`} />
            <AdminStatCard index={1} icon={TrendingUp} label="Average marks" delay={0.07} bar={p.average_percent ?? undefined} value={p.average_percent === null ? "–" : <Num value={p.average_percent} suffix="%" />} sub="average of the exams" />
            <AdminStatCard index={2} icon={UserCheck} label="Papers written" delay={0.14} bar={p.attendance_percent ?? undefined} value={p.attendance_percent === null ? "–" : <Num value={p.attendance_percent} suffix="%" />} sub="of all invitations" />
            <AdminStatCard index={3} icon={ArrowUpRight} label="Moved up" delay={0.21} value={p.compared ? <Num value={p.improved} /> : "–"} sub={p.compared ? `${p.slipped} moved down, of ${p.compared} compared` : "Needs two exams per student"} />
          </div>

          {(p.summary.points.length > 0 || p.summary.actions.length > 0) && (
            <GlassCard className="grid grid-cols-1 gap-6 border-primary/20 md:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold text-foreground">What stands out</h3>
                <ul className="mt-3 space-y-2">
                  {p.summary.points.map((x) => {
                    const T = TONE[x.tone]
                    return <li key={x.text} className="flex gap-2 text-sm text-foreground"><T.icon className={cn("mt-0.5 h-4 w-4 shrink-0", T.className)} aria-label={T.label || undefined} aria-hidden={!T.label} />{x.text}</li>
                  })}
                </ul>
              </div>
              {p.summary.actions.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground">What to do next</h3>
                  <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-foreground marker:text-primary">{p.summary.actions.map((x) => <li key={x}>{x}</li>)}</ol>
                </div>
              )}
            </GlassCard>
          )}

          {points.length > 1 && (
            <GlassCard className="card-hover relative overflow-hidden border-primary/20">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-coding to-success" aria-hidden />
              <Head icon={LineIcon} color={0} title="Average from exam to exam" note="Papers differ in difficulty, so a lower average can simply mean a harder paper." />
              <ChartContainer config={{ average_percent: { label: "Average", color: "var(--primary)" }, everyone_percent: { label: "All students", color: "var(--muted-foreground)" } }} className="h-[250px] w-full">
                <LineChart data={points} margin={{ left: -16, right: 16, top: 8, bottom: 0 }} accessibilityLayer>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="id" tickFormatter={(id: number) => points.find((e) => e.id === id)?.day ?? ""} stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} minTickGap={12} padding={{ left: 16, right: 16 }} />
                  <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <ChartTooltip content={({ active, payload }) => {
                    const e = active ? (payload?.[0]?.payload as (typeof points)[number] | undefined) : undefined
                    return e ? (
                      <div className="max-w-56 space-y-1 rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
                        <p className="font-semibold">{e.title}</p>
                        <p className="text-muted-foreground">{[e.type, e.day].filter(Boolean).join(" · ")}</p>
                        <p>Average {pct(e.average_percent)}{e.everyone_percent !== null && ` · all students ${e.everyone_percent}%`}</p>
                        <p>{e.took} of {e.invited} took it{e.pass_rate !== null && ` · ${e.pass_rate}% passed`}</p>
                      </div>
                    ) : null
                  }} />
                  {everyone && <Line dataKey="everyone_percent" stroke="var(--color-everyone_percent)" strokeWidth={2} strokeDasharray="5 4" dot={false} connectNulls />}
                  <Line dataKey="average_percent" stroke="var(--color-average_percent)" strokeWidth={2.5} dot={{ r: 4, fill: "var(--color-average_percent)" }} activeDot={{ r: 6 }} connectNulls animationDuration={900} />
                </LineChart>
              </ChartContainer>
              {everyone && (
                <p className="mt-2 flex flex-wrap justify-center gap-x-4 text-xs text-soft-foreground">
                  <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-primary" aria-hidden />Your choice</span>
                  <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-muted-foreground" aria-hidden />All students of the exam</span>
                </p>
              )}
            </GlassCard>
          )}

          {p.groups.length > 0 && (
            <GlassCard>
              <Head icon={GitBranch} color={5} title={p.by === "section" ? "Sections" : "Branches"} note="Average marks in each exam. The arrow compares the later exams with the earlier ones, against the average of each exam." />
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">{word}</th><th className="py-2 pr-3 font-medium">Students</th>
                    {p.exams.map((e) => <th key={e.id} title={e.title} className="whitespace-nowrap py-2 pr-3 font-medium">{day(e.starts_at)}</th>)}
                    <th className="py-2 pr-3 font-medium">Average</th><th className="py-2 font-medium">Trend</th>
                  </tr></thead>
                  <tbody className="divide-y divide-border">
                    {p.groups.map((x) => (
                      <tr key={x.name}>
                        <td className="py-2 pr-3 font-medium text-foreground">{x.name}</td><td className="py-2 pr-3 tabular-nums">{x.students}</td>
                        {x.percents.map((v, i) => <td key={i} className="py-2 pr-3 tabular-nums">{pct(v)}</td>)}
                        <td className="py-2 pr-3 font-semibold tabular-nums">{pct(x.average_percent)}</td><td className="py-2"><TrendMark trend={x.trend} move={x.move} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          )}

          {topics.length > 0 && (
            <GlassCard>
              <Head icon={BookOpen} color={3} title="Topics, then and now" note="Share of the marks earned in the earlier and in the later exams, weakest first" />
              <ul className="grid grid-cols-1 gap-x-10 gap-y-4 lg:grid-cols-2">
                {topics.map((t) => (
                  <li key={`${t.category}:${t.topic}`} className="space-y-1.5 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="truncate text-foreground">{t.topic} <span className="text-xs text-muted-foreground">· {t.category}</span></span>
                      <span className="flex shrink-0 items-center gap-2 tabular-nums"><span className="text-muted-foreground">{t.before}%</span><ArrowRight className="h-3 w-3 text-muted-foreground" aria-label="to" /><span className="font-semibold text-foreground">{t.after}%</span></span>
                    </div>
                    <span className="relative block h-2 rounded-full bg-secondary" aria-hidden>
                      <span className={cn("absolute inset-y-0 left-0 rounded-full", t.change <= -5 ? "bg-danger" : t.change >= 5 ? "bg-success" : "bg-primary")} style={{ width: `${t.after}%` }} />
                      <span className="absolute -inset-y-0.5 w-0.5 rounded bg-foreground" style={{ left: `${Math.min(99.5, t.before)}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">The bar is now, the thin line is before.</p>
                {p.topics.length > FEW_TOPICS && <Button variant="ghost" size="sm" aria-expanded={allTopics} onClick={() => setAllTopics(!allTopics)}>{allTopics ? "Show fewer" : `Show ${p.topics.length - FEW_TOPICS} more`}</Button>}
              </div>
            </GlassCard>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <StudentList title="Moved up the most" note="Against the average of each exam." ids={p.lists.improved} total={p.improved} people={people} onOpen={setHistoryOf} right={(s) => <TrendMark trend={s.trend} move={s.move} />} />
            <StudentList title="Moved down the most" note="Worth a talk." ids={p.lists.slipped} total={p.slipped} people={people} onOpen={setHistoryOf} right={(s) => <TrendMark trend={s.trend} move={s.move} />} />
            <StudentList title="Often absent" note="Missed at least half of their exams." ids={p.lists.missing} total={p.missing} people={people} onOpen={setHistoryOf} right={(s) => <span className="text-warning">missed {s.missed} of {s.took + s.missed}</span>} />
            <StudentList title="Need the basics first" note="Below 40% on average." ids={p.lists.weak} total={p.weak} people={people} onOpen={setHistoryOf} right={(s) => <span className="font-medium tabular-nums">{pct(s.average_percent)}</span>} />
          </div>

          <GlassCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h3 className="font-serif font-semibold text-foreground">All students</h3><p className="text-xs text-muted-foreground">Percent of the marks in each exam, best average first. Choose a name for the whole history.</p></div>
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setRows(ROWS) }} placeholder="Name or roll number" aria-label="Name or roll number" className="w-full bg-secondary/50 sm:w-64" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Student</th>
                  {p.exams.map((e) => <th key={e.id} title={e.title} className="whitespace-nowrap py-2 pr-3 font-medium">{day(e.starts_at)}</th>)}
                  <th className="py-2 pr-3 font-medium">Average</th><th className="py-2 font-medium">Trend</th>
                </tr></thead>
                <tbody className="divide-y divide-border">
                  {found.slice(0, rows).map((s) => (
                    <tr key={s.user_id}>
                      <td className="min-w-44 py-2 pr-3">
                        <button type="button" onClick={() => setHistoryOf(s)} className="text-left font-medium text-foreground hover:text-primary">{s.name}</button>
                        <p className="text-xs text-muted-foreground">{[s.roll_number, s.branch, s.section && `Section ${s.section}`].filter(Boolean).join(" · ")}</p>
                      </td>
                      {s.percents.map((v, i) => <td key={i} className="py-2 pr-3 tabular-nums">{v === null ? <span className="text-muted-foreground" title="Not invited">–</span> : v === "absent" ? <span className="text-warning">Absent</span> : `${v}%`}</td>)}
                      <td className="py-2 pr-3 font-semibold tabular-nums">{pct(s.average_percent)}</td><td className="py-2"><TrendMark trend={s.trend} move={s.move} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {found.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No student matches your search.</p>}
            </div>
            {found.length > rows && <Button variant="outline" size="sm" className="border-border" onClick={() => setRows((n) => n + 50)}>Show more ({found.length - rows} left)</Button>}
          </GlassCard>
          <p className="text-xs text-muted-foreground">Up to the last 12 exams that are over. Topics fill in about 10 minutes after each exam.</p>
        </>
      )}
      {historyOf && <StudentHistoryDialog userId={historyOf.user_id} name={historyOf.name} examLink={examLink} reportCard={params} onClose={() => setHistoryOf(null)} />}
    </div>
  )
}
