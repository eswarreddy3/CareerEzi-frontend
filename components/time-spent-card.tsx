"use client"

import { useEffect, useState } from "react"
import { Clock, Loader2 } from "lucide-react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { GlassCard } from "@/components/glass-card"
import { ChartContainer, ChartTooltip } from "@/components/ui/chart"
import api from "@/lib/api"
import { cn } from "@/lib/utils"
import { formatDuration, TIME_SAVED_EVENT, type TimeSpent } from "@/lib/time-spent"

const PERIODS = [7, 30, 90] as const

const asDate = (iso: string) => new Date(`${iso}T00:00:00`)
const longDay = (iso: string) => asDate(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })

/** Time spent per day: totals plus a bar per day. `endpoint` picks whose (own, or a student's for admins). */
export function TimeSpentCard({ endpoint, title = "Time on CareerEzi", className }: {
  endpoint: string
  title?: string
  className?: string
}) {
  const [days, setDays] = useState<number>(7)
  const [data, setData] = useState<TimeSpent | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    const load = (background = false) => {
      api.get<TimeSpent>(endpoint, { params: { days } })
        .then((res) => { if (live) { setData(res.data); setFailed(false) } })
        .catch(() => { if (live && !background) setFailed(true) })
    }
    load()
    // The student's own card keeps up while the page stays open; an admin's view of a student doesn't need to
    const onSaved = () => load(true)
    const own = endpoint.startsWith("/student/")
    if (own) window.addEventListener(TIME_SAVED_EVENT, onSaved)
    return () => {
      live = false
      if (own) window.removeEventListener(TIME_SAVED_EVENT, onSaved)
    }
  }, [endpoint, days])

  // Whole-hour or 15-minute steps read better than recharts' arbitrary minutes
  const peak = Math.max(0, ...(data?.days.map((d) => d.seconds) ?? []))
  const step = [900, 1800, 3600, 7200, 14400].find((s) => peak <= s * 4) ?? 21600
  const ticks = Array.from({ length: Math.max(1, Math.ceil(peak / step)) + 1 }, (_, i) => i * step)

  return (
    <GlassCard className={cn("min-w-0", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 className="font-semibold font-serif text-foreground flex items-center gap-2">
          <Clock className="h-5 w-5 text-primary" />{title}
        </h3>
        <div className="flex gap-1" role="group" aria-label="Period">
          {PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={days === p}
              onClick={() => setDays(p)}
              className={cn(
                "px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors",
                days === p
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              )}
            >
              {p} days
            </button>
          ))}
        </div>
      </div>

      {failed ? (
        <p className="text-sm text-muted-foreground text-center py-10">Couldn&apos;t load time spent. Refresh to try again.</p>
      ) : !data ? (
        <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 text-primary animate-spin" /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {[
              ["Today", formatDuration(data.today_seconds)],
              [`Last ${data.days.length} days`, formatDuration(data.total_seconds)],
              ["Average per active day", formatDuration(data.avg_seconds_per_active_day)],
              ["Days active", `${data.active_days} of ${data.days.length}`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg bg-secondary/50 p-3">
                <p className="text-lg font-bold text-foreground">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>

          {data.total_seconds === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No time recorded in this period.</p>
          ) : (
            <ChartContainer config={{ seconds: { label: "Time", color: "var(--primary)" } }} className="h-[200px] w-full">
              <BarChart data={data.days} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} accessibilityLayer>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="date" tickLine={false} axisLine={false} fontSize={11} minTickGap={16}
                  tickFormatter={(d: string) => asDate(d).toLocaleDateString("en-IN",
                    days === 7 ? { weekday: "short" } : { day: "numeric", month: "short" })}
                />
                <YAxis
                  width={60} tickLine={false} axisLine={false} fontSize={11}
                  ticks={ticks} domain={[0, ticks[ticks.length - 1]]} tickFormatter={formatDuration}
                />
                <ChartTooltip
                  cursor={{ fill: "var(--secondary)", opacity: 0.5 }}
                  content={({ active, payload }) => {
                    const p = payload?.[0]?.payload as TimeSpent["days"][number] | undefined
                    return active && p ? (
                      <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-xl">
                        <p className="text-muted-foreground">{longDay(p.date)}</p>
                        <p className="font-semibold text-foreground">{formatDuration(p.seconds)}</p>
                      </div>
                    ) : null
                  }}
                />
                <Bar dataKey="seconds" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
              </BarChart>
            </ChartContainer>
          )}
          <p className="text-xs text-muted-foreground mt-3">
            Counts time the website or app is open and in use.
            {data.tracked_since && ` Daily tracking started ${longDay(data.tracked_since)}.`}
          </p>
        </>
      )}
    </GlassCard>
  )
}
