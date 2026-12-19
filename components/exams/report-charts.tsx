"use client"

import { CartesianGrid, ReferenceLine, Scatter, ScatterChart, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip } from "@/components/ui/chart"

/** A cell's background for 0 to 100 percent: the stronger, the more. Light enough that text stays readable on it. */
function shade(value: number | null) {
  return value === null ? undefined : { backgroundColor: `color-mix(in oklab, var(--primary) ${Math.round(4 + Math.max(0, Math.min(100, value)) * 0.46)}%, transparent)` }
}

function pct(n: number | null) {
  return n === null ? "–" : `${n}%`
}

export function ShadeLegend() {
  return (
    <p className="flex items-center gap-2 text-xs text-muted-foreground">
      0%<span className="flex overflow-hidden rounded-sm" aria-hidden>{[0, 20, 40, 60, 80, 100].map((v) => <span key={v} className="h-3 w-5" style={shade(v)} />)}</span>100%
    </p>
  )
}

export interface BranchSections { sections: string[]; rows: { branch: string; finished: number; percents: (number | null)[] }[] }

/** Branches down, sections across, the share of the marks in each cell. */
export function BranchHeat({ table }: { table: BranchSections }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max border-separate border-spacing-1 text-sm">
        <thead>
          <tr className="text-xs text-muted-foreground">
            <th className="py-1 pr-3 text-left font-medium">Branch</th>
            {table.sections.map((s, i) => <th key={i} className="max-w-40 px-2 py-1 text-center font-medium">{s}</th>)}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r) => (
            <tr key={r.branch}>
              <th scope="row" className="whitespace-nowrap py-1 pr-3 text-left font-medium text-foreground">{r.branch} <span className="text-xs font-normal text-muted-foreground">{r.finished} {r.finished === 1 ? "student" : "students"}</span></th>
              {r.percents.map((p, i) => <td key={i} className="min-w-20 rounded-md px-2 py-2 text-center tabular-nums text-foreground" style={shade(p)}>{pct(p)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Share who got it right, per difficulty. */
export function DifficultyBars({ rows }: { rows: { difficulty: string; questions: number; percent: number | null }[] }) {
  return (
    <ul className="space-y-4">
      {rows.map((d) => (
        <li key={d.difficulty} className="space-y-1.5 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-foreground">{d.difficulty} <span className="text-xs text-muted-foreground">{d.questions} {d.questions === 1 ? "question" : "questions"}</span></span>
            <span className="font-semibold tabular-nums text-foreground">{pct(d.percent)}</span>
          </div>
          <span className="block h-3 overflow-hidden rounded-sm bg-primary/15" aria-hidden><span className="block h-full rounded-sm bg-primary" style={{ width: `${d.percent ?? 0}%` }} /></span>
        </li>
      ))}
    </ul>
  )
}

/** Each student as a dot: minutes across, marks up. Nobody is named. */
export function TimeAndMarks({ points, passPercent }: { points: [number, number][]; passPercent: number | null }) {
  const data = points.map(([minutes, percent]) => ({ minutes, percent: Math.max(0, percent), real: percent }))
  const tick = { fill: "var(--muted-foreground)" }
  return (
    <div className="space-y-1">
      <ChartContainer config={{ percent: { label: "Marks", color: "var(--primary)" } }} className="h-[240px] w-full">
        <ScatterChart margin={{ left: 0, right: 12, top: 8, bottom: 16 }} accessibilityLayer>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis type="number" dataKey="minutes" domain={[0, "dataMax"]} tickFormatter={(v: number) => `${Math.round(v)}`} tick={tick} fontSize={11} tickLine={false} stroke="var(--border)"
            label={{ value: "Minutes taken", position: "insideBottom", offset: -10, fontSize: 11, fill: "var(--muted-foreground)" }} />
          <YAxis type="number" dataKey="percent" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v: number) => `${v}%`} width={40} tick={tick} fontSize={11} tickLine={false} axisLine={false} />
          <ChartTooltip cursor={false} content={({ active, payload }) => {
            const p = active ? (payload?.[0]?.payload as (typeof data)[number] | undefined) : undefined
            return p ? <div className="rounded-lg border border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md">{p.real}% in {p.minutes} min</div> : null
          }} />
          {passPercent !== null && <ReferenceLine y={passPercent} stroke="var(--warning)" strokeDasharray="4 3" />}
          <Scatter data={data} fill="var(--color-percent)" fillOpacity={0.6} stroke="var(--card)" strokeWidth={1} isAnimationActive={false} />
        </ScatterChart>
      </ChartContainer>
      {passPercent !== null && (
        <p className="flex items-center justify-end gap-2 text-xs text-muted-foreground"><span className="w-5 border-t-2 border-dashed border-warning" aria-hidden />Pass mark {passPercent}%</p>
      )}
    </div>
  )
}

/** Every question as a cell, shaded by the share who got it right. Click one to see it. */
export function QuestionMap({ questions, onOpen }: {
  questions: { id: number; section: string; number: number; topic: string; percent: number | null }[]; onOpen: () => void
}) {
  const sections = [...new Set(questions.map((q) => q.section))]
  return (
    <div className="space-y-4">
      {sections.map((s) => (
        <div key={s} className="space-y-1.5">
          <p className="text-xs font-medium text-soft-foreground">{s}</p>
          <ul className="flex flex-wrap gap-1">
            {questions.filter((q) => q.section === s).map((q) => {
              const label = `${s}, question ${q.number}, ${q.topic}: ${q.percent === null ? "nobody had it" : `${q.percent}% right`}`
              return (
                <li key={q.id}>
                  <button type="button" onClick={onOpen} title={label} aria-label={label} style={shade(q.percent)}
                    className="flex h-11 w-11 flex-col items-center justify-center rounded-md border border-border/60 leading-tight transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-primary">
                    <span className="text-[10px] text-soft-foreground">Q{q.number}</span>
                    <span className="text-xs font-semibold tabular-nums text-foreground">{q.percent === null ? "–" : Math.round(q.percent)}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
