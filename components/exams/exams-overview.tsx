"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts"
import { BarChart3, BookOpen, CheckCircle2, FileCheck2, GitBranch, TrendingUp, Users } from "lucide-react"
import { AdminStatCard, IconTile, adminCardColor } from "@/components/admin-stat-card"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import { ChartContainer, ChartTooltip } from "@/components/ui/chart"
import { Num } from "@/components/exams/card-parts"
import { FilterSelect } from "@/components/exams/question-filters"
import { formatWhen } from "@/lib/exams"
import { cn } from "@/lib/utils"
import api from "@/lib/api"

interface Overview {
  exams: { id: number; title: string; type: string | null; starts_at: string; phase: string; finished: number; average_percent: number | null
    pass_percent: number | null; pass_rate: number | null }[]
  students: number
  /** Finished papers of all exams; `passed` of `judged` in those with a pass mark */
  papers: number; passed: number; judged: number
  average_percent: number | null
  branches: { branch: string; students: number; average_percent: number }[]
  topics: { category: string; topic: string; percent: number | null; exams: number; answers: number }[]
}

const PERIODS = [{ value: "90", label: "3 months" }, { value: "180", label: "6 months" }, { value: "365", label: "1 year" }, { value: "", label: "All" }]
const FEW = 6

function PanelHead({ icon, color, title, note }: { icon: typeof Users; color: string; title: string; note: string }) {
  return (
    <div className="mb-4 flex items-center gap-2.5">
      <IconTile icon={icon} color={color} />
      <div>
        <h3 className="font-serif font-semibold text-foreground">{title}</h3>
        <p className="text-xs text-muted-foreground">{note}</p>
      </div>
    </div>
  )
}

/** Names with a bar from 0 to 100% that grows in. `toned`: coloured by how good it is. */
function Bars({ rows, toned = false }: { rows: { key: string; name: string; note: string; percent: number }[]; toned?: boolean }) {
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => {
        const v = Math.max(0, Math.min(100, r.percent))
        return (
          <li key={r.key} className="space-y-1 text-sm">
            <div className="flex justify-between gap-2">
              <span className="truncate text-foreground">{r.name} <span className="text-xs text-muted-foreground">· {r.note}</span></span>
              <span className="font-semibold tabular-nums text-foreground">{r.percent}%</span>
            </div>
            <span className="block h-2 overflow-hidden rounded-full bg-secondary" aria-hidden>
              <motion.span className={cn("block h-full rounded-full", !toned ? "bg-primary" : v < 40 ? "bg-danger" : v < 70 ? "bg-warning" : "bg-success")}
                initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ delay: 0.1 + i * 0.05, duration: 0.7, ease: "easeOut" }} />
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** Every exam at a glance: average and pass rate of each, branches, and the weakest topics over all of them.
 *  `base`: where one exam's results are, e.g. "/admin/exams". `recent`: also a table of the last exams,
 *  for a page that has no list of its own. */
export function ExamsOverview({ base, types = [], recent = false }: { base: string; types?: string[]; recent?: boolean }) {
  const router = useRouter()
  const [data, setData] = useState<Overview | null>(null)
  const [state, setState] = useState<"loading" | "failed" | "ready">("loading")
  const [days, setDays] = useState("180")
  const [type, setType] = useState("")
  const [allTopics, setAllTopics] = useState(false)
  const [tries, setTries] = useState(0)

  useEffect(() => {
    const stop = new AbortController()
    setState("loading")
    api.get("/exam-results/overview", { params: { days, type }, signal: stop.signal })
      .then((r) => { setData({ branches: [], papers: 0, passed: 0, judged: 0, ...r.data }); setState("ready") })
      .catch(() => { if (!stop.signal.aborted) setState("failed") })
    return () => stop.abort()
  }, [days, type, tries])

  if (state === "failed") {
    return (
      <GlassCard className="py-8 text-center text-sm text-muted-foreground">
        Could not load the overview of exams. <Button variant="link" className="px-1" onClick={() => setTries((t) => t + 1)}>Try again</Button>
      </GlassCard>
    )
  }
  if (!data) {
    return (
      <div className="space-y-4" aria-label="Loading">
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="shimmer h-32 rounded-2xl" style={{ animationDelay: `${i * 80}ms` }} />)}</div>
        <div className="shimmer h-72 rounded-xl" />
      </div>
    )
  }

  const taken = data.exams.filter((e) => e.finished > 0)
  const anyPass = taken.some((e) => e.pass_rate !== null)
  // An exam that is still open has only its first marks: not compared yet
  const scored = taken.filter((e) => e.average_percent !== null && e.phase === "ended")
  const last = scored.at(-1), before = scored.at(-2)
  const change = last && before ? Math.round((last.average_percent! - before.average_percent!) * 10) / 10 : null
  const passRate = data.judged ? Math.round((1000 * data.passed) / data.judged) / 10 : null
  const points = taken.map((e) => ({ ...e, day: new Date(e.starts_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) }))
  const topics = data.topics.filter((t) => t.percent !== null)
  const open = (id: number | undefined) => { if (id) router.push(`${base}/${id}`) }

  return (
    <div className={cn("space-y-4 transition-opacity", state === "loading" && "opacity-60")} aria-busy={state === "loading"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Period" className="flex gap-1 rounded-xl border border-border/60 bg-secondary p-1">
          {PERIODS.map((p) => (
            <button key={p.value} type="button" aria-pressed={days === p.value} onClick={() => setDays(p.value)}
              className={cn("rounded-lg px-3 py-1.5 text-xs font-semibold transition-all", days === p.value ? "bg-primary text-primary-foreground shadow-sm" : "text-soft-foreground hover:bg-background/60 hover:text-foreground")}>
              {p.label}
            </button>
          ))}
        </div>
        {types.length > 0 && <FilterSelect label="Test type" all="All types" value={type} onChange={setType} options={types.map((t) => ({ value: t, label: t }))} />}
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <AdminStatCard index={0} icon={FileCheck2} label="Exams taken" value={<Num value={taken.length} />} sub={`${data.papers} ${data.papers === 1 ? "paper" : "papers"} finished`} />
        <AdminStatCard index={1} icon={Users} label="Students" value={<Num value={data.students} />} sub="took at least one exam" delay={0.07} />
        <AdminStatCard index={2} icon={TrendingUp} label="Average marks" delay={0.14} bar={data.average_percent ?? undefined}
          value={data.average_percent === null ? "–" : <Num value={data.average_percent} suffix="%" />}
          sub={change === null ? "average of the exams" : change === 0 ? "Last exam: same as before" : `Last exam ${Math.abs(change)} points ${change > 0 ? "higher" : "lower"}`} />
        <AdminStatCard index={3} icon={CheckCircle2} label="Passed" delay={0.21} bar={passRate ?? undefined}
          value={passRate === null ? "–" : <Num value={passRate} suffix="%" />} sub={passRate === null ? "No pass mark was set" : `${data.passed} of ${data.judged} papers`} />
      </div>

      {taken.length === 0 ? (
        <GlassCard className="py-10 text-center">
          <BarChart3 className="mx-auto h-8 w-8 text-muted-foreground/60" aria-hidden />
          <p className="mt-3 text-sm text-foreground">No finished exams in this period yet</p>
          <p className="text-xs text-muted-foreground">Charts appear here once students have finished an exam.</p>
        </GlassCard>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
            <GlassCard className={cn("card-hover relative overflow-hidden border-primary/20", topics.length ? "lg:col-span-3" : "lg:col-span-5")}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-coding to-success" aria-hidden />
              <PanelHead icon={BarChart3} color={adminCardColor(0)} title="Exam by exam" note={`Average marks${anyPass ? " and students who passed" : ""}. Choose a bar to open that exam.`} />
              <ChartContainer config={{ average_percent: { label: "Average", color: "var(--primary)" }, pass_rate: { label: "Passed", color: "var(--success)" } }} className="h-[250px] w-full">
                <ComposedChart data={points} margin={{ left: -16, right: 8, top: 8, bottom: 0 }} className="cursor-pointer" accessibilityLayer
                  onClick={(s) => { const i = s?.activeTooltipIndex; if (i !== undefined && i !== null) open(points[Number(i)]?.id) }}>
                  <defs>
                    <linearGradient id="examAverage" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.45} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="id" tickFormatter={(id: number) => points.find((p) => p.id === id)?.day ?? ""} stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} minTickGap={12} />
                  <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <ChartTooltip cursor={{ fill: "var(--secondary)", opacity: 0.6 }} content={({ active, payload }) => {
                    const e = active ? (payload?.[0]?.payload as (typeof points)[number] | undefined) : undefined
                    return e ? (
                      <div className="max-w-56 space-y-1 rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
                        <p className="font-semibold">{e.title}</p>
                        <p className="text-muted-foreground">{[e.type, e.day].filter(Boolean).join(" · ")}</p>
                        <p>Average {e.average_percent ?? "–"}%{e.pass_rate !== null && ` · passed ${e.pass_rate}%`}</p>
                        <p>{e.finished} finished</p>
                      </div>
                    ) : null
                  }} />
                  <Bar dataKey="average_percent" fill="url(#examAverage)" radius={[6, 6, 0, 0]} maxBarSize={40} animationDuration={900} />
                  {anyPass && <Line dataKey="pass_rate" stroke="var(--color-pass_rate)" strokeWidth={2.5} dot={{ r: 4, fill: "var(--color-pass_rate)" }} activeDot={{ r: 6 }} animationDuration={900} />}
                </ComposedChart>
              </ChartContainer>
              {anyPass && (
                <p className="mt-2 flex flex-wrap justify-center gap-x-4 text-xs text-soft-foreground">
                  <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary" aria-hidden />Average marks</span>
                  <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-success" aria-hidden />Students who passed</span>
                </p>
              )}
            </GlassCard>

            {topics.length > 0 && (
              <GlassCard className="card-hover relative overflow-hidden border-warning/20 lg:col-span-2">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-danger via-warning to-success" aria-hidden />
                <PanelHead icon={BookOpen} color={adminCardColor(3)} title="Weakest topics" note="Share of the marks earned, over all exams" />
                <Bars toned rows={(allTopics ? topics : topics.slice(0, FEW)).map((t) => ({ key: `${t.category}:${t.topic}`, name: t.topic, note: t.category, percent: t.percent! }))} />
                {topics.length > FEW && <Button variant="ghost" size="sm" className="-ml-2 mt-3" aria-expanded={allTopics} onClick={() => setAllTopics(!allTopics)}>{allTopics ? "Show fewer" : `Show ${topics.length - FEW} more`}</Button>}
              </GlassCard>
            )}
          </div>

          {data.branches.length > 0 && (
            <GlassCard className="card-hover relative overflow-hidden border-coding/20">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-coding via-primary to-transparent" aria-hidden />
              <PanelHead icon={GitBranch} color={adminCardColor(5)} title="Branches" note="Average marks over these exams, best first" />
              <Bars rows={data.branches.map((b) => ({ key: b.branch, name: b.branch, note: `${b.students} ${b.students === 1 ? "student" : "students"}`, percent: b.average_percent }))} />
            </GlassCard>
          )}

          {recent && (
            <GlassCard className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Exam</th><th className="py-2 pr-3 font-medium">Finished</th>
                    <th className="py-2 pr-3 font-medium">Average</th>{anyPass && <th className="py-2 pr-3 font-medium">Passed</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[...taken].reverse().slice(0, 10).map((e) => (
                    <tr key={e.id}>
                      <td className="py-2 pr-3">
                        <Link href={`${base}/${e.id}`} className="font-medium text-foreground hover:text-primary">{e.title}</Link>
                        <p className="text-xs text-muted-foreground">{[e.type, formatWhen(e.starts_at)].filter(Boolean).join(" · ")}</p>
                      </td>
                      <td className="py-2 pr-3 tabular-nums">{e.finished}</td>
                      <td className="py-2 pr-3 tabular-nums">{e.average_percent === null ? "–" : `${e.average_percent}%`}</td>
                      {anyPass && <td className="py-2 pr-3 tabular-nums">{e.pass_rate === null ? "–" : `${e.pass_rate}% (mark ${e.pass_percent}%)`}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </GlassCard>
          )}
        </>
      )}
      <p className="text-xs text-muted-foreground">Up to the last 30 exams. Topics fill in about 10 minutes after each exam is over.</p>
    </div>
  )
}
