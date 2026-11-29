"use client"

// Jobs page: the student's FINAL resume scored against one job's description.
// The score comes from the backend rules (resume_ats.check_resume on the ATS
// template — the PDF that gets sent); the AI only reads the job description,
// once per job for everyone (stored on the job, usually already read in the
// background). Also shows rules-based eligibility and, with AI Job Assist,
// drafts a cover letter / referral ask / recruiter email.

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, CheckCircle2, Download, ExternalLink, Loader2, Wand2, XCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { apiError } from "@/lib/career-profile"
import { downloadFinalPdf, jobMatch, JOB_HANDOFF_KEY, type JobMatchReport } from "@/lib/final-resume"
import { cn } from "@/lib/utils"
import { EligibilityPanel } from "@/components/jobs/eligibility"
import { ApplicationWriter } from "@/components/jobs/application-writer"

export interface MatchJob {
  id: string; title: string; company: string; description: string | null
}

export function scoreTone(n: number) {
  return n >= 75 ? "text-success" : n >= 50 ? "text-warning" : "text-danger"
}

export function ResumeMatchDialog({ job, studentName, onClose, onApply, onScored, applied }: {
  job: MatchJob | null
  studentName: string
  onClose: () => void
  onApply: () => void
  onScored: (id: string, brief: { score: number; percent: number | null }) => void
  /** Already in the student's application tracker. */
  applied?: boolean
}) {
  const router = useRouter()
  const [report, setReport] = useState<JobMatchReport | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    if (!job) return
    setReport(null); setError(null)
    let live = true
    jobMatch(job.id, true)
      .then((r) => {
        if (!live) return
        setReport(r)
        onScored(job.id, { score: r.score, percent: r.match?.percent ?? null })
      })
      .catch((err) => live && setError(apiError(err, "Couldn't check this job")))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.id])

  const improve = () => {
    if (!job) return
    try {
      // The ATS tab uses the job's stored AI read (job_id, free); the text is the fallback.
      sessionStorage.setItem(JOB_HANDOFF_KEY, JSON.stringify({
        job_id: job.id, text: `${job.title} at ${job.company}\n\n${job.description ?? ""}`.trim(),
      }))
    } catch { /* storage unavailable — the ATS tab just opens empty */ }
    router.push("/resume?tab=ats")
  }

  const download = async () => {
    setDownloading(true)
    try { await downloadFinalPdf(studentName) } catch { toast.error("Couldn't download your resume") }
    finally { setDownloading(false) }
  }

  const m = report?.match
  const missing = m?.must_have.filter((k) => !k.found) ?? []
  const found = m?.must_have.filter((k) => k.found) ?? []
  const fixes = report?.checks.filter((c) => c.status !== "pass" && c.category !== "match").slice(0, 3) ?? []

  return (
    <Dialog open={!!job} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Resume match</DialogTitle>
          <DialogDescription>{job ? `${job.title} · ${job.company}` : ""}</DialogDescription>
        </DialogHeader>

        {error ? (
          <p className="text-sm text-danger">{error}</p>
        ) : !report ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-6 justify-center">
            <Loader2 className="h-4 w-4 animate-spin" /> Reading the job and checking your final resume…
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-secondary/40 p-3 text-center">
                <div className={cn("text-3xl font-bold tabular-nums", scoreTone(report.score))}>{report.score}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{m ? "Score for this job" : "General resume score"}</div>
              </div>
              <div className="rounded-xl border border-border bg-secondary/40 p-3 text-center">
                <div className={cn("text-3xl font-bold tabular-nums", m ? scoreTone(m.percent) : "text-muted-foreground")}>
                  {m ? `${m.percent}%` : "—"}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">Requirements matched</div>
              </div>
            </div>

            {report.match_error && (
              <p className="text-xs text-warning flex gap-1.5"><AlertTriangle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />{report.match_error.message}</p>
            )}

            {m && (
              <div className="space-y-2">
                {missing.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-foreground mb-1.5">Missing must-haves</div>
                    <div className="flex flex-wrap gap-1.5">
                      {missing.map((k) => (
                        <span key={k.keyword} className="chip chip-danger inline-flex items-center gap-1"><XCircle className="h-3 w-3" />{k.keyword}</span>
                      ))}
                    </div>
                  </div>
                )}
                {found.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-foreground mb-1.5">Found in your resume</div>
                    <div className="flex flex-wrap gap-1.5">
                      {found.map((k) => (
                        <span key={k.keyword} className="chip chip-success inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3" />{k.keyword}</span>
                      ))}
                    </div>
                  </div>
                )}
                {missing.length > 0 && (
                  <p className="text-xs text-muted-foreground">Only add skills you genuinely have — interviewers will ask about them.</p>
                )}
              </div>
            )}

            {fixes.length > 0 && (
              <div>
                <div className="text-xs font-medium text-foreground mb-1.5">Quick wins</div>
                <ul className="space-y-1">
                  {fixes.map((c) => (
                    <li key={c.id} className="text-xs text-soft-foreground flex gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-warning flex-shrink-0 mt-0.5" />
                      <span><span className="text-foreground">{c.label}:</span> {c.fix ?? c.message}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <EligibilityPanel eligibility={report.eligibility} />

            {report.ai?.available && job && <ApplicationWriter jobId={job.id} quota={report.ai.quota} />}

            <p className="text-[11px] text-muted-foreground">
              Scored on your final resume ({new Date(report.finalized_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}) as the ATS-safe PDF that you send.
            </p>

            <div className="flex flex-col sm:flex-row gap-2">
              <Button variant="outline" className="flex-1" onClick={improve}>
                <Wand2 className="h-4 w-4 mr-1.5" /> Improve for this job
              </Button>
              <Button variant="outline" className="flex-1" onClick={download} disabled={downloading}>
                {downloading ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Download className="h-4 w-4 mr-1.5" />} Resume PDF
              </Button>
              <Button className="flex-1" onClick={onApply} disabled={!!report.eligibility?.blocking}
                title={report.eligibility?.blocking ? "You don't meet this job's eligibility rules" : undefined}>
                {report.eligibility?.blocking ? "Not eligible" : applied ? "Open again" : "Apply"}
                {!report.eligibility?.blocking && <ExternalLink className="h-4 w-4 ml-1.5" />}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
