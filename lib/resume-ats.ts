// ATS check + text PDF — client for CareerEzi-backend/app/routes/resume_tools.py.
// Scores are computed by backend rules (app/services/resume_ats.py); the AI only
// reads job descriptions and suggests rewrites (app/services/resume_ai.py).

import api from "@/lib/api"
import type { ResumeData, TemplateId } from "@/lib/resume"

export type CheckStatus = "pass" | "warn" | "fail"
export interface FixTarget { section?: string; id?: string; action?: "template"; value?: string }
export interface AtsCheck {
  id: string; category: "readability" | "content" | "match"; label: string; status: CheckStatus
  earned: number; max: number; message: string; fix?: string; target?: FixTarget
}
export interface JobAnalysis { role: string; seniority: string; must_have: string[]; nice_to_have: string[] }
/** A job from the jobs page: "12" / "ext-34". */
export interface JobMeta { id: string; title: string; company: string }
export interface KeywordHit { keyword: string; found: boolean }
export interface AtsMatch { role: string; seniority: string; must_have: KeywordHit[]; nice_to_have: KeywordHit[]; percent: number }
export interface AiQuota { used: number; limit: number; remaining: number; resets_at: string }
export interface AtsReport {
  /** general = resume quality only; job = 35% quality + 65% match against the job description */
  score: number
  score_kind?: "general" | "job"
  quality_score?: number
  categories: { id: string; label: string; earned: number; max: number }[]
  checks: AtsCheck[]
  match: AtsMatch | null
  job?: JobAnalysis
  /** set when the job came from the jobs page (job_id) */
  job_meta?: JobMeta
  match_error?: { code: string; message: string }
  stats: { words: number; bullets: number }
  ai: { available: boolean; reason?: string; quota: AiQuota }
}

export async function runAtsCheck(data: ResumeData, template: TemplateId,
  opts: { jobDescription?: string; jobAnalysis?: JobAnalysis | null; jobId?: string } = {}): Promise<AtsReport> {
  const body: Record<string, unknown> = { data, template }
  if (opts.jobAnalysis) body.job_analysis = opts.jobAnalysis
  else if (opts.jobId) body.job_id = opts.jobId               // the job's stored AI read — free
  else if (opts.jobDescription) body.job_description = opts.jobDescription
  return (await api.post("/student/resume/ats-check", body)).data
}

/** bullets: `suggestions` = concise version, `alternative` = detailed version (may be empty). */
export interface Suggestion { suggestions: string[]; alternative?: string[]; note: string; quota: AiQuota }

// ─── Tailor the whole resume (one AI request) ───────────────────────────────

export interface TailorEntry {
  section: "projects" | "experience"; id: string; title: string
  before: string; concise: string[]; detailed: string[]; keywords_used: string[]
}
export interface TailorPlan {
  summary: { before: string; after: string } | null
  entries: TailorEntry[]
  /** the student's own skills, most relevant first */
  skills_first: string[]
  order: { projects: string[]; experience: string[] }
  less_relevant: { section: "projects" | "experience"; id: string }[]
  /** job keywords not on the resume — only added if the student says they have them */
  missing_skills: { keyword: string; must: boolean }[]
  note: string
  quota: AiQuota
  job: JobAnalysis | null
  job_meta: JobMeta | null
  match_error?: { code: string; message: string }
}

export async function tailorResume(data: ResumeData,
  opts: { jobAnalysis?: JobAnalysis | null; jobMeta?: JobMeta | null; jobId?: string } = {}): Promise<TailorPlan> {
  const body: Record<string, unknown> = { data }
  if (opts.jobAnalysis) { body.job_analysis = opts.jobAnalysis; body.job_meta = opts.jobMeta ?? undefined }
  else if (opts.jobId) body.job_id = opts.jobId
  return (await api.post("/student/resume/ats-tailor", body)).data
}

export async function suggestRewrite(data: ResumeData, kind: "bullets" | "summary",
  opts: { section?: string; itemId?: string; jobAnalysis?: JobAnalysis | null } = {}): Promise<Suggestion> {
  return (await api.post("/student/resume/ats-suggest", {
    data, kind, section: opts.section, item_id: opts.itemId, job_analysis: opts.jobAnalysis ?? undefined,
  })).data
}

/** Download the real-text PDF (ATS template) rendered by the backend. */
export async function downloadTextPdf(data: ResumeData) {
  const res = await api.post("/student/resume/pdf", { data }, { responseType: "blob" })
  const url = URL.createObjectURL(res.data as Blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `${(data.personal.name || "Resume").replace(/[^A-Za-z0-9]+/g, "_")}_Resume.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
