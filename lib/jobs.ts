// Jobs: eligibility, the application tracker and AI Job Assist.
// Backend: app/routes/jobs.py, app/services/job_eligibility.py, app/services/job_ai.py.
import api from "@/lib/api"

// ─── Eligibility ─────────────────────────────────────────────────────────────
// Computed by backend RULES (never the model). HARD reasons come from the admin
// who posted a CareerEzi job and block Apply; soft ones come from what the AI
// read in the description and are hints only.
export type EligibilityStatus = "eligible" | "not_eligible" | "likely_not_eligible" | "check" | null

export interface EligibilityReason {
  kind: "pass" | "fail" | "unknown" | "info"
  hard: boolean
  message: string
}

export interface Eligibility {
  status: EligibilityStatus
  blocking: boolean
  source: "college" | "ai" | "mixed" | null
  reasons: EligibilityReason[]
}

/** Admin-set rules on a CareerEzi job (all optional). */
export interface JobCriteria {
  min_cgpa: number | null
  max_backlogs: number | null
  min_tenth_percent: number | null
  min_twelfth_percent: number | null
  eligible_branches: string[] | null
  passout_years: number[] | null
}


// ─── Application tracker ─────────────────────────────────────────────────────
export type ApplicationStatus = "applied" | "assessment" | "interview" | "offer" | "rejected" | "withdrawn"

export const APPLICATION_STATUSES: { value: ApplicationStatus; label: string; chip: string }[] = [
  { value: "applied",    label: "Applied",      chip: "chip chip-primary" },
  { value: "assessment", label: "Online test",  chip: "chip chip-coding" },
  { value: "interview",  label: "Interviewing", chip: "chip chip-warning" },
  { value: "offer",      label: "Offer",        chip: "chip chip-success" },
  { value: "rejected",   label: "Rejected",     chip: "chip chip-danger" },
  { value: "withdrawn",  label: "Withdrawn",    chip: "chip chip-neutral" },
]
export const statusMeta = (s: string) =>
  APPLICATION_STATUSES.find((x) => x.value === s) ?? APPLICATION_STATUSES[0]

export interface JobApplication {
  id: number
  job_id: string | null          // "12" | "ext-34" | null (added by hand)
  source: string                 // "admin" | provider | "manual"
  source_label: string | null
  title: string
  company: string
  location: string | null
  apply_url: string | null
  status: ApplicationStatus
  status_label: string
  notes: string | null
  next_step_at: string | null
  match_percent: number | null
  applied_at: string
  status_updated_at: string
  /** Every status it has been in, oldest first (append-only on the server). */
  history: { status: ApplicationStatus; label: string; from_status: ApplicationStatus | null; at: string }[]
  /** Tracked applications can only be removed right after applying (Undo); hand-added ones any time. */
  can_delete: boolean
  /** Apply only opens the employer page — this says whether they really applied. */
  confirmed: boolean
  confirmed_by: "student" | "email" | null
  confirmed_at: string | null
  /** Ask "Did you apply?" about it now (unconfirmed click from the last 14 days, not snoozed). */
  needs_confirmation: boolean
  last_email_at: string | null
  job_open?: boolean | null
  student?: {
    id: number; name: string; email: string; branch: string | null
    roll_number: string | null; passout_year: number | null
  }
}

export interface ApplicationBrief { id: number; status: ApplicationStatus; applied_at: string; confirmed?: boolean }

export interface MyApplications {
  applications: JobApplication[]
  counts: Record<ApplicationStatus, number>
  active: number
  unconfirmed?: number
  to_confirm?: number
}

export async function fetchMyApplications(): Promise<MyApplications> {
  return (await api.get("/jobs/applications")).data
}

/** Apply click → tracked application. `ref` is "12" or "ext-34". */
export async function recordApply(ref: string, matchPercent?: number | null):
  Promise<{ created: boolean; application: JobApplication | null }> {
  const url = ref.startsWith("ext-") ? `/jobs/external/${ref.slice(4)}/apply` : `/jobs/${ref}/apply`
  return (await api.post(url, matchPercent != null ? { match_percent: matchPercent } : {})).data
}

export async function addApplication(body: {
  title: string; company: string; location?: string; apply_url?: string
  status?: ApplicationStatus; notes?: string; next_step_at?: string | null; applied_at?: string | null
}): Promise<JobApplication> {
  return (await api.post("/jobs/applications", body)).data.application
}

export async function updateApplication(id: number, patch: Partial<Pick<JobApplication,
  "status" | "notes" | "next_step_at" | "title" | "company" | "location" | "apply_url">>): Promise<JobApplication> {
  return (await api.patch(`/jobs/applications/${id}`, patch)).data.application
}

export async function deleteApplication(id: number): Promise<void> {
  await api.delete(`/jobs/applications/${id}`)
}

// ─── "Did you apply?" ────────────────────────────────────────────────────────
export type ConfirmAnswer = "yes" | "not_yet" | "no"

export async function fetchToConfirm(): Promise<JobApplication[]> {
  return (await api.get("/jobs/applications/to-confirm")).data.applications
}

/** yes = applied · not_yet = ask again tomorrow · no = not interested (removed from the tracker). */
export async function confirmApplication(id: number, answer: ConfirmAnswer):
  Promise<{ removed: boolean; application: JobApplication | null }> {
  return (await api.post(`/jobs/applications/${id}/confirm`, { answer })).data
}

// ─── CareerEzi job email + inbox ─────────────────────────────────────────────
export interface JobEmail {
  address: string
  forwards_to: string
  /** false until the inbound webhook is configured on the server */
  enabled: boolean
  created_at: string
  received_count: number
  last_received_at: string | null
  unread: number
  /** what the student pastes into Gmail's filter "Has the words" field */
  filter_query: string
  gmail: GmailForwarding
}

/** none → code (Gmail sent a code we couldn't auto-confirm) → verified (Gmail may forward) → connected (emails arriving) */
export type GmailStatus = "none" | "code" | "verified" | "connected"
export interface GmailForwarding {
  status: GmailStatus
  /** the Gmail that set up forwarding */
  address: string | null
  /** shown only while status is "code" */
  code: string | null
  requested_at: string | null
  confirmed_at: string | null
  last_forward_at: string | null
}

export async function fetchJobEmail(): Promise<JobEmail> {
  return (await api.get("/jobs/email")).data
}

export async function regenerateJobEmail(): Promise<JobEmail> {
  return (await api.post("/jobs/email/regenerate")).data
}

export type InboxKind = "confirmation" | "assessment" | "interview" | "offer" | "rejection" | "other"

export const INBOX_KIND_CHIP: Record<InboxKind, string> = {
  confirmation: "chip chip-primary",
  assessment: "chip chip-coding",
  interview: "chip chip-warning",
  offer: "chip chip-success",
  rejection: "chip chip-danger",
  other: "chip chip-neutral",
}

export interface InboxMessage {
  id: number
  from_email: string
  from_name: string | null
  subject: string | null
  snippet: string | null
  kind: InboxKind
  kind_label: string
  company_guess: string | null
  application: { id: number; title: string; company: string; status: ApplicationStatus } | null
  /** status this email moved the application to, if any */
  status_applied: ApplicationStatus | null
  is_spam: boolean
  is_read: boolean
  /** came through the student's Gmail filter (already in their Gmail, so not forwarded back) */
  via_gmail: boolean
  received_at: string
  forwarded: boolean
  forward_error: string | null
  body_text?: string | null
  /** The employer's raw HTML — render ONLY in a sandboxed iframe. */
  body_html?: string | null
}

export interface InboxPage {
  messages: InboxMessage[]
  total: number
  page: number
  pages: number
  unread: number
}

export async function fetchInbox(params: { page?: number; application_id?: number; unlinked?: boolean; spam?: boolean } = {}):
  Promise<InboxPage> {
  const p: Record<string, string | number> = { page: params.page ?? 1, per_page: 20 }
  if (params.application_id) p.application_id = params.application_id
  if (params.unlinked) p.unlinked = 1
  if (params.spam) p.spam = 1
  return (await api.get("/jobs/inbox", { params: p })).data
}

export async function fetchInboxMessage(id: number): Promise<InboxMessage> {
  return (await api.get(`/jobs/inbox/${id}`)).data.message
}

export async function updateInboxMessage(id: number,
  patch: { application_id?: number | null; is_spam?: boolean; is_read?: boolean }): Promise<InboxMessage> {
  return (await api.patch(`/jobs/inbox/${id}`, patch)).data.message
}

// ─── Admin views ─────────────────────────────────────────────────────────────
export interface JobApplicants {
  job: { id: number; title: string; company: string }
  applications: JobApplication[]
  counts: Record<ApplicationStatus, number>
  confirmed?: number
}

export async function fetchJobApplicants(jobId: number): Promise<JobApplicants> {
  return (await api.get(`/jobs/${jobId}/applications`)).data
}

export interface CollegeApplications {
  applications: JobApplication[]
  total: number; page: number; per_page: number; pages: number
  counts: Record<ApplicationStatus, number>
  students: number
  /** applications the student confirmed or an employer email verified */
  confirmed?: number
}

export async function fetchCollegeApplications(params: {
  page?: number; per_page?: number; status?: string; source?: string; q?: string
  branch?: string; passout_year?: number
}): Promise<CollegeApplications> {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v != null))
  return (await api.get("/jobs/applications/college", { params: clean })).data
}

// ─── AI Job Assist ───────────────────────────────────────────────────────────
export type MessageKind = "cover_letter" | "referral" | "recruiter_email"

export const MESSAGE_KINDS: { value: MessageKind; label: string; hint: string }[] = [
  { value: "cover_letter",    label: "Cover letter",    hint: "Short letter for the application form" },
  { value: "referral",        label: "Referral ask",    hint: "LinkedIn message to an employee" },
  { value: "recruiter_email", label: "Recruiter email", hint: "Email with a subject line" },
]

export interface AssistQuota { used: number; limit: number; remaining: number | null; resets_at: string }

export async function writeMessage(jobId: string, kind: MessageKind):
  Promise<{ kind: MessageKind; text: string; note: string; quota: AssistQuota }> {
  return (await api.post("/jobs/assist/message", { job_id: jobId, kind })).data
}

// ─── Single job (job page, deep links) ───────────────────────────────────────
export interface JobView {
  id: number | string
  external_db_id?: number
  title: string
  company: string
  type: "internship" | "full-time" | "part-time" | "contract"
  experience: string | null
  experience_source?: "posted" | "ai" | "text" | "title" | null
  apply_link: string
  deadline: string | null
  description: string | null
  location?: string | null
  is_remote?: boolean
  salary?: string | null
  scope: "global" | "college"
  source?: string
  source_label?: string
  created_at: string
  posted_at?: string | null
  eligibility?: Eligibility
  ai_read?: boolean
  application?: ApplicationBrief | null
  category?: string | null
  exp_min?: number | null
  exp_max?: number | null
  cities?: string[]
  skills?: string[]
  nice_to_have?: string[]
  role?: string | null
  seniority?: string | null
}

export async function fetchJob(ref: string): Promise<JobView> {
  return (await api.get(`/jobs/view/${encodeURIComponent(ref)}`)).data
}

// ─── Job alerts (pushed to the student's phone) ──────────────────────────────
export interface AlertFilters {
  q: string; categories: string[]; exp: string; types: string[]; mode: string; cities: string[]
}
export interface JobAlert {
  id: number; name: string; filters: AlertFilters; is_active: boolean
  created_at: string; last_notified_at: string | null; last_match_count: number; total_matches: number
}

export async function fetchAlerts(): Promise<{ alerts: JobAlert[]; max: number }> {
  return (await api.get("/jobs/alerts")).data
}
export async function createAlert(filters: AlertFilters, name?: string): Promise<JobAlert> {
  return (await api.post("/jobs/alerts", { filters, name })).data.alert
}
export async function updateAlert(id: number, patch: { is_active?: boolean; name?: string }): Promise<JobAlert> {
  return (await api.patch(`/jobs/alerts/${id}`, patch)).data.alert
}
export async function deleteAlert(id: number): Promise<void> {
  await api.delete(`/jobs/alerts/${id}`)
}

// ─── Admin: who a job would reach ────────────────────────────────────────────
export async function fetchEligibleCount(criteria: Partial<JobCriteria>):
  Promise<{ total: number; eligible: number; missing_data: number; not_eligible: number }> {
  return (await api.post("/jobs/eligible-count", criteria)).data
}

/** Interview level that fits a job's experience range. */
export function interviewLevelFor(job: { type?: string | null; exp_min?: number | null }): "internship" | "fresher" | "1-2" {
  if (job.type === "internship") return "internship"
  return (job.exp_min ?? 0) >= 1 ? "1-2" : "fresher"
}

// ── Jobs page: one server-filtered page at a time ────────────────────────────
// GET /jobs/?page=… filters, counts and sorts on the server (backend
// app/services/job_listing.py) — the page no longer downloads the whole feed.

export type JobSort = "newest" | "deadline" | "match" | "eligible"

/** Same shape as JobFilterState in components/jobs/job-filters.tsx. */
export interface JobPageFilters {
  q: string; categories: string[]; exp: string; types: string[]; mode: string; posted: string
  cities: string[]; sources: string[]; eligibility: string[]; applied: string
}

/** Facet counts for the filter sidebar — each option counted with the OTHER filters applied. */
export interface JobFacets {
  categories: Record<string, number>
  eligibility: Record<string, number>
  exp: Record<string, number>
  types: Record<string, number>
  mode: Record<string, number>
  posted: Record<string, number>
  cities: { value: string; count: number }[]
  applied: Record<string, number>
  sources: { value: string; label: string; count: number }[]
}

export interface JobPage<J> {
  jobs: J[]
  total: number          // jobs matching the filters
  all_total: number      // jobs in the feed
  page: number           // may be lower than asked when the filters left fewer pages
  per_page: number
  pages: number
  facets: JobFacets
  has_eligibility: boolean
}

export async function fetchJobsPage<J>(f: JobPageFilters, sort: JobSort, page: number, perPage = 12,
                                       signal?: AbortSignal): Promise<JobPage<J>> {
  const params: Record<string, string | number> = { page, per_page: perPage, sort }
  if (f.q.trim()) params.q = f.q.trim()
  for (const k of ["categories", "types", "cities", "sources", "eligibility"] as const) {
    if (f[k].length) params[k] = f[k].join(",")
  }
  for (const k of ["exp", "mode", "posted", "applied"] as const) {
    if (f[k] !== "any") params[k] = f[k]
  }
  return (await api.get("/jobs/", { params, signal })).data
}
