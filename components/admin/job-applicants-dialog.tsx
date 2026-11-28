"use client"

// Who applied to one CareerEzi job — read-only for admins. The backend limits it
// to the admin's own students (college admin: their college, branch admin: their
// branch). Statuses are self-reported by students from their tracker.

import { useEffect, useState } from "react"
import { Download, Loader2, Users } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { APPLICATION_STATUSES, fetchJobApplicants, statusMeta, type JobApplicants } from "@/lib/jobs"
import { cn } from "@/lib/utils"
import { StatusTimeline } from "@/components/jobs/application-tracker"

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""

function csvCell(v: unknown) {
  const s = String(v ?? "")
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function downloadApplicationsCsv(filename: string, rows: JobApplicants["applications"]) {
  const head = ["Student", "Email", "Roll no.", "Branch", "Batch", "Job", "Company", "Source", "Status", "Applied on", "Next step", "History"]
  const lines = rows.map((a) => [
    a.student?.name, a.student?.email, a.student?.roll_number, a.student?.branch, a.student?.passout_year,
    a.title, a.company, a.source === "manual" ? "Added by student" : a.source_label, a.status_label,
    fmt(a.applied_at), fmt(a.next_step_at),
    (a.history ?? []).map((h) => `${h.label} ${fmt(h.at)}`).join(" > "),
  ].map(csvCell).join(","))
  const blob = new Blob(["﻿" + [head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function JobApplicantsDialog({ jobId, onClose }: { jobId: number | null; onClose: () => void }) {
  const [data, setData] = useState<JobApplicants | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (jobId == null) return
    setData(null); setError(null)
    let live = true
    fetchJobApplicants(jobId)
      .then((d) => live && setData(d))
      .catch(() => live && setError("Couldn't load applicants"))
    return () => { live = false }
  }, [jobId])

  return (
    <Dialog open={jobId != null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Users className="h-5 w-5" /> Applicants</DialogTitle>
          <DialogDescription>{data ? `${data.job.title} · ${data.job.company}` : ""}</DialogDescription>
        </DialogHeader>

        {error ? <p className="text-sm text-danger">{error}</p> : !data ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </div>
        ) : data.applications.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No students have applied yet.</p>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {APPLICATION_STATUSES.filter((s) => data.counts[s.value]).map((s) => (
                <span key={s.value} className={cn(s.chip, "text-xs")}>{s.label} {data.counts[s.value]}</span>
              ))}
              <Button size="sm" variant="outline" className="ml-auto h-8"
                onClick={() => downloadApplicationsCsv(`applicants-${data.job.company}-${data.job.title}.csv`.replace(/[^\w.-]+/g, "_"), data.applications)}>
                <Download className="h-3.5 w-3.5 mr-1.5" /> CSV
              </Button>
            </div>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-secondary/40 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Student</th>
                    <th className="px-3 py-2 text-left font-medium">Branch</th>
                    <th className="px-3 py-2 text-left font-medium">Status</th>
                    <th className="px-3 py-2 text-left font-medium">Applied</th>
                  </tr>
                </thead>
                <tbody>
                  {data.applications.map((a) => (
                    <tr key={a.id} className="border-t border-border">
                      <td className="px-3 py-2">
                        <div className="font-medium text-foreground">{a.student?.name}</div>
                        <div className="text-xs text-muted-foreground">{a.student?.roll_number || a.student?.email}</div>
                      </td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">
                        {a.student?.branch ?? "—"}{a.student?.passout_year ? ` · ${a.student.passout_year}` : ""}
                      </td>
                      <td className="px-3 py-2">
                        <Badge variant="outline" className={cn("text-xs border", statusMeta(a.status).chip)}>{a.status_label}</Badge>
                        {!a.confirmed && a.status === "applied" && (
                          <Badge variant="outline" className="chip chip-neutral text-xs ml-1" title="The student opened the employer's page but hasn't confirmed applying">Not confirmed</Badge>
                        )}
                        {a.confirmed_by === "email" && (
                          <Badge variant="outline" className="chip chip-success text-xs ml-1" title="Confirmed by an employer email">Verified</Badge>
                        )}
                        <StatusTimeline history={a.history} className="mt-1" />
                      </td>
                      <td className="px-3 py-2 text-xs text-muted-foreground whitespace-nowrap">{fmt(a.applied_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-muted-foreground">Statuses are updated by students in their application tracker.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
