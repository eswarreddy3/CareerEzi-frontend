// Rendered copies of the builder resumes, kept on the server for the CareerEzi
// Autofill extension (backend app/services/resume_copies.py): the builder renders
// resumes in the browser, so the server only knows a resume once a page sends it.
// `pushResumeCopies` sends the ones whose content changed (compared by contentKey);
// the builder calls it after edits (hooks/use-resume-copies.ts) and /extension calls
// `syncResumeCopies` on load, so the extension's picker is complete even when the
// student hasn't opened the builder since copying a resume.

import api from "@/lib/api"
import { refreshExtension } from "@/lib/autofill"
import { fetchCareerProfile, type CareerProfile } from "@/lib/career-profile"
import { contentKey } from "@/lib/final-resume"
import { buildResumeData, loadStore, type ResumeDoc } from "@/lib/resume"

export type ResumeAccount = Parameters<typeof buildResumeData>[1]

/** content_key the server holds per builder resume id */
export async function fetchCopyKeys(): Promise<Record<string, string>> {
  const r = await api.get("/student/resume/copies")
  return r.data.keys ?? {}
}

/** Send the changed / removed copies; resolves to the keys the server now holds. */
export async function pushResumeCopies(
  resumes: ResumeDoc[], profile: CareerProfile, account: ResumeAccount, known: Record<string, string>,
): Promise<Record<string, string>> {
  const rendered = resumes.map((doc) => {
    const data = buildResumeData(profile, account, doc)
    return { id: doc.id, name: doc.name, template: doc.template, data, content_key: contentKey(data, doc.template) }
  })
  const changed = rendered.filter((r) => known[r.id] !== r.content_key)
  const keep = resumes.map((d) => d.id)
  const removed = Object.keys(known).some((id) => !keep.includes(id))
  if (changed.length || removed) {
    await api.put("/student/resume/copies", { resumes: changed, keep })
    refreshExtension()                    // its resume picker shows the change at once
  }
  return Object.fromEntries(rendered.map((r) => [r.id, r.content_key]))
}

/** Load the builder resumes and the Career Profile and bring the server copies up to date. */
export async function syncResumeCopies(account: ResumeAccount): Promise<void> {
  const [profile, res, known] = await Promise.all([fetchCareerProfile(), api.get("/student/resume"), fetchCopyKeys()])
  const store = loadStore(res.data.resume_data)
  if (!store.resumes.length) return
  await pushResumeCopies(store.resumes, profile, account, known)
}
