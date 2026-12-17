"use client"

import { useCallback, useEffect, useState } from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { AlertTriangle, Check, Loader2 } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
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

export interface Report {
  finished: number; pass_percent: number | null; passed: number | null
  average_percent: number | null; median_percent: number | null; average_minutes: number | null
  distribution: { from: number; to: number; students: number }[]
  sections: { name: string; total: number | null; average: number | null; percent: number | null; correct: number | null; partial: number | null; wrong: number | null; blank: number | null }[]
  topics: Topic[]
  questions: Question[]
  shows_questions: boolean
  branches: { branch: string; section: string; finished: number; average_percent: number | null; passed: number | null }[]
  compare: null | { ready: false; needed: number; colleges_needed: number }
    | { ready: true; students: number; colleges: number; average_percent: number; median_percent: number; top_quarter_percent: number; ours_in_top_quarter: number }
  left_to_mark: number
  is_over: boolean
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

/** A bar from 0 to 100%; red, amber or green. */
function Meter({ value }: { value: number | null }) {
  const v = Math.max(0, Math.min(100, value ?? 0))
  const color = value === null ? "bg-secondary" : v < 40 ? "bg-danger" : v < 70 ? "bg-warning" : "bg-success"
  return (
    <span className="block h-2 w-full min-w-16 overflow-hidden rounded-full bg-secondary" aria-hidden>
      <span className={cn("block h-full rounded-full", color)} style={{ width: `${v}%` }} />
    </span>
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

/** The report of one exam: spread of marks, sections, topics, questions, branches, other colleges. */
export function ExamReport({ examId, refreshKey }: { examId: string; refreshKey?: number }) {
  const [report, setReport] = useState<Report | null>(null)
  const [failed, setFailed] = useState(false)
  const [onlyFlagged, setOnlyFlagged] = useState(false)

  const load = useCallback(() => {
    setFailed(false)
    api.get(`/exam-results/exams/${examId}/report`).then((r) => setReport(r.data)).catch(() => setFailed(true))
  }, [examId])
  useEffect(load, [load, refreshKey])

  if (failed) {
    return (
      <GlassCard className="py-12 text-center text-sm text-muted-foreground">
        Could not load the report. <Button variant="link" className="px-1" onClick={load}>Try again</Button>
      </GlassCard>
    )
  }
  if (!report) return <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" /></div>
  if (report.finished === 0) return <GlassCard className="py-12 text-center text-sm text-muted-foreground">The report appears when students have finished the exam.</GlassCard>

  const r = report
  const flagged = r.questions.filter((q) => q.flags.length)
  const questions = onlyFlagged ? flagged : r.questions
  const figures: [string, string][] = [
    ["Finished", String(r.finished)], ["Average", pct(r.average_percent)], ["Median", pct(r.median_percent)],
    ["Minutes taken", r.average_minutes === null ? "–" : `${r.average_minutes} on average`],
    ...(r.pass_percent !== null ? [["Passed", `${r.passed} of ${r.finished}`] as [string, string]] : []),
  ]

  return (
    <div className="space-y-6">
      {(r.left_to_mark > 0 || !r.is_over) && (
        <p role="status" className="text-sm text-warning">
          {r.left_to_mark > 0 ? "Some papers are still being marked, so these figures can change for a few minutes." : "Students can still take this exam, so these figures can change."}
        </p>
      )}

      <GlassCard className="space-y-4">
        <dl className="grid grid-cols-2 gap-4 text-center sm:grid-cols-5">
          {figures.map(([label, value]) => (
            <div key={label}><dd className="text-xl font-bold tabular-nums text-foreground">{value}</dd><dt className="text-xs text-muted-foreground">{label}</dt></div>
          ))}
        </dl>
        {r.pass_percent !== null && (
          <p className="text-center text-xs text-muted-foreground">Pass mark: {r.pass_percent}% of the total marks.</p>
        )}
        {r.compare && (
          <div className="rounded-lg border border-border bg-secondary/30 p-3 text-sm">
            {r.compare.ready ? (
              <p className="text-foreground">
                <span className="font-medium">Same paper at {r.compare.colleges} colleges</span> ({r.compare.students} students): average {r.compare.average_percent}%, median {r.compare.median_percent}%.
                {" "}{r.compare.ours_in_top_quarter} of your students are in the top quarter of all of them (at least {r.compare.top_quarter_percent}%).
              </p>
            ) : (
              <p className="text-muted-foreground">
                A comparison with other colleges that took this paper appears once {r.compare.needed} students in at least {r.compare.colleges_needed} colleges have taken it. No college is ever named.
              </p>
            )}
          </div>
        )}
      </GlassCard>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard>
          <h3 className="mb-3 text-sm font-semibold text-foreground">How the marks spread</h3>
          <ChartContainer config={{ students: { label: "Students", color: "var(--primary)" } }} className="h-[220px] w-full">
            <BarChart data={r.distribution.map((d) => ({ ...d, range: `${d.from}–${d.to}%` }))} margin={{ left: -16, right: 4, top: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="range" stroke="var(--muted-foreground)" fontSize={10} tickLine={false} axisLine={false} interval={0} angle={-30} textAnchor="end" height={40} />
              <YAxis allowDecimals={false} stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} cursor={{ fill: "var(--secondary)", opacity: 0.5 }} />
              <Bar dataKey="students" fill="var(--color-students)" radius={[4, 4, 0, 0]} maxBarSize={36} animationDuration={500} />
            </BarChart>
          </ChartContainer>
        </GlassCard>
        <GlassCard>
          <h3 className="mb-3 text-sm font-semibold text-foreground">Sections</h3>
          <ul className="space-y-3">
            {r.sections.map((s) => (
              <li key={s.name} className="space-y-1 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="truncate text-foreground">{s.name}</span>
                  <span className="tabular-nums text-muted-foreground">{s.average ?? "–"} / {s.total ?? "–"} · {pct(s.percent)}</span>
                </div>
                <Meter value={s.percent} />
                {s.correct !== null && (
                  <p className="text-xs text-muted-foreground">On average {s.correct} right{s.partial ? `, ${s.partial} partly right` : ""}, {s.wrong} wrong, {s.blank} blank</p>
                )}
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>

      <GlassCard className="space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Topics, weakest first</h3>
          <p className="text-xs text-muted-foreground">Share of the marks earned in each topic. Students see their own weak topics with a link to practise them.</p>
        </div>
        <Table head={["Topic", "Area", "Questions", "Marks earned", "", "Right", "Wrong", "Blank"]}>
          {r.topics.map((t) => (
            <tr key={`${t.category}:${t.topic}`}>
              <td className="py-2 pr-3 text-foreground">{t.topic}</td>
              <td className="py-2 pr-3 text-muted-foreground">{t.category}</td>
              <td className="py-2 pr-3 tabular-nums">{t.questions}</td>
              <td className="py-2 pr-3 tabular-nums">{pct(t.percent)}</td>
              <td className="w-32 py-2 pr-3"><Meter value={t.percent} /></td>
              <td className="py-2 pr-3 tabular-nums">{t.correct + t.partial}</td>
              <td className="py-2 pr-3 tabular-nums">{t.wrong}</td>
              <td className="py-2 pr-3 tabular-nums">{t.blank}</td>
            </tr>
          ))}
        </Table>
      </GlassCard>

      <GlassCard className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Questions</h3>
            <p className="text-xs text-muted-foreground">
              {flagged.length ? `${flagged.length} ${flagged.length === 1 ? "question needs" : "questions need"} a look.` : "Nothing unusual found."}
              {" "}Notes come from fixed rules once 10 students have answered. They are a reason to look, not a verdict.
              {!r.shows_questions && " The wording and answers appear here once students can see them."}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Switch id="only-flagged" checked={onlyFlagged} onCheckedChange={setOnlyFlagged} disabled={!flagged.length} />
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

      {r.branches.length > 1 && (
        <GlassCard className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground">Branches and sections</h3>
          <Table head={["Branch", "Section", "Finished", "Average", "", ...(r.pass_percent !== null ? ["Passed"] : [])]}>
            {r.branches.map((b) => (
              <tr key={`${b.branch}:${b.section}`}>
                <td className="py-2 pr-3 text-foreground">{b.branch || "–"}</td>
                <td className="py-2 pr-3">{b.section || "–"}</td>
                <td className="py-2 pr-3 tabular-nums">{b.finished}</td>
                <td className="py-2 pr-3 tabular-nums">{pct(b.average_percent)}</td>
                <td className="w-32 py-2 pr-3"><Meter value={b.average_percent} /></td>
                {r.pass_percent !== null && <td className="py-2 pr-3 tabular-nums">{b.passed}</td>}
              </tr>
            ))}
          </Table>
        </GlassCard>
      )}
    </div>
  )
}
