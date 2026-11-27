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

export const BRANCHES = ["CSE", "IT", "ECE", "EEE", "MECH", "CIVIL", "AIDS", "AIML", "CSD", "Other"]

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
  job_open?: boolean | null
  student?: {
    id: number; name: string; email: string; branch: string | null
    roll_number: string | null; passout_year: number | null
  }
}

export interface ApplicationBrief { id: number; status: ApplicationStatus; applied_at: string }

export interface MyApplications {
  applications: JobApplication[]
  counts: Record<ApplicationStatus, number>
  active: number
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

// ─── Admin views ─────────────────────────────────────────────────────────────
export interface JobApplicants {
  job: { id: number; title: string; company: string }
  applications: JobApplication[]
  counts: Record<ApplicationStatus, number>
}

export async function fetchJobApplicants(jobId: number): Promise<JobApplicants> {
  return (await api.get(`/jobs/${jobId}/applications`)).data
}

export interface CollegeApplications {
  applications: JobApplication[]
  total: number; page: number; per_page: number; pages: number
  counts: Record<ApplicationStatus, number>
  students: number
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
