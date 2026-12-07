"use client"

// One job, full page: the posting, eligibility with reasons, required skills,
// resume match against the finalized resume, a mock interview for THIS job, the AI
// writer, and Apply (tracked, with Undo). Same content as the mobile job screen.

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  AlertTriangle, ArrowLeft, Briefcase, Building2, Calendar, CheckCircle2, Clock, ExternalLink, Gauge,
  Loader2, MapPin, MessageSquareText, Wifi, XCircle,
} from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EligibilityBadge, EligibilityPanel } from "@/components/jobs/eligibility"
import { ApplicationWriter } from "@/components/jobs/application-writer"
import { ApplyCheckDialog, markApplyOpened } from "@/components/jobs/apply-check"
import { useJobEmail } from "@/components/jobs/job-email"
import { CATEGORIES } from "@/components/jobs/job-filters"
import { scoreTone } from "@/components/resume-match-dialog"
import { fetchCapabilities, openInterviewRoom, type Capabilities } from "@/lib/ai"
import { notifyExtensionApply } from "@/lib/autofill"
import { fetchFinal, jobMatch, type FinalResume, type JobMatchReport } from "@/lib/final-resume"
import {
  deleteApplication, fetchJob, interviewLevelFor, recordApply, statusMeta, type JobView,
} from "@/lib/jobs"
import { detectSpeechSupport } from "@/lib/speech"
import { cn } from "@/lib/utils"

const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
function ago(iso?: string | null) {
  if (!iso) return ""
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 30 ? `${d} days ago` : fmt(iso)
}

export default function JobPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [job, setJob] = useState<JobView | null | undefined>(undefined)
  const [final, setFinal] = useState<FinalResume | null | undefined>(undefined)
  const [caps, setCaps] = useState<Capabilities | null>(null)

  const load = useCallback(() => {
    fetchJob(id).then(setJob).catch(() => setJob(null))
  }, [id])
  useEffect(() => { load() }, [load])
  useEffect(() => { fetchFinal().then(setFinal).catch(() => setFinal(null)) }, [])
  useEffect(() => { fetchCapabilities().then(setCaps).catch(() => setCaps(null)) }, [])

  if (job === undefined) {
    return <div className="space-y-4"><Skeleton className="h-48 w-full rounded-2xl" /><Skeleton className="h-64 w-full rounded-2xl" /></div>
  }
  if (job === null) {
    return (
      <GlassCard className="p-10 text-center space-y-3">
        <Briefcase className="mx-auto h-10 w-10 text-muted-foreground/40" />
        <p className="text-lg font-medium">This job is no longer listed</p>
        <p className="text-sm text-soft-foreground">It may have closed or expired. Your application, if any, is still in My applications.</p>
        <Button variant="outline" onClick={() => router.push("/jobs")}>Back to jobs</Button>
      </GlassCard>
    )
  }

  const ref = String(job.id)
  const category = CATEGORIES.find((c) => c.value === job.category)?.label
  const daysLeft = job.deadline ? Math.ceil((new Date(job.deadline).getTime() - Date.now()) / 86400000) : null
  const posted = job.posted_at ?? job.created_at

  return (
    <div className="space-y-5">
      <Link href="/jobs" className="inline-flex items-center gap-1.5 text-sm text-soft-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All jobs
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-5 lg:items-start">
        {/* Main column */}
        <div className="space-y-5 min-w-0">
          <GlassCard className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-2xl bg-primary/10 flex-shrink-0"><Building2 className="h-7 w-7 text-primary" /></div>
              <div className="min-w-0 flex-1">
                <h1 className="font-serif text-2xl font-bold text-foreground leading-tight">{job.title}</h1>
                <p className="text-soft-foreground mt-0.5">{job.company}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {job.application && (
                <span className={cn(statusMeta(job.application.status).chip, "inline-flex items-center gap-1")}>
                  <CheckCircle2 className="h-3 w-3" /> {statusMeta(job.application.status).label} · {fmt(job.application.applied_at)}
                </span>
              )}
              <EligibilityBadge eligibility={job.eligibility} />
              {job.scope === "college" && <span className="chip chip-primary">Your college</span>}
              {job.experience && <span className="chip chip-neutral inline-flex items-center gap-1"><Briefcase className="h-3 w-3" />{job.experience}</span>}
              <span className="chip chip-neutral capitalize">{job.type.replace("-", " ")}</span>
              {job.is_remote && <span className="chip chip-success inline-flex items-center gap-1"><Wifi className="h-3 w-3" />Remote</span>}
              {job.salary && <span className="chip chip-warning">{job.salary}</span>}
              {category && <span className="chip chip-coding">{category}</span>}
            </div>
            <div className="grid sm:grid-cols-2 gap-2 text-sm text-soft-foreground">
              {job.location && <span className="flex items-center gap-2"><MapPin className="h-4 w-4" />{job.location}</span>}
              <span className="flex items-center gap-2"><Clock className="h-4 w-4" />Posted {ago(posted)} · via {job.source === "company" ? `${job.company} careers page` : job.source_label}</span>
              {daysLeft !== null && (
                <span className={cn("flex items-center gap-2", daysLeft <= 3 && "text-danger font-medium")}>
                  <Calendar className="h-4 w-4" />{daysLeft < 0 ? "Applications closed" : daysLeft === 0 ? "Closes today" : `Apply within ${daysLeft} days`}
                </span>
              )}
            </div>
            {job.experience_source && job.experience_source !== "posted" && job.experience && (
              <p className="text-xs text-muted-foreground">Experience is read from the job description — check the full posting.</p>
            )}
          </GlassCard>

          {job.eligibility?.status && (
            <GlassCard><EligibilityPanel eligibility={job.eligibility} /></GlassCard>
          )}

          {(job.skills?.length ?? 0) > 0 && (
            <GlassCard className="space-y-3">
              <h2 className="font-semibold text-foreground">Skills required</h2>
              <div className="flex flex-wrap gap-2">
                {job.skills!.map((s) => <span key={s} className="chip chip-neutral text-sm px-3 py-1">{s}</span>)}
              </div>
              {(job.nice_to_have?.length ?? 0) > 0 && (
                <>
                  <h3 className="text-sm font-medium text-soft-foreground pt-1">Nice to have</h3>
                  <div className="flex flex-wrap gap-2">
                    {job.nice_to_have!.map((s) => <span key={s} className="chip chip-neutral">{s}</span>)}
                  </div>
                </>
              )}
            </GlassCard>
          )}

          {job.description && (
            <GlassCard className="space-y-3">
              <h2 className="font-semibold text-foreground">About the job</h2>
              <p className="text-sm leading-relaxed text-soft-foreground whitespace-pre-line">{job.description}</p>
              <a href={job.apply_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                Full posting on the company&apos;s site <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </GlassCard>
          )}
        </div>

        {/* Side column */}
        <div className="space-y-5 lg:sticky lg:top-4">
          <ApplyCard job={job} onChange={load} />
          <MatchCard job={job} final={final} />
          {caps?.features?.mock_interview?.enabled && <InterviewCard job={job} />}
          {caps?.features?.job_assist?.enabled && final && (
            <ApplicationWriter jobId={ref} quota={caps.features.job_assist.quota} />
          )}
        </div>
      </div>
    </div>
  )
}

function ApplyCard({ job, onChange }: { job: JobView; onChange: () => void }) {
  const [busy, setBusy] = useState(false)
  const blocked = !!job.eligibility?.blocking
  const closed = !!job.deadline && new Date(job.deadline).getTime() < Date.now() - 86400000

  const jobEmail = useJobEmail()
  const unconfirmed = !!job.application && job.application.confirmed === false

  const apply = () => {
    if (blocked) return
    window.open(job.apply_link, "_blank", "noopener,noreferrer")
    notifyExtensionApply({ ref: String(job.id), url: job.apply_link, title: job.title, company: job.company })
    if (job.application) {
      if (unconfirmed) markApplyOpened({ id: job.application.id, title: job.title, company: job.company, confirmed: false })
      return
    }
    setBusy(true)
    recordApply(String(job.id))
      .then(({ created, application }) => {
        onChange()
        if (application) markApplyOpened(application)
        if (created && application) {
          toast.success(`Opened ${job.company}'s application`, {
            description: jobEmail?.enabled && jobEmail.gmail.status !== "connected"
              ? "We'll ask if you applied when you come back. Connect Gmail in My applications to track it automatically."
              : "We'll ask if you applied when you come back.",
            duration: 8000,
            action: { label: "Undo", onClick: () => deleteApplication(application.id).then(onChange).catch(() => toast.error("Couldn't undo")) },
          })
        }
      })
      .catch((e) => toast.error(e?.response?.data?.error || "Couldn't save your application"))
      .finally(() => setBusy(false))
  }

  return (
    <GlassCard className="space-y-3">
      <ApplyCheckDialog onAnswered={() => onChange()} />
      <Button className="w-full gap-2" size="lg" onClick={apply} disabled={blocked || closed || busy}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        {blocked ? "Not eligible" : closed ? "Applications closed" : job.application ? "Open job page" : "Apply now"}
        {!blocked && !closed && <ExternalLink className="h-4 w-4" />}
      </Button>
      {unconfirmed && (
        <p className="text-xs text-soft-foreground">You opened this application. We&apos;ll mark it applied once you confirm it, or when the employer&apos;s email reaches us through your Gmail filter.</p>
      )}
      {blocked && (
        <p className="text-xs text-danger">{job.eligibility?.reasons.find((r) => r.hard && r.kind !== "pass")?.message}</p>
      )}
      {job.application ? (
        <Button variant="outline" className="w-full" asChild><Link href="/jobs?tab=applications">Update application status</Link></Button>
      ) : (
        <p className="text-xs text-soft-foreground">Applying opens the company&apos;s page and adds the job to My applications, so you can track it.</p>
      )}
    </GlassCard>
  )
}

function MatchCard({ job, final }: { job: JobView; final: FinalResume | null | undefined }) {
  const [report, setReport] = useState<JobMatchReport | null>(null)
  const [busy, setBusy] = useState(false)
  const run = useCallback(() => {
    setBusy(true)
    jobMatch(String(job.id), true).then(setReport).catch(() => toast.error("Couldn't check the match")).finally(() => setBusy(false))
  }, [job.id])
  useEffect(() => { if (final && job.ai_read) run() }, [final, job.ai_read, run])   // free when the job is already read

  if (final === undefined) return null
  if (!final) {
    return (
      <GlassCard className="space-y-2">
        <p className="text-sm font-medium flex items-center gap-2"><Gauge className="h-4 w-4 text-warning" /> See how well you match</p>
        <p className="text-xs text-soft-foreground">Finalize your resume to see your match for every job — and what to fix.</p>
        <Button size="sm" variant="outline" asChild><Link href="/resume">Open Resume Builder</Link></Button>
      </GlassCard>
    )
  }
  const m = report?.match
  const missing = m?.must_have.filter((k) => !k.found) ?? []
  const found = m?.must_have.filter((k) => k.found) ?? []
  return (
    <GlassCard className="space-y-3">
      <p className="text-sm font-semibold flex items-center gap-2"><Gauge className="h-4 w-4 text-primary" /> Your resume match</p>
      {!report ? (
        <Button variant="outline" className="w-full" onClick={run} disabled={busy}>
          {busy ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Reading the job…</> : "Check my match"}
        </Button>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-border bg-secondary/40 p-3 text-center">
              <div className={cn("text-3xl font-bold tabular-nums", scoreTone(report.score))}>{report.score}</div>
              <div className="text-[11px] text-soft-foreground">{m ? "Score for this job" : "General score"}</div>
            </div>
            <div className="rounded-xl border border-border bg-secondary/40 p-3 text-center">
              <div className={cn("text-3xl font-bold tabular-nums", m ? scoreTone(m.percent) : "text-muted-foreground")}>{m ? `${m.percent}%` : "—"}</div>
              <div className="text-[11px] text-soft-foreground">Must-haves matched</div>
            </div>
          </div>
          {report.match_error && (
            <p className="text-xs text-warning flex gap-1.5"><AlertTriangle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />{report.match_error.message}</p>
          )}
          {missing.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {missing.map((k) => <span key={k.keyword} className="chip chip-danger inline-flex items-center gap-1"><XCircle className="h-3 w-3" />{k.keyword}</span>)}
            </div>
          )}
          {found.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {found.map((k) => <span key={k.keyword} className="chip chip-success inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3" />{k.keyword}</span>)}
            </div>
          )}
          {missing.length > 0 && <p className="text-[11px] text-muted-foreground">Only add skills you genuinely have — interviewers will ask.</p>}
        </>
      )}
    </GlassCard>
  )
}

function InterviewCard({ job }: { job: JobView }) {
  const [round, setRound] = useState<"technical" | "hr" | "mixed">("technical")
  const busy = false
  const [support] = useState(() => detectSpeechSupport())
  // Opens the room on its camera/mic check; the interview (and the day's
  // quota) is only created when the student presses Join there.
  const begin = () => openInterviewRoom({
    track: "job", track_ref: String(job.id), level: interviewLevelFor(job), round,
    input_mode: support.recognition ? "voice" : "text", total_turns: 8,
  }, { title: `${job.title} · ${job.company}`, minutes: 12 })
  return (
    <GlassCard className="space-y-3">
      <p className="text-sm font-semibold flex items-center gap-2"><MessageSquareText className="h-4 w-4 text-coding" /> Practise for this job</p>
      <p className="text-xs text-soft-foreground">
        A mock interview built on this job&apos;s skills{job.skills?.length ? ` (${job.skills.slice(0, 3).join(", ")}…)` : ""} — Saarthi asks, you answer, you get a scored report.
      </p>
      <div className="flex gap-1.5">
        {(["technical", "mixed", "hr"] as const).map((r) => (
          <button key={r} onClick={() => setRound(r)}
            className={cn("flex-1 px-2 py-1.5 rounded-lg text-xs font-medium border transition-all",
              round === r ? "bg-coding/15 border-coding/40 text-coding" : "border-border text-soft-foreground hover:text-foreground")}>
            {r === "hr" ? "HR" : r === "technical" ? "Technical" : "Mixed"}
          </button>
        ))}
      </div>
      <Button variant="outline" className="w-full" onClick={begin} disabled={busy}>
        {busy && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />} Start mock interview
      </Button>
      <p className="text-[11px] text-muted-foreground">
        Camera &amp; mic check first — nothing is used up until you join. Uses your finalized resume when you have one.{" "}
        <Link href={`/mock-interview?job=${encodeURIComponent(String(job.id))}`} className="text-primary hover:underline">
          More options
        </Link>{" "}— choose the resume, interviewer style, coding questions.
      </p>
    </GlassCard>
  )
}

