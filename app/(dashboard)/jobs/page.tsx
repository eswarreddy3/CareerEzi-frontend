"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FeedbackModal } from "@/components/feedback-modal"
import { Skeleton } from "@/components/ui/skeleton"
import { motion } from "framer-motion"
import {
  Briefcase, Building2, Clock, ExternalLink, Calendar,
  Search, Filter, Flame, MapPin, Wifi, ChevronLeft, ChevronRight, ArrowDownUp,
  FileCheck2, Gauge, Download, Stamp, CheckCircle2, ListChecks, SlidersHorizontal, Inbox,
  MessageSquareText,
} from "lucide-react"
import { fetchCapabilities } from "@/lib/ai"
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet"
import {
  CATEGORIES, EMPTY_FILTERS, JobFilterPanel, activeFilterCount, passes, eligibilityRank, type JobFilterState,
} from "@/components/jobs/job-filters"
import { Input } from "@/components/ui/input"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import api from "@/lib/api"
import { notifyExtensionApply } from "@/lib/autofill"
import { AdminHero } from "@/components/admin-stat-card"
import { useAuthStore } from "@/store/authStore"
import { fetchFinal, jobMatches, downloadFinalPdf, type FinalResume, type MatchBrief } from "@/lib/final-resume"
import { ResumeMatchDialog, scoreTone, type MatchJob } from "@/components/resume-match-dialog"
import { EligibilityBadge } from "@/components/jobs/eligibility"
import { ApplicationTracker } from "@/components/jobs/application-tracker"
import { ApplyCheckDialog, markApplyOpened } from "@/components/jobs/apply-check"
import { useJobEmail } from "@/components/jobs/job-email"
import { JobInbox } from "@/components/jobs/job-inbox"
import { JobAlertsPanel } from "@/components/jobs/job-alerts"
import {
  deleteApplication, fetchMyApplications, recordApply, statusMeta,
  type ApplicationBrief, type Eligibility, type MyApplications,
} from "@/lib/jobs"

interface Job {
  id: number | string
  external_db_id?: number
  title: string
  company: string
  type: "internship" | "full-time" | "part-time" | "contract"
  experience: string | null
  /** posted = the job's own field; ai / text / title = read from the description or title */
  experience_source?: "posted" | "ai" | "text" | "title" | null
  apply_link: string
  deadline: string | null
  description: string | null
  scope: "global" | "college"
  location?: string | null
  is_remote?: boolean
  source?: string          // "admin" | "adzuna" | "jsearch" | ...
  source_label?: string    // "CareerEzi" | "LinkedIn" | "Adzuna" | ...
  created_at: string
  eligibility?: Eligibility            // students only — backend rules
  ai_read?: boolean                    // AI Job Assist has read this job (match % is free)
  application?: ApplicationBrief | null
  // Facets for the filters (students; backend job_fit)
  category?: string | null
  exp_min?: number | null
  exp_max?: number | null
  cities?: string[]
  skills?: string[]
}

const typeConfig: Record<string, { label: string; color: string }> = {
  "internship":  { label: "Internship",  color: "chip chip-primary" },
  "full-time":   { label: "Full-Time",   color: "chip chip-success" },
  "part-time":   { label: "Part-Time",   color: "chip chip-warning" },
  "contract":    { label: "Contract",    color: "chip chip-coding" },
}

function daysUntil(isoDate: string): number {
  return Math.ceil((new Date(isoDate).getTime() - Date.now()) / 86400000)
}

function DeadlineBadge({ deadline }: { deadline: string | null }) {
  if (!deadline) return null
  const days = daysUntil(deadline)
  if (days < 0) return <span className="text-xs text-danger">Expired</span>
  if (days === 0) return <span className="text-xs font-semibold text-danger animate-pulse">Closes today!</span>
  if (days <= 3) return <span className="text-xs font-medium text-warning flex items-center gap-1"><Flame className="h-3 w-3" />{days}d left</span>
  return (
    <span className="text-xs text-soft-foreground flex items-center gap-1">
      <Calendar className="h-3 w-3" />
      {new Date(deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
    </span>
  )
}

const ALL_TYPES = ["all", "internship", "full-time", "part-time", "contract"] as const
type Filter = typeof ALL_TYPES[number]

const PAGE_SIZE = 12

function postedAgo(iso: string | null | undefined): string {
  if (!iso) return ""
  const diff = Date.now() - new Date(iso).getTime()
  const days = Math.floor(diff / 86400000)
  if (days <= 0) {
    const hrs = Math.floor(diff / 3600000)
    return hrs <= 1 ? "just now" : `${hrs}h ago`
  }
  if (days === 1) return "1 day ago"
  if (days < 30) return `${days} days ago`
  const months = Math.floor(days / 30)
  return months === 1 ? "1 month ago" : `${months} months ago`
}

// Windowed pager: 1 … (cur-1) cur (cur+1) … last
function getPageWindow(current: number, total: number): (number | "…")[] {
  const out: (number | "…")[] = []
  const range: number[] = []
  for (let i = Math.max(1, current - 1); i <= Math.min(total, current + 1); i++) range.push(i)
  if (range[0] > 1) { out.push(1); if (range[0] > 2) out.push("…") }
  out.push(...range)
  const last = range[range.length - 1]
  if (last < total) { if (last < total - 1) out.push("…"); out.push(total) }
  return out
}

/** The id the resume-match API uses: "12" for CareerEzi jobs, "ext-34" for aggregated ones. */
const matchId = (j: Job) => String(j.id)

export default function JobsPage() {
  const { user } = useAuthStore()
  const [final, setFinal] = useState<FinalResume | null | undefined>(undefined)
  const [matches, setMatches] = useState<Record<string, MatchBrief>>({})
  const [matchJob, setMatchJob] = useState<MatchJob | null>(null)
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [f, setF] = useState<JobFilterState>(EMPTY_FILTERS)
  const [sort, setSort] = useState<"newest" | "deadline" | "match" | "eligible">("newest")
  const [page, setPage] = useState(1)
  const [tab, setTab] = useState<"browse" | "applications" | "inbox">("browse")
  // /jobs?tab=applications (from the job page's "Update application status") · ?tab=inbox
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab")
    if (t === "applications" || t === "inbox") setTab(t)
  }, [])
  const jobEmail = useJobEmail()
  const [myApps, setMyApps] = useState<MyApplications | null>(null)

  useEffect(() => {
    api.get("/jobs/")
      .then((res) => setJobs(res.data))
      .catch(() => toast.error("Failed to load jobs"))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchFinal().then(setFinal).catch(() => setFinal(null)) }, [])

  // "Mock interview" on each card, only when the college has the pack.
  const [canInterview, setCanInterview] = useState(false)
  useEffect(() => {
    if (user?.role !== "student") return
    fetchCapabilities()
      .then((c) => setCanInterview(!!c?.features?.mock_interview?.enabled))
      .catch(() => setCanInterview(false))
  }, [user?.role])

  const loadApps = useCallback(() => {
    fetchMyApplications().then(setMyApps).catch(() => setMyApps({ applications: [], counts: {} as MyApplications["counts"], active: 0 }))
  }, [])
  useEffect(() => { loadApps() }, [loadApps])
  // Employer emails confirm applications in the background, so refetch when the
  // student opens the tracker / inbox or comes back to the tab.
  const appsLoadedAt = useRef(0)
  const refreshApps = useCallback(() => {
    if (Date.now() - appsLoadedAt.current < 5_000) return
    appsLoadedAt.current = Date.now()
    loadApps()
  }, [loadApps])
  useEffect(() => { if (tab !== "browse") refreshApps() }, [tab, refreshApps])
  useEffect(() => {
    const on = () => { if (document.visibilityState === "visible") refreshApps() }
    window.addEventListener("focus", on)
    document.addEventListener("visibilitychange", on)
    return () => { window.removeEventListener("focus", on); document.removeEventListener("visibilitychange", on) }
  }, [refreshApps])

  const setJobApplication = useCallback((ref: string, a: ApplicationBrief | null) => {
    setJobs((prev) => prev.map((j) => (matchId(j) === ref ? { ...j, application: a } : j)))
  }, [])

  // Apply = open the employer's page (synchronously, so popup blockers allow it)
  // + record it in the tracker. Undo removes the tracker row for an accidental click.
  const apply = useCallback((job: Job) => {
    if (job.eligibility?.blocking) {
      toast.error("You don't meet this job's eligibility rules")
      return
    }
    window.open(job.apply_link, "_blank", "noopener,noreferrer")
    const ref = matchId(job)
    notifyExtensionApply({ ref, url: job.apply_link, title: job.title, company: job.company })
    if (job.application) {
      if (!job.application.confirmed) markApplyOpened({ id: job.application.id, title: job.title, company: job.company, confirmed: false })
      return
    }
    recordApply(ref, matches[ref]?.percent ?? null)
      .then(({ created, application }) => {
        if (!application) return
        setJobApplication(ref, { id: application.id, status: application.status, applied_at: application.applied_at,
                                 confirmed: application.confirmed })
        markApplyOpened(application)
        loadApps()
        if (created) {
          toast.success(`Opened ${job.company}'s application`, {
            description: jobEmail?.enabled && jobEmail.gmail.status !== "connected"
              ? "We'll ask if you applied when you come back. Connect Gmail in My applications to track it automatically."
              : "We'll ask if you applied when you come back.",
            duration: 8000,
            action: {
              label: "Undo",
              onClick: () => deleteApplication(application.id)
                .then(() => { setJobApplication(ref, null); loadApps() })
                .catch(() => toast.error("Couldn't undo")),
            },
          })
        }
      })
      .catch((err) => {
        const msg = err?.response?.data?.error
        if (msg) toast.error(msg)
      })
  }, [matches, loadApps, setJobApplication, jobEmail])

  // Reset to first page whenever any filter/sort changes.
  useEffect(() => { setPage(1) }, [f, sort])

  const sourceLabelOf = (s: string) =>
    s === "admin" ? "CareerEzi / College" : s === "company" ? "Company careers"
      : (jobs.find((j) => (j.source || "admin") === s)?.source_label || s)

  const filtered = jobs
    .filter((j) => passes(j, f))
    .sort((a, b) => {
      if (sort === "match") {
        // known matches first (highest), unknown ones after, by recency
        const am = matches[matchId(a)]?.percent ?? -1
        const bm = matches[matchId(b)]?.percent ?? -1
        if (am !== bm) return bm - am
      }
      if (sort === "eligible") {
        // eligible → check → not checked → likely ineligible → not eligible, then by recency
        const d = eligibilityRank(a) - eligibilityRank(b)
        if (d) return d
      }
      if (sort === "deadline") {
        // jobs with a real deadline first (soonest), then the rest by recency
        const ad = a.deadline ? new Date(a.deadline).getTime() : Infinity
        const bd = b.deadline ? new Date(b.deadline).getTime() : Infinity
        if (ad !== bd) return ad - bd
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  // Match badges for the jobs on screen — free: only jobs whose description has
  // already been read are scored; the rest show a "Resume match" button.
  const visibleKey = visible.map(matchId).join(",")
  useEffect(() => {
    if (!final || !visibleKey) return
    const ids = visibleKey.split(",").filter((id) => !(id in matches))
    if (!ids.length) return
    jobMatches(ids).then((m) => setMatches((prev) => ({ ...prev, ...Object.fromEntries(ids.map((id) => [id, m[id] ?? null])) })))
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [final?.finalized_at, visibleKey])

  // "Best match" needs a score for every job the AI has read, not just this page.
  // Still free: job-matches only uses stored reads. Batches of 60 (backend cap).
  useEffect(() => {
    if (sort !== "match" || !final) return
    const ids = jobs.filter((j) => j.ai_read).map(matchId).filter((id) => !(id in matches))
    if (!ids.length) return
    let live = true
    ;(async () => {
      for (let i = 0; i < ids.length && live; i += 60) {
        const chunk = ids.slice(i, i + 60)
        try {
          const m = await jobMatches(chunk)
          if (live) setMatches((prev) => ({ ...prev, ...Object.fromEntries(chunk.map((id) => [id, m[id] ?? null])) }))
        } catch { break }
      }
    })()
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort, final?.finalized_at, jobs.length])

  const nActive = activeFilterCount(f)
  const hasActiveFilters = nActive > 0
  const hasEligibility = jobs.some((j) => j.eligibility?.status)

  return (
    <div className="space-y-8">
      {/* Header */}
      <AdminHero icon={Briefcase} title="Job Postings" subtitle="Opportunities shared by your college — apply before the deadline"
        right={<FeedbackModal compact triggerClassName="text-white/80 hover:text-white flex-shrink-0" />} />

      {/* Tabs */}
      <div className="flex gap-2">
        {([
          ["browse", "Browse jobs", Briefcase, null],
          ["applications", "My applications", ListChecks, myApps ? myApps.applications.length : null],
          ...(jobEmail?.enabled ? [["inbox", "Job inbox", Inbox, jobEmail.unread || null] as const] : []),
        ] as const).map(([key, label, Icon, n]) => (
          <button key={key} onClick={() => setTab(key)}
            className={cn(
              "px-4 py-2 rounded-xl text-sm font-medium border transition-all flex items-center gap-2",
              tab === key ? "bg-primary/15 border-primary/40 text-primary"
                          : "bg-secondary/40 border-border text-soft-foreground hover:text-foreground",
            )}>
            <Icon className="h-4 w-4" /> {label}
            {n !== null && n > 0 && <span className="text-xs tabular-nums opacity-80">{n}</span>}
          </button>
        ))}
      </div>

      <ApplyCheckDialog onAnswered={(id, removed, application) => {
        const card = jobs.find((j) => j.application?.id === id)
        const ref = card ? matchId(card) : myApps?.applications.find((a) => a.id === id)?.job_id
        if (ref) setJobApplication(ref, removed || !application ? null
          : { id: application.id, status: application.status, applied_at: application.applied_at, confirmed: application.confirmed })
        loadApps()
      }} />

      {tab === "inbox" ? (
        <JobInbox apps={myApps?.applications ?? []} onChanged={loadApps} />
      ) : tab === "applications" ? (
        <ApplicationTracker data={myApps} setData={(d) => {
          setMyApps(d)
          // keep the job cards' "Applied" chips in sync with tracker edits/removals
          const byRef = new Map(d.applications.filter((a) => a.job_id).map((a) => [a.job_id!, a]))
          setJobs((prev) => prev.map((j) => {
            const a = byRef.get(matchId(j))
            return { ...j, application: a ? { id: a.id, status: a.status, applied_at: a.applied_at } : null }
          }))
        }} />
      ) : (<>

      {/* Final resume — what gets sent and scored */}
      {final !== undefined && (
        <GlassCard className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className={cn("p-2.5 rounded-xl flex-shrink-0 self-start sm:self-center", final ? "bg-success/10" : "bg-warning/10")}>
            {final ? <FileCheck2 className="h-5 w-5 text-success" /> : <Stamp className="h-5 w-5 text-warning" />}
          </div>
          <div className="flex-1 min-w-0">
            {final ? (
              <>
                <p className="text-sm font-medium text-foreground">
                  Your final resume · ATS <span className={scoreTone(final.ats.ats_template)}>{final.ats.ats_template}</span>/100
                </p>
                <p className="text-xs text-soft-foreground">
                  Finalized {new Date(final.finalized_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.
                  Use <span className="text-foreground">Resume match</span> on any job to see how well it fits.
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-foreground">Finalize your resume to apply with confidence</p>
                <p className="text-xs text-soft-foreground">Once finalized, every job here shows how well your resume matches it, and what to fix.</p>
              </>
            )}
          </div>
          <div className="flex gap-2 flex-shrink-0">
            {final && (
              <Button variant="outline" size="sm" onClick={() => downloadFinalPdf(user?.name ?? "").catch(() => toast.error("Couldn't download your resume"))}>
                <Download className="h-4 w-4 mr-1.5" /> PDF
              </Button>
            )}
            <Button size="sm" variant={final ? "ghost" : "default"} asChild>
              <Link href="/resume">{final ? "Edit" : "Open Resume Builder"}</Link>
            </Button>
          </div>
        </GlassCard>
      )}

      {/* Search + sort (filters live in the sidebar / mobile sheet) */}
      <GlassCard className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search role, company, skill or location…"
            className="pl-9 bg-secondary/50"
            value={f.q}
            onChange={(e) => setF((p) => ({ ...p, q: e.target.value }))}
          />
        </div>
        <div className="flex gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="lg:hidden gap-1.5">
                <SlidersHorizontal className="h-4 w-4" /> Filters{nActive > 0 && ` (${nActive})`}
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[300px] overflow-y-auto">
              <SheetHeader><SheetTitle>Filter jobs</SheetTitle></SheetHeader>
              <div className="px-4 pb-6">
                <JobFilterPanel jobs={jobs} value={f} onChange={setF} sourceLabel={sourceLabelOf} showEligibility={hasEligibility} />
                <JobAlertsPanel filters={f} onApply={(af) => setF({ ...EMPTY_FILTERS, ...af } as JobFilterState)} />
              </div>
            </SheetContent>
          </Sheet>
          <Select value={sort} onValueChange={(v) => setSort(v as "newest" | "deadline" | "match" | "eligible")}>
            <SelectTrigger className="w-[180px] bg-secondary/50">
              <ArrowDownUp className="h-3.5 w-3.5 mr-1 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="deadline">Deadline soon</SelectItem>
              {hasEligibility && <SelectItem value="eligible">Eligible first</SelectItem>}
              {final && <SelectItem value="match">Best resume match</SelectItem>}
            </SelectContent>
          </Select>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)] gap-6 lg:items-start">
      <aside className="hidden lg:block lg:sticky lg:top-4">
        <GlassCard className="max-h-[calc(100vh-2rem)] overflow-y-auto">
          <JobFilterPanel jobs={jobs} value={f} onChange={setF} sourceLabel={sourceLabelOf} showEligibility={hasEligibility} />
          <JobAlertsPanel filters={f} onApply={(af) => setF({ ...EMPTY_FILTERS, ...af } as JobFilterState)} />
        </GlassCard>
      </aside>
      <div className="space-y-5 min-w-0">
      {/* Results summary */}
      {!loading && (
        <div className="flex items-center justify-between gap-2 text-sm text-soft-foreground">
          <span className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            {filtered.length} {filtered.length === 1 ? "job" : "jobs"} found
            {hasActiveFilters && (
              <button
                onClick={() => setF(EMPTY_FILTERS)}
                className="text-primary hover:underline text-xs"
              >
                Clear filters
              </button>
            )}
          </span>
          {totalPages > 1 && <span className="text-xs">Page {currentPage} of {totalPages}</span>}
        </div>
      )}

      {/* Job cards */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-5"
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
      >
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <GlassCard key={i} className="space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-8 w-full rounded-lg mt-2" />
              </GlassCard>
            ))
          : visible.map((job) => {
              const tc = typeConfig[job.type] ?? typeConfig["full-time"]
              const brief = matches[matchId(job)]
              return (
                <motion.div
                  key={job.id}
                  variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
                >
                  <GlassCard hover className="flex flex-col gap-4 h-full">
                    {/* Top row */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="p-2.5 rounded-xl bg-primary/10 flex-shrink-0">
                        <Building2 className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex items-center gap-2 ml-auto flex-wrap justify-end">
                        {job.scope === "college" && (
                          <Badge variant="outline" className="text-xs border border-primary/40 text-primary bg-primary/10">
                            Your College
                          </Badge>
                        )}
                        {job.source && job.source !== "admin" && (
                          <Badge variant="outline" className="text-xs border border-coding/30 text-coding bg-coding/10">
                            via {job.source_label}
                          </Badge>
                        )}
                        <Badge variant="outline" className={cn("text-xs border", tc.color)}>
                          {tc.label}
                        </Badge>
                        <EligibilityBadge eligibility={job.eligibility} className="text-xs" />
                        {job.application && (
                          <span className={cn(statusMeta(job.application.status).chip, "inline-flex items-center gap-1 text-xs")}
                            title={`In My applications since ${new Date(job.application.applied_at).toLocaleDateString("en-IN")}`}>
                            <CheckCircle2 className="h-3 w-3" />
                            {job.application.status === "applied" ? "Applied" : statusMeta(job.application.status).label}
                          </span>
                        )}
                        {brief && brief.percent !== null && (
                          <Badge variant="outline" className={cn("text-xs border border-border bg-secondary/50", scoreTone(brief.percent))}
                            title={`Your final resume matches ${brief.percent}% of this job's requirements (ATS score ${brief.score})`}>
                            {brief.percent}% match
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Title & company */}
                    <div>
                      <Link href={`/jobs/${encodeURIComponent(String(job.id))}`} className="hover:text-primary hover:underline">
                        <h3 className="font-semibold text-foreground text-base leading-snug">{job.title}</h3>
                      </Link>
                      <p className="text-sm text-soft-foreground mt-0.5 flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 flex-shrink-0" />
                        {job.company}
                      </p>
                    </div>

                    {/* Meta row */}
                    <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
                      {job.location && (
                        <span className="flex items-center gap-1 text-soft-foreground">
                          <MapPin className="h-3.5 w-3.5" />
                          {job.location}
                        </span>
                      )}
                      {job.is_remote && (
                        <span className="flex items-center gap-1 text-success font-medium">
                          <Wifi className="h-3.5 w-3.5" /> Remote
                        </span>
                      )}
                      {job.experience && (
                        <span className="flex items-center gap-1 text-soft-foreground"
                          title={job.experience_source && job.experience_source !== "posted"
                            ? "Experience read from the job description — check the full posting" : "Experience required"}>
                          <Briefcase className="h-3.5 w-3.5" />
                          {job.experience}
                        </span>
                      )}
                    </div>

                    {/* Apply-by / posted line */}
                    <div className="flex items-center gap-1 text-xs">
                      {job.deadline ? (
                        <>
                          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-soft-foreground">Apply by:</span>
                          <DeadlineBadge deadline={job.deadline} />
                        </>
                      ) : (
                        <span className="text-soft-foreground flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          Posted {postedAgo(job.created_at)}
                        </span>
                      )}
                    </div>

                    {/* Domain + key skills (from the AI read) */}
                    {(job.category || (job.skills?.length ?? 0) > 0) && (
                      <div className="flex flex-wrap gap-1.5">
                        {job.category && (
                          <span className="chip chip-coding text-[11px]">
                            {CATEGORIES.find((c) => c.value === job.category)?.label ?? job.category}
                          </span>
                        )}
                        {(job.skills?.length ?? 0) > 0 && (
                          <span className="text-[11px] text-soft-foreground self-center">Skills:</span>
                        )}
                        {(job.skills ?? []).slice(0, 5).map((sk) => (
                          <span key={sk} className="chip chip-neutral text-[11px]">{sk}</span>
                        ))}
                        {(job.skills?.length ?? 0) > 5 && (
                          <span className="text-[11px] text-soft-foreground self-center">+{job.skills!.length - 5} more</span>
                        )}
                      </div>
                    )}

                    {/* Description */}
                    {job.description && (
                      <p className="text-xs text-soft-foreground leading-relaxed line-clamp-3">
                        {job.description}
                      </p>
                    )}

                    {canInterview && (
                      <Link href={`/mock-interview?job=${encodeURIComponent(matchId(job))}`}
                        className="mt-auto inline-flex items-center gap-1.5 self-start text-xs font-medium text-coding hover:underline">
                        <MessageSquareText className="h-3.5 w-3.5" /> Mock interview for this job
                      </Link>
                    )}

                    {/* Apply button */}
                    <div className={cn("pt-2 flex gap-2", !canInterview && "mt-auto")}>
                      {final && (
                        <Button variant="outline" className="flex-1 gap-1.5"
                          onClick={() => setMatchJob({ id: matchId(job), title: job.title, company: job.company, description: job.description })}>
                          <Gauge className="h-4 w-4" /> Resume match
                        </Button>
                      )}
                      {job.eligibility?.blocking ? (
                        <Button className="flex-1 gap-2" variant="outline" disabled
                          title={job.eligibility.reasons.find((r) => r.hard && r.kind !== "pass")?.message}>
                          Not eligible
                        </Button>
                      ) : job.application ? (
                        <Button variant="outline" className="flex-1 gap-2" onClick={() => apply(job)}
                          title={job.application.confirmed === false
                            ? "You opened this application — open it again to finish applying"
                            : "Already in My applications — open the job page again"}>
                          {job.application.confirmed === false
                            ? <><ExternalLink className="h-4 w-4" /> Opened</>
                            : <><CheckCircle2 className="h-4 w-4 text-success" /> Applied</>}
                        </Button>
                      ) : (
                        <Button
                          className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
                          onClick={() => apply(job)}
                        >
                          Apply Now
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </GlassCard>
                </motion.div>
              )
            })}
      </motion.div>

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 pt-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="h-9 w-9 flex items-center justify-center rounded-lg border border-border bg-secondary/40 text-soft-foreground hover:text-foreground hover:border-primary/40 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          {getPageWindow(currentPage, totalPages).map((p, i) =>
            p === "…" ? (
              <span key={`e${i}`} className="px-2 text-muted-foreground">…</span>
            ) : (
              <button
                key={p}
                onClick={() => setPage(p as number)}
                className={cn(
                  "h-9 min-w-9 px-3 flex items-center justify-center rounded-lg border text-sm font-medium transition-all",
                  currentPage === p
                    ? "bg-primary/20 border-primary/40 text-primary"
                    : "bg-secondary/40 border-border text-soft-foreground hover:text-foreground hover:border-primary/40"
                )}
              >
                {p}
              </button>
            )
          )}
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="h-9 w-9 flex items-center justify-center rounded-lg border border-border bg-secondary/40 text-soft-foreground hover:text-foreground hover:border-primary/40 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      <ResumeMatchDialog
        job={matchJob}
        studentName={user?.name ?? ""}
        onClose={() => setMatchJob(null)}
        onApply={() => {
          const j = jobs.find((x) => matchId(x) === matchJob?.id)
          if (j) apply(j)
        }}
        onScored={(id, b) => setMatches((prev) => ({ ...prev, [id]: b }))}
        applied={!!jobs.find((x) => matchId(x) === matchJob?.id)?.application}
      />

      {!loading && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Briefcase className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="text-lg font-medium text-foreground">No jobs found</p>
          <p className="text-sm text-muted-foreground mt-1">
            {hasActiveFilters ? "Try adjusting your filters" : "No jobs available right now — check back soon"}
          </p>
        </div>
      )}
      </div>
      </div>
      </>)}
    </div>
  )
}
