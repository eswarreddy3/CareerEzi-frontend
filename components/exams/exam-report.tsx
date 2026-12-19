"use client"

import { useEffect, useState } from "react"
import { Bar, BarChart, LabelList, XAxis } from "recharts"
import { AlertTriangle, Check, CheckCircle2, Info } from "lucide-react"
import { BranchHeat, DifficultyBars, QuestionMap, ShadeLegend, TimeAndMarks, type BranchSections } from "@/components/exams/report-charts"
import { ReportInsights, type Insights } from "@/components/exams/report-insights"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import api from "@/lib/api"

type Flag = "check_key" | "too_easy" | "too_hard" | "reversed" | "skipped"

interface Question {
  id: number; section: string; number: number; kind: "mcq" | "coding" | "essay" | "speaking"; category: string; topic: string; sub_topic: string | null
  difficulty: string; change: "cancel" | "full" | null
  shown: number; correct: number; partial: number; wrong: number; blank: number
  /** Share who got it right; for a program, the share of test points */
  percent: number | null
  /** Best students' success minus the weakest students' */
  gap: number | null
  flags: Flag[]; popular: number | null
  /** Only when this person may see the wording and answers */
  text?: string; options?: string[]; correct_index?: number | null; picks?: number[] | null
}

interface Topic { category: string; topic: string; questions: number; percent: number | null; correct: number; partial: number; wrong: number; blank: number }

interface Branch {
  branch: string; section: string; finished: number; average_percent: number | null; highest_percent: number | null; passed: number | null
  /** null when the report is only about those who passed, or only those who did not */
  invited: number | null; absent: number | null
}

export interface Report {
  finished: number; is_over: boolean; pass_percent: number | null; passed: number | null
  /** null when the report is only about those who passed, or only those who did not */
  attendance: { invited: number; took: number; absent: number; not_started: number; writing: number } | null
  /** Written by fixed rules on the server; the PDF and the Excel file show the same */
  summary: { points: { tone: "good" | "watch" | "info"; text: string }[]; actions: string[] }
  average_percent: number | null; median_percent: number | null; highest_percent: number | null; lowest_percent: number | null; average_minutes: number | null
  /** Just below the pass mark, from `near_from` percent up */
  near_pass: number; near_from: number | null
  out_of_time: number
  distribution: { from: number; to: number; students: number }[]
  /** `to` is null for those who had extra time */
  minutes: { from: number; to: number | null; students: number }[]
  sections: { name: string; total: number | null; average: number | null; percent: number | null; correct: number | null; partial: number | null; wrong: number | null; blank: number | null }[]
  topics: Topic[]
  questions: Question[]
  shows_questions: boolean
  branches: Branch[]
  compare: null | { ready: false; needed: number; colleges_needed: number }
    | { ready: true; students: number; colleges: number; average_percent: number; median_percent: number; top_quarter_percent: number; ours_in_top_quarter: number }
  left_to_mark: number
  /** One dot per student: [minutes taken, percent] */
  points: [number, number][]
  difficulty: { difficulty: string; questions: number; percent: number | null }[]
  /** No rows when there are not two branches to compare */
  branch_sections: BranchSections
  /** null for a part of the students, a branch admin, or a college without the AI pack */
  ai: Insights | null
}

/** Fewer finished students than this: a chart would only repeat the figures at the top (exam_summary.MIN_STUDENTS) */
const MIN_STUDENTS = 5

export interface ReportFilters { branch: string; section: string; result: string }

/** Loads the report while `wanted` (its tab is open). The old one stays on the page until the new one is here. */
export function useExamReport(examId: string, filters: ReportFilters, wanted: boolean, refreshKey: number) {
  const { branch, section, result } = filters
  const [state, setState] = useState<{ report: Report | null; failed: boolean; loading: boolean }>({ report: null, failed: false, loading: false })
  const [tries, setTries] = useState(0)
  useEffect(() => {
    if (!wanted) return
    const stop = new AbortController()
    setState((s) => ({ ...s, failed: false, loading: true }))
    api.get(`/exam-results/exams/${examId}/report`, { params: { branch, section, result }, signal: stop.signal })
      // A server from before this page was made sends less: say it could not load, don't crash
      .then((r) => setState(r.data?.summary && r.data.branch_sections ? { report: r.data, failed: false, loading: false } : { report: null, failed: true, loading: false }))
      .catch(() => { if (!stop.signal.aborted) setState({ report: null, failed: true, loading: false }) })
    return () => stop.abort()
  }, [examId, branch, section, result, wanted, refreshKey, tries])
  return { ...state, retry: () => setTries((t) => t + 1) }
}

const LETTERS = "ABCDEF"

/** What the rules noticed about a question. A reason to look, never a verdict. */
export function flagText(flag: Flag, popular: number | null): string {
  return {
    check_key: `Most chose ${popular === null ? "another option" : `option ${LETTERS[popular]}`}, not the answer. Check the answer key.`,
    too_easy: "Almost everyone got it right.",
    too_hard: "Almost nobody got it right.",
    reversed: "Weaker students did better than the best. Check the wording.",
    skipped: "Half or more left it blank.",
  }[flag]
}

function pct(n: number | null | undefined) {
  return n === null || n === undefined ? "–" : `${n}%`
}

/** A bar from 0 to 100%. */
function Meter({ value }: { value: number | null }) {
  return (
    <span className="block h-2 w-full min-w-16 overflow-hidden rounded-full bg-primary/15" aria-hidden>
      <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, value ?? 0))}%` }} />
    </span>
  )
}

interface Part { label: string; value: number; color: string }

/** One bar split into parts, with the numbers in its legend, so colour is never the only sign. */
function SplitBar({ parts, slim = false }: { parts: Part[]; slim?: boolean }) {
  const shown = parts.filter((p) => p.value > 0)
  const whole = shown.reduce((sum, p) => sum + p.value, 0)
  if (!whole) return null
  const share = (p: Part) => Math.round((100 * p.value) / whole)
  return (
    <div className="space-y-2">
      <div className={cn("flex gap-0.5", slim ? "h-2" : "h-4")} aria-hidden>
        {shown.map((p) => <span key={p.label} title={`${p.label}: ${p.value} (${share(p)}%)`} className={cn("min-w-1 rounded-sm transition-all duration-500", p.color)} style={{ flexGrow: p.value, flexBasis: 0 }} />)}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-soft-foreground">
        {shown.map((p) => (
          <li key={p.label} className="flex items-center gap-1.5"><span className={cn("h-2.5 w-2.5 rounded-sm", p.color)} aria-hidden />{p.label} <span className="font-medium tabular-nums text-foreground">{p.value}</span> ({share(p)}%)</li>
        ))}
      </ul>
    </div>
  )
}

function Columns({ data, unit }: { data: { name: string; students: number }[]; unit: string }) {
  return (
    <ChartContainer config={{ students: { label: "Students", color: "var(--primary)" } }} className="h-[220px] w-full">
      <BarChart data={data} margin={{ left: 0, right: 0, top: 18, bottom: 0 }} accessibilityLayer>
        <XAxis dataKey="name" stroke="var(--border)" tick={{ fill: "var(--muted-foreground)" }} fontSize={11} tickLine={false} interval="equidistantPreserveStart" minTickGap={4} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(v) => `${v}${unit}`} />} cursor={{ fill: "var(--secondary)", opacity: 0.5 }} />
        <Bar dataKey="students" fill="var(--color-students)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}>
          <LabelList dataKey="students" position="top" fontSize={11} fill="var(--foreground)" formatter={(v: number) => (v ? v : "")} />
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}

function Table({ head, children, className }: { head: string[]; children: React.ReactNode; className?: string }) {
  return (
    <div className="overflow-x-auto">
      <table className={cn("w-full text-sm", className)}>
        <thead>
          <tr className="border-b border-border text-left text-xs text-muted-foreground">
            {head.map((h, i) => <th key={i} className={cn("py-2 pr-3 font-medium", i > 0 && "whitespace-nowrap")}>{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  )
}

const TONE = {
  good: { icon: CheckCircle2, className: "text-success", label: "Good" },
  watch: { icon: AlertTriangle, className: "text-warning", label: "Look at this" },
  info: { icon: Info, className: "text-primary", label: "" },
} as const

function Title({ children, note }: { children: React.ReactNode; note?: React.ReactNode }) {
  return <div><h3 className="text-sm font-semibold text-foreground">{children}</h3>{note && <p className="text-xs text-muted-foreground">{note}</p>}</div>
}

const FEW_TOPICS = 8

/** Loading, failed or no figures yet; the children otherwise. */
export function ReportState({ report, failed, loading, onRetry, filtered, children }: {
  report: Report | null; failed: boolean; loading: boolean; onRetry: () => void; filtered: boolean; children: (r: Report) => React.ReactNode
}) {
  if (failed) {
    return (
      <GlassCard className="py-12 text-center text-sm text-muted-foreground">
        Could not load the report. <Button variant="link" className="px-1" onClick={onRetry}>Try again</Button>
      </GlassCard>
    )
  }
  if (!report) return <div className="space-y-6" aria-label="Loading">{[40, 56, 64].map((h) => <Skeleton key={h} className="w-full rounded-xl" style={{ height: h * 4 }} />)}</div>
  return (
    <div className={cn("space-y-6 transition-opacity", loading && "opacity-60")} aria-busy={loading}>
      {(report.left_to_mark > 0 || !report.is_over) && (
        <p role="status" className="text-sm text-warning">
          {report.left_to_mark > 0 ? "Some papers are still being marked, so these figures can change for a few minutes." : "Students can still take this exam, so these figures can change."}
        </p>
      )}
      {report.finished === 0 && !report.summary.points.length
        ? <GlassCard className="py-12 text-center text-sm text-muted-foreground">{filtered ? "No student in this choice has finished the exam." : "The report appears when students have finished the exam."}</GlassCard>
        : children(report)}
    </div>
  )
}

/** The report of one exam: what stands out, attendance and results, marks, sections, topics, time, branches. */
export function ExamReport({ examId, report: r, onAbsent, onBranch, onQuestions, onRefresh }: {
  examId: string
  report: Report
  /** Show the students who did not take it */
  onAbsent: () => void
  /** Make the report about one branch; absent when it already is, or can't be */
  onBranch?: (branch: string, section: string) => void
  onQuestions: () => void
  /** Load the report again */
  onRefresh: () => void
}) {
  const [allTopics, setAllTopics] = useState(false)
  const enough = r.finished >= MIN_STUDENTS, byDifficulty = enough && r.difficulty.length > 1, dots = enough && r.points.length > 0
  const a = r.attendance, passing = a !== null && r.pass_percent !== null
  const partly = r.sections.some((s) => s.partial), topicPartly = r.topics.some((t) => t.partial)
  const figures: { label: string; value: React.ReactNode }[] = [
    ...(a ? [{ label: `of ${a.invited} took the exam`, value: a.took }] : [{ label: "students", value: r.finished }]),
    ...(a && r.is_over ? [{ label: a.absent ? "absent · see who" : "absent", value: a.absent }] : []),
    { label: "average", value: pct(r.average_percent) },
    ...(passing ? [{ label: `of ${r.finished} passed`, value: r.passed }] : []),
    { label: "highest", value: pct(r.highest_percent) }, { label: "lowest", value: pct(r.lowest_percent) },
    { label: "taken on average", value: r.average_minutes === null ? "–" : `${r.average_minutes} min` },
  ]
  const topics = allTopics ? r.topics : r.topics.slice(0, FEW_TOPICS)

  return (
    <>
      <GlassCard>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-5 text-center sm:grid-cols-4 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
          {figures.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="text-xs text-muted-foreground">
                {label.startsWith("absent ·") ? <button type="button" className="underline underline-offset-2 hover:text-foreground" onClick={onAbsent}>{label}</button> : label}
              </dt>
              <dd className="text-2xl font-bold tabular-nums text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      </GlassCard>

      {(r.summary.points.length > 0 || r.summary.actions.length > 0) && (
        <div className={cn("grid grid-cols-1 gap-6", r.summary.actions.length > 0 && "lg:grid-cols-5")}>
          <GlassCard className="space-y-3 lg:col-span-3">
            <Title>What stands out</Title>
            <ul className="space-y-2.5 text-sm text-foreground">
              {r.summary.points.map((p) => {
                const { icon: Icon, className, label } = TONE[p.tone]
                return <li key={p.text} className="flex gap-2.5"><Icon className={cn("mt-0.5 h-4 w-4 shrink-0", className)} aria-label={label || undefined} aria-hidden={!label} /><span>{p.text}</span></li>
              })}
            </ul>
          </GlassCard>
          {r.summary.actions.length > 0 && (
            <GlassCard className="space-y-3 border-primary/30 lg:col-span-2">
              <Title>What to do next</Title>
              <ol className="space-y-2.5 text-sm text-foreground">
                {r.summary.actions.map((text, n) => (
                  <li key={text} className="flex gap-2.5"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary" aria-hidden>{n + 1}</span><span>{text}</span></li>
                ))}
              </ol>
            </GlassCard>
          )}
        </div>
      )}

      {r.ai && r.finished > 0 && <ReportInsights examId={examId} insights={r.ai} onDone={onRefresh} />}

      {a && a.invited > 0 && (
        <div className={cn("grid grid-cols-1 gap-6", passing && r.finished > 0 && "lg:grid-cols-2")}>
          <GlassCard className="space-y-3">
            <Title>Attendance</Title>
            <SplitBar parts={[{ label: "Finished", value: r.finished, color: "bg-primary" }, { label: "Writing", value: a.writing, color: "bg-warning" },
              { label: r.is_over ? "Absent" : "Not started", value: r.is_over ? a.absent : a.not_started, color: "bg-muted-foreground/50" }]} />
            {r.out_of_time > 0 && <p className="text-xs text-muted-foreground">Time ran out for {r.out_of_time} {r.out_of_time === 1 ? "student" : "students"}: their paper was submitted for them.</p>}
          </GlassCard>
          {passing && r.finished > 0 && (
            <GlassCard className="space-y-3">
              <Title>Result, pass mark {r.pass_percent}%</Title>
              <SplitBar parts={[{ label: "Passed", value: r.passed ?? 0, color: "bg-success" }, { label: `Just below (${r.near_from}–${r.pass_percent}%)`, value: r.near_pass, color: "bg-warning" },
                { label: "Not passed", value: r.finished - (r.passed ?? 0) - r.near_pass, color: "bg-danger" }]} />
            </GlassCard>
          )}
        </div>
      )}

      {r.finished > 0 && (
        <>
          <div className={cn("grid grid-cols-1 gap-6", r.minutes.length > 0 && "lg:grid-cols-5")}>
            <GlassCard className="space-y-3 lg:col-span-3">
              <Title note="Students in each range of marks, in percent">How the marks spread</Title>
              <Columns unit="% of the marks" data={r.distribution.map((d) => ({ name: `${d.from}–${d.to}`, students: d.students }))} />
            </GlassCard>
            {r.minutes.length > 0 && (
              <GlassCard className="space-y-3 lg:col-span-2">
                <Title note="Students by the minutes they needed">Time taken</Title>
                <Columns unit=" minutes" data={r.minutes.map((m) => ({ name: m.to === null ? `${m.from}+` : `${m.from}–${m.to}`, students: m.students }))} />
              </GlassCard>
            )}
          </div>

          <GlassCard className="space-y-4">
            <Title note="Share of the marks earned, and the questions each student got right, wrong or left blank on average">Sections of the paper</Title>
            <ul className="grid grid-cols-1 gap-x-10 gap-y-5 lg:grid-cols-2">
              {r.sections.map((s, n) => (
                <li key={n} className="space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="font-medium text-foreground">{s.name}</span>
                    <span className="shrink-0 tabular-nums text-soft-foreground"><span className="font-semibold text-foreground">{pct(s.percent)}</span> · {s.average ?? "–"} of {s.total ?? "–"} marks</span>
                  </div>
                  <Meter value={s.percent} />
                  <SplitBar slim parts={[{ label: "Right", value: s.correct ?? 0, color: "bg-success" }, ...(partly ? [{ label: "Partly right", value: s.partial ?? 0, color: "bg-warning" }] : []),
                    { label: "Blank", value: s.blank ?? 0, color: "bg-muted-foreground/50" }, { label: "Wrong", value: s.wrong ?? 0, color: "bg-danger" }]} />
                </li>
              ))}
            </ul>
          </GlassCard>

          {(byDifficulty || dots) && (
            <div className={cn("grid grid-cols-1 gap-6", byDifficulty && dots && "lg:grid-cols-5")}>
              {dots && (
                <GlassCard className="space-y-3 lg:col-span-3">
                  <Title note="Each dot is a student. Low marks in little time can mean guessing or giving up; low marks in the full time, missing basics.">Marks and time</Title>
                  <TimeAndMarks points={r.points} passPercent={r.pass_percent} />
                </GlassCard>
              )}
              {byDifficulty && (
                <GlassCard className="space-y-4 lg:col-span-2">
                  <Title note="Share of answers that were right">Easy, medium and hard questions</Title>
                  <DifficultyBars rows={r.difficulty} />
                </GlassCard>
              )}
            </div>
          )}

          {r.branch_sections.rows.length > 0 && (
            <GlassCard className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2"><Title note="Share of the marks each branch earned">Branches in each section</Title><ShadeLegend /></div>
              <BranchHeat table={r.branch_sections} />
            </GlassCard>
          )}

          {enough && r.questions.length > 0 && (
            <GlassCard className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2"><Title note="How many percent got each one right. Choose one to go to the questions.">Every question</Title><ShadeLegend /></div>
              <QuestionMap questions={r.questions} onOpen={onQuestions} />
            </GlassCard>
          )}

          {r.topics.length > 0 && (
            <GlassCard className="space-y-3">
              <Title note="Share of the marks earned in each topic, and the answers of all students. Students see their own weak topics with a link to practise them.">Topics, weakest first</Title>
              <Table head={["Topic", "Area", "Questions", "Marks earned", "", "Right", ...(topicPartly ? ["Partly right"] : []), "Wrong", "Blank"]}>
                {topics.map((t) => (
                  <tr key={`${t.category}:${t.topic}`}>
                    <td className="py-2 pr-3 text-foreground">{t.topic}</td>
                    <td className="py-2 pr-3 text-muted-foreground">{t.category}</td>
                    <td className="py-2 pr-3 tabular-nums">{t.questions}</td>
                    <td className="py-2 pr-3 tabular-nums">{pct(t.percent)}</td>
                    <td className="w-40 py-2 pr-3"><Meter value={t.percent} /></td>
                    <td className="py-2 pr-3 tabular-nums">{t.correct}</td>
                    {topicPartly && <td className="py-2 pr-3 tabular-nums">{t.partial}</td>}
                    <td className="py-2 pr-3 tabular-nums">{t.wrong}</td>
                    <td className="py-2 pr-3 tabular-nums">{t.blank}</td>
                  </tr>
                ))}
              </Table>
              {r.topics.length > FEW_TOPICS && (
                <Button variant="ghost" size="sm" onClick={() => setAllTopics(!allTopics)}>{allTopics ? "Show fewer" : `Show all ${r.topics.length} topics`}</Button>
              )}
            </GlassCard>
          )}
        </>
      )}

      {r.branches.length > 1 && (
        <GlassCard className="space-y-3">
          <Title note={onBranch && "Choose one to see the whole report for it"}>Branches and sections</Title>
          <Table head={["Branch", "Section", ...(a ? ["Invited"] : []), ...(a && r.is_over ? ["Absent"] : []), "Finished", "Average", "", "Highest", ...(passing ? ["Passed"] : [])]}>
            {r.branches.map((b) => (
              <tr key={`${b.branch}:${b.section}`}>
                <td className="py-2 pr-3 text-foreground">
                  {onBranch && b.branch ? <button type="button" className="font-medium text-primary underline-offset-2 hover:underline" onClick={() => onBranch(b.branch, b.section)} aria-label={`Report for ${b.branch} ${b.section}`}>{b.branch}</button> : b.branch || "–"}
                </td>
                <td className="py-2 pr-3">{b.section || "–"}</td>
                {a && <td className="py-2 pr-3 tabular-nums">{b.invited}</td>}
                {a && r.is_over && <td className="py-2 pr-3 tabular-nums">{b.absent}</td>}
                <td className="py-2 pr-3 tabular-nums">{b.finished}</td>
                <td className="py-2 pr-3 tabular-nums">{pct(b.average_percent)}</td>
                <td className="w-40 py-2 pr-3"><Meter value={b.average_percent} /></td>
                <td className="py-2 pr-3 tabular-nums">{pct(b.highest_percent)}</td>
                {passing && <td className="py-2 pr-3 tabular-nums">{b.passed}</td>}
              </tr>
            ))}
          </Table>
        </GlassCard>
      )}

      {r.compare?.ready && (
        <GlassCard className="space-y-2 text-sm">
          <Title>Compared with other colleges</Title>
          <p className="text-foreground">
            {r.compare.students} students at {r.compare.colleges} colleges took this paper: average {r.compare.average_percent}%, median {r.compare.median_percent}%.
            {" "}{r.compare.ours_in_top_quarter} of your students are in the top quarter of all of them (at least {r.compare.top_quarter_percent}%). No college is ever named.
          </p>
        </GlassCard>
      )}
    </>
  )
}

/** Every question with how it was answered, and what the rules noticed. */
export function QuestionReport({ report: r, filtered }: { report: Report; filtered: boolean }) {
  const [onlyFlagged, setOnlyFlagged] = useState(false)
  const flagged = r.questions.filter((q) => q.flags.length)
  const questions = onlyFlagged && flagged.length ? flagged : r.questions
  return (
    <GlassCard className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <Title note={<>
          {flagged.length ? `${flagged.length} ${flagged.length === 1 ? "question needs" : "questions need"} a look.` : "Nothing unusual found."}
          {" "}Notes come from fixed rules once 10 students have answered. They are a reason to look, not a verdict.
          {filtered && " They are about all students, not only those you chose above."}
          {!r.shows_questions && " The wording and answers appear here once students can see them."}
        </>}>Questions</Title>
        <div className="flex shrink-0 items-center gap-2">
          <Switch id="only-flagged" checked={onlyFlagged && flagged.length > 0} onCheckedChange={setOnlyFlagged} disabled={!flagged.length} />
          <Label htmlFor="only-flagged" className="text-sm">Only those to look at</Label>
        </div>
      </div>
        <Table head={["Question", "Topic", "Right", "Wrong", "Blank", "Notes"]}>
          {questions.map((q) => (
            <tr key={q.id} className="align-top">
              <td className="max-w-md py-2 pr-3">
                <p className="font-medium text-foreground">{q.section}, Q{q.number} <span className="text-xs font-normal text-muted-foreground">· {q.difficulty}</span></p>
                {q.text && <p className="text-xs text-soft-foreground">{q.text}</p>}
                {q.options && q.options.length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                    {q.options.map((o, i) => (
                      <li key={i} className={cn("flex gap-2", i === q.correct_index && "font-medium text-success", i === q.popular && "text-danger")}>
                        <span className="w-4 shrink-0">{LETTERS[i]}.</span>
                        <span className="flex-1">{o}{i === q.correct_index && <Check className="ml-1 inline h-3 w-3" aria-label="(the answer)" />}</span>
                        {q.picks && <span className="shrink-0 tabular-nums">{q.picks[i] ?? 0} chose</span>}
                      </li>
                    ))}
                  </ul>
                )}
                {q.change && <Badge variant="outline" className="chip chip-warning mt-1">{q.change === "cancel" ? "Cancelled" : "Full marks for everyone"}</Badge>}
              </td>
              <td className="py-2 pr-3 text-muted-foreground">{q.topic}</td>
              <td className="py-2 pr-3 tabular-nums">{pct(q.percent)}{q.partial ? <span className="block text-xs text-muted-foreground">{q.partial} partly</span> : null}</td>
              <td className="py-2 pr-3 tabular-nums">{q.wrong}</td>
              <td className="py-2 pr-3 tabular-nums">{q.blank}</td>
              <td className="min-w-48 py-2 pr-3 text-xs">
                {q.flags.map((f) => (
                  <p key={f} className={cn("flex gap-1", f === "check_key" || f === "reversed" ? "text-danger" : "text-warning")}>
                    <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />{flagText(f, q.popular)}
                  </p>
                ))}
              </td>
            </tr>
          ))}
        </Table>
    </GlassCard>
  )
}
