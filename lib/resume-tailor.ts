// Turn an AI tailor plan (lib/resume-ats.ts TailorPlan, backend resume_ai.tailor)
// plus the student's choices in the review into resume changes. Pure: the review
// uses it for the live "after" score, and the builder applies the same result as
// ONE undoable step. Everything is a resume-only change — the Career Profile is
// never touched.

import type { CareerProfile } from "@/lib/career-profile"
import type { TailorPlan } from "@/lib/resume-ats"
import { listRows, skillRows, withOverride, type ListSection, type ResumeDoc } from "@/lib/resume"

export interface EntryChoice { use: boolean; version: "concise" | "detailed"; text: string }
export interface TailorChoices {
  summary: { use: boolean; text: string }
  entries: Record<string, EntryChoice>        // `${section}:${id}`
  skillsFirst: boolean
  reorder: boolean
  hide: Record<string, boolean>               // `${section}:${id}` → leave off this resume
  addSkills: Record<string, boolean>          // keyword → "yes, I have this"
}

export const entryKey = (section: string, id: string) => `${section}:${id}`
export const toBullets = (lines: string[]) => lines.map((l) => `• ${l}`).join("\n")
/** "[number of users]"-style gaps the student still has to fill in. */
export const placeholders = (text: string) => text.match(/\[[^\]]{1,40}\]/g) ?? []

export function defaultChoices(plan: TailorPlan): TailorChoices {
  return {
    summary: { use: !!plan.summary, text: plan.summary?.after ?? "" },
    entries: Object.fromEntries(plan.entries.map((e) => [entryKey(e.section, e.id),
      { use: true, version: "concise" as const, text: e.concise.join("\n") }])),
    skillsFirst: plan.skills_first.length > 0,
    reorder: plan.order.projects.length + plan.order.experience.length > 1,
    hide: {},
    addSkills: {},
  }
}

/** How many separate changes the choices make (for the button and the toast). */
export function countChanges(plan: TailorPlan, c: TailorChoices): number {
  return (c.summary.use && plan.summary ? 1 : 0)
    + Object.values(c.entries).filter((e) => e.use && e.text.trim()).length
    + (c.skillsFirst && plan.skills_first.length ? 1 : 0)
    + (c.reorder ? 1 : 0)
    + Object.values(c.hide).filter(Boolean).length
    + Object.values(c.addSkills).filter(Boolean).length
}

const lines = (text: string) => text.split("\n").map((l) => l.replace(/^[•\-*·]\s*/, "").trim()).filter(Boolean)

export function applyTailor(doc: ResumeDoc, profile: CareerProfile, plan: TailorPlan, c: TailorChoices): ResumeDoc {
  let d: ResumeDoc = { ...doc, excluded: { ...doc.excluded }, order: { ...doc.order } }

  if (c.summary.use && c.summary.text.trim()) d = { ...d, text: { ...d.text, summary: c.summary.text.trim() } }

  for (const e of plan.entries) {
    const ch = c.entries[entryKey(e.section, e.id)]
    if (!ch?.use || !lines(ch.text).length) continue
    const description = toBullets(lines(ch.text))
    const row = listRows(e.section as ListSection, profile, d).find((r) => r.key === e.id)
    if (!row) continue
    if (row.source === "extra") {
      d = { ...d, extras: { ...d.extras, [e.section]: (d.extras[e.section] ?? []).map((x) => (x.id === e.id ? { ...x, description } : x)) } }
    } else if (row.profileItem) {
      d = withOverride(d, e.section as ListSection, row.profileItem as object, { description })
    }
  }

  if (c.reorder) {
    for (const section of ["projects", "experience"] as const) {
      const wanted = plan.order[section]
      if (!wanted.length) continue
      const rest = listRows(section, profile, d).map((r) => r.key).filter((k) => !wanted.includes(k))
      d.order[section] = [...wanted, ...rest]
    }
  }

  if (c.skillsFirst && plan.skills_first.length) {
    const rows = skillRows(profile, d)
    const pos = (name: string) => plan.skills_first.findIndex((s) => s.toLowerCase() === name.toLowerCase())
    const first = plan.skills_first.map((s) => rows.find((r) => r.item.name.toLowerCase() === s.toLowerCase())).filter(Boolean)
    d.order.skills = [...first.map((r) => r!.key), ...rows.filter((r) => pos(r.item.name) < 0).map((r) => r.key)]
  }

  for (const h of plan.less_relevant) {
    if (!c.hide[entryKey(h.section, h.id)]) continue
    d.excluded[h.section] = Array.from(new Set([...(d.excluded[h.section] ?? []), h.id]))
  }

  const add = Object.entries(c.addSkills).filter(([, yes]) => yes).map(([k]) => k)
  if (add.length) {
    const have = new Set([...(d.extra_skills ?? []), ...profile.skills.map((s) => s.name)].map((x) => x.toLowerCase()))
    d = { ...d, extra_skills: [...(d.extra_skills ?? []), ...add.filter((k) => !have.has(k.toLowerCase()))].slice(0, 30) }
  }
  return d
}
