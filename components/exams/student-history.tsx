"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { IdCard, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { downloadReportCards, formatWhen } from "@/lib/exams"
import api from "@/lib/api"

interface History {
  name: string; branch: string | null; section: string | null; roll_number: string | null
  exams: { exam_id: number; title: string; type: string | null; starts_at: string; score: number; total: number; percent: number | null
    average_percent: number | null; place: number; passed: boolean | null }[]
}

/** One student's marks in every exam this person can see, against the average of the others. */
export function StudentHistoryDialog({ userId, name, examLink, reportCard, onClose }: {
  userId: number; name: string
  /** Where an exam's results are, e.g. (id) => `/admin/exams/${id}` */
  examLink?: (examId: number) => string
  /** The exams and college of the report card: the progress report's choices. Without them, its newest exams */
  reportCard?: Record<string, unknown>
  onClose: () => void
}) {
  const [data, setData] = useState<History | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    api.get(`/exam-results/students/${userId}`).then((r) => setData(r.data)).catch(() => setFailed(true))
  }, [userId])

  const [making, setMaking] = useState(false)
  const card = async () => {
    setMaking(true)
    const file = `${name.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "") || "student"}_report_card.pdf`
    try { await downloadReportCards({ ...reportCard, user_id: userId }, file) } catch (err: any) { toast.error(err.message) } finally { setMaking(false) }
  }
  const points = (data?.exams ?? []).map((e) => ({ name: e.title, student: e.percent, average: e.average_percent }))
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border bg-popover sm:max-w-3xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <DialogTitle className="font-serif text-foreground">Exam history of {name}</DialogTitle>
            {data && (
              <Button variant="outline" size="sm" className="border-border" disabled={making} onClick={card}>
                {making ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <IdCard className="mr-2 h-4 w-4" />}Report card (PDF)
              </Button>
            )}
          </div>
          <DialogDescription>
            {data ? [data.roll_number, data.branch, data.section && `Section ${data.section}`].filter(Boolean).join(" · ") || "Every exam you can see"
              : "Every exam you can see that they finished"}
          </DialogDescription>
        </DialogHeader>
        {failed ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Could not load their exams.</p>
        ) : !data ? (
          <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading" /></div>
        ) : (
          <div className="space-y-5">
            {points.length > 1 && (
              <ChartContainer config={{ student: { label: name, color: "var(--primary)" }, average: { label: "Average of everyone who took it", color: "var(--muted-foreground)" } }}
                className="h-[200px] w-full">
                <LineChart data={points} margin={{ left: -16, right: 8, top: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" hide />
                  <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Line dataKey="student" stroke="var(--color-student)" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                  <Line dataKey="average" stroke="var(--color-average)" strokeDasharray="4 4" dot={false} connectNulls />
                </LineChart>
              </ChartContainer>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Exam</th><th className="py-2 pr-3 font-medium">Marks</th>
                    <th className="py-2 pr-3 font-medium">Average</th><th className="py-2 pr-3 font-medium">Rank</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[...data.exams].reverse().map((e) => (
                    <tr key={e.exam_id}>
                      <td className="py-2 pr-3">
                        {examLink ? <Link href={examLink(e.exam_id)} className="font-medium text-foreground hover:text-primary">{e.title}</Link>
                          : <span className="font-medium text-foreground">{e.title}</span>}
                        <p className="text-xs text-muted-foreground">{[e.type, formatWhen(e.starts_at)].filter(Boolean).join(" · ")}</p>
                      </td>
                      <td className="py-2 pr-3 tabular-nums">
                        {e.score} / {e.total} <span className="text-muted-foreground">({e.percent ?? "–"}%)</span>
                        {e.passed !== null && <Badge variant="outline" className={`chip ml-2 ${e.passed ? "chip-success" : "chip-danger"}`}>{e.passed ? "Passed" : "Not passed"}</Badge>}
                      </td>
                      <td className="py-2 pr-3 tabular-nums">{e.average_percent === null ? "–" : `${e.average_percent}%`}</td>
                      <td className="py-2 pr-3 tabular-nums">{e.place}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
