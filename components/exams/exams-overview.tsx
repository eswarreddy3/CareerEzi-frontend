"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"
import { Loader2 } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { FilterSelect } from "@/components/exams/question-filters"
import { formatWhen } from "@/lib/exams"
import { cn } from "@/lib/utils"
import api from "@/lib/api"

interface Overview {
  exams: { id: number; title: string; type: string | null; starts_at: string; finished: number; average_percent: number | null
    pass_percent: number | null; pass_rate: number | null }[]
  students: number
  average_percent: number | null
  topics: { category: string; topic: string; percent: number | null; exams: number; answers: number }[]
}

const PERIODS = [{ value: "90", label: "Last 3 months" }, { value: "180", label: "Last 6 months" }, { value: "365", label: "Last year" }]

/** Every exam at a glance: average and pass rate of each, and the weakest topics over all of them.
 *  `base`: where one exam's results are, e.g. "/admin/exams". */
export function ExamsOverview({ base, types = [] }: { base: string; types?: string[] }) {
  const [data, setData] = useState<Overview | null>(null)
  const [failed, setFailed] = useState(false)
  const [days, setDays] = useState("180")
  const [type, setType] = useState("")

  useEffect(() => {
    setFailed(false)
    api.get("/exam-results/overview", { params: { days, type } }).then((r) => setData(r.data)).catch(() => setFailed(true))
  }, [days, type])

  if (failed) return <GlassCard className="py-8 text-center text-sm text-muted-foreground">Could not load the overview of exams.</GlassCard>
  if (!data) return <GlassCard className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading" /></GlassCard>
  const taken = data.exams.filter((e) => e.finished > 0)
  const anyPass = taken.some((e) => e.pass_rate !== null)
  const points = taken.map((e) => ({ name: e.title, average: e.average_percent, passed: e.pass_rate }))

  return (
    <GlassCard className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-semibold text-foreground">All exams at a glance</h2>
          <p className="text-xs text-muted-foreground">Up to the last 30 exams. Topics fill in about 10 minutes after each exam is over.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {types.length > 0 && <FilterSelect label="Test type" all="All types" value={type} onChange={setType} options={types.map((t) => ({ value: t, label: t }))} />}
          <FilterSelect label="Period" all="Any time" value={days} onChange={setDays} options={PERIODS} />
        </div>
      </div>
      {taken.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No finished exams in this period yet.</p>
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-4 text-center">
            {[["Exams", taken.length], ["Students who took one", data.students], ["Average of the exams", data.average_percent === null ? "–" : `${data.average_percent}%`]].map(([label, value]) => (
              <div key={label}><dd className="text-xl font-bold tabular-nums text-foreground">{value}</dd><dt className="text-xs text-muted-foreground">{label}</dt></div>
            ))}
          </dl>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <p className="mb-2 text-sm font-medium text-foreground">Average{anyPass && " and share who passed"}, exam by exam</p>
              <ChartContainer config={{ average: { label: "Average %", color: "var(--primary)" }, passed: { label: "Passed %", color: "var(--success)" } }}
                className="h-[220px] w-full">
                <LineChart data={points} margin={{ left: -16, right: 8, top: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" hide />
                  <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Line dataKey="average" stroke="var(--color-average)" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                  {anyPass && <Line dataKey="passed" stroke="var(--color-passed)" strokeWidth={2} dot={{ r: 3 }} connectNulls />}
                </LineChart>
              </ChartContainer>
            </div>
            <div className="lg:col-span-2">
              <p className="mb-2 text-sm font-medium text-foreground">Weakest topics</p>
              {data.topics.length === 0 ? (
                <p className="text-sm text-muted-foreground">Not enough answers yet.</p>
              ) : (
                <ul className="space-y-2">
                  {data.topics.slice(0, 8).map((t) => {
                    const v = Math.max(0, Math.min(100, t.percent ?? 0))
                    return (
                      <li key={`${t.category}:${t.topic}`} className="space-y-1 text-sm">
                        <div className="flex justify-between gap-2">
                          <span className="truncate text-foreground">{t.topic} <span className="text-xs text-muted-foreground">· {t.category}</span></span>
                          <span className="tabular-nums text-muted-foreground">{t.percent}%</span>
                        </div>
                        <span className="block h-1.5 overflow-hidden rounded-full bg-secondary">
                          <span className={cn("block h-full rounded-full", v < 40 ? "bg-danger" : v < 70 ? "bg-warning" : "bg-success")} style={{ width: `${v}%` }} />
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
          <div className="overflow-x-auto">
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
          </div>
        </>
      )}
    </GlassCard>
  )
}
