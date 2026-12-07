// Finalized resume — client for the /student/resume/final* endpoints
// (backend app/services/final_resume.py). The builder is live; "Finalize"
// freezes one version for the public portfolio and for job applications.

import api from "@/lib/api"
import { refreshExtension } from "@/lib/autofill"
import type { ResumeData, TemplateId } from "@/lib/resume"
import type { AtsReport, JobAnalysis } from "@/lib/resume-ats"
import type { Eligibility } from "@/lib/jobs"

export interface FinalResume {
  template: TemplateId
  resume_id: string
  resume_name: string
  finalized_at: string
  /** score = with the chosen design; ats_template = the text PDF job applications send */
  ats: { score: number; ats_template: number }
  public: boolean
  show_contact: boolean
  photo: boolean
  /** contentKey() of what was finalized */
  content_key: string
}

export interface JobMatchReport extends Omit<AtsReport, "job"> {
  job: { id: string; title: string; company: string; has_description: boolean }
  analysis?: JobAnalysis
  /** Rules-based eligibility for this student (backend job_eligibility). */
  eligibility?: Eligibility
  /** `ai` here is AI Job Assist availability (pack `job_assist`). */
  finalized_at: string
}
export type MatchBrief = { score: number; percent: number | null } | null

export async function fetchFinal(): Promise<FinalResume | null> {
  return (await api.get("/student/resume/final")).data.final
}

export async function finalizeResume(body: {
  data: ResumeData; template: TemplateId; resume_id: string; resume_name: string
  public?: boolean; show_contact?: boolean
}): Promise<FinalResume> {
  const { data, ...rest } = body
  const final = (await api.put("/student/resume/final", {
    ...rest, data, photo: data.photo !== null, content_key: contentKey(data, rest.template),
  })).data.final
  refreshExtension()                       // the extension attaches the final resume
  return final
}

export async function setFinalVisibility(v: { public?: boolean; show_contact?: boolean }): Promise<FinalResume> {
  return (await api.patch("/student/resume/final", v)).data.final
}

export async function unfinalize(): Promise<void> {
  await api.delete("/student/resume/final")
  refreshExtension()
}

export async function jobMatch(jobId: string, analyze: boolean): Promise<JobMatchReport> {
  return (await api.post("/student/resume/final/job-match", { job_id: jobId, analyze })).data
}

/** Scores for many jobs — only jobs whose description was already read; never calls the AI. */
export async function jobMatches(ids: string[]): Promise<Record<string, MatchBrief>> {
  if (!ids.length) return {}
  return (await api.post("/student/resume/final/job-matches", { ids })).data.matches
}

export async function downloadFinalPdf(name: string) {
  const res = await api.get("/student/resume/final/pdf", { responseType: "blob" })
  const url = URL.createObjectURL(res.data as Blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `${(name || "Resume").replace(/[^A-Za-z0-9]+/g, "_")}_Resume.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** Fingerprint of a resume's content + design (FNV-1a), stored with the final
 *  resume so the builder can tell when the live resume has moved on. */
export function contentKey(data: ResumeData, template: string): string {
  const { photo, ...rest } = data
  const str = JSON.stringify([rest, template, photo !== null])
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return `${str.length.toString(36)}-${(h >>> 0).toString(36)}`
}

/** Job handed from the jobs page to the builder's ATS tab: JSON {job_id, text}. */
export const JOB_HANDOFF_KEY = "careerezi-ats-job"
