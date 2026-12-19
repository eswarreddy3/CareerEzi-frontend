// What a college's students can open: shared by the colleges list, the create
// form, the Plans pages and the Manage Access page.
//
// For everything except AI packs the API uses `null` = everything
// unlocked (including items added later) and `[]` = everything locked. AI packs
// are the opposite: nothing unless listed.

/** The part of the access that can also differ per branch. */
export interface LearningColumns {
  allowed_domain_ids: string[] | null
  allowed_course_ids: string[] | null
}

/** Branches with their own domains and courses; the others use the college's. */
export type BranchAccess = Record<string, LearningColumns>

/** The access columns, the same on a college and on a plan. */
export interface AccessColumns extends LearningColumns {
  allowed_coding_module_ids: number[] | null
  allowed_company_ids: number[] | null
  allowed_aptitude_topics: string[] | null
  allowed_ai_feature_keys: string[] | null
}

export interface Plan extends AccessColumns {
  id: number
  name: string
  price: number // per student per year; 0 = free or agreed separately
  features: string[]
  is_active: boolean
  college_count: number
  /** Colleges (and their students) whose access changes when the plan does. */
  following_count: number
  following_students: number
}

export const planPrice = (price: number) => (price > 0 ? `₹${price.toLocaleString()}` : "Free / custom")

const scope = (list: unknown[] | null) => (list == null ? "All" : list.length === 0 ? "None" : String(list.length))

export const learningSummary = (a: LearningColumns) =>
  `Domains: ${scope(a.allowed_domain_ids)} · Courses: ${scope(a.allowed_course_ids)}`

/** "Domains: All · Courses: 12 · …" */
export function accessSummary(a: AccessColumns): string {
  return [
    learningSummary(a),
    `Coding modules: ${scope(a.allowed_coding_module_ids)}`,
    `Companies: ${scope(a.allowed_company_ids)}`,
    `Aptitude topics: ${scope(a.allowed_aptitude_topics)}`,
    `AI packs: ${scope(a.allowed_ai_feature_keys ?? [])}`,
  ].join(" · ")
}

/** Nothing is limited: also what a plan looks like before its access was set. */
export const unlocksEverything = (a: AccessColumns) =>
  a.allowed_domain_ids == null && a.allowed_course_ids == null && a.allowed_coding_module_ids == null
  && a.allowed_company_ids == null && a.allowed_aptitude_topics == null

export interface AccessDomain {
  id: string
  title: string
  icon_color: string
  is_active: boolean
  course_ids: string[]
}

export interface AccessCourse {
  id: string
  title: string
  category: string
  icon_color: string
  is_active: boolean
  prerequisite_id: string | null
}

// The licensable AI packs. Small add-ons (tutor, coding hints, resume ATS) join
// `ai_coach` so a college already holding it picks them up with no re-licensing;
// `job_assist` and `exam_ai` are sold on their own (backend app/models/ai.py).
export const AI_PACKS: { key: string; label: string; hint: string }[] = [
  {
    key: "ai_coach",
    label: "Dashboard AI",
    hint: "Study plan, daily nudge, weakness diagnosis, placement readiness score",
  },
  {
    key: "mock_interview",
    label: "Mock Interview",
    hint: "Voice interviews by company, domain or skill — with a scored report",
  },
  {
    key: "job_assist",
    label: "AI Job Assist",
    hint: "Resume match + eligibility on every job, cover letters and referral messages",
  },
  {
    key: "exam_ai",
    label: "Exam AI marking",
    hint: "Essays and spoken English answers in exams, marked by AI after the exam, and AI insights in exam reports",
  },
]

export function coursesOfDomains(domains: AccessDomain[], domainIds: string[]): string[] {
  const wanted = new Set(domainIds)
  return [...new Set(domains.filter((d) => wanted.has(d.id)).flatMap((d) => d.course_ids))]
}

/**
 * The course selection after the domain selection changes: courses of newly
 * opened domains are added, courses of closed domains are removed unless another
 * open domain still needs them. Everything else the admin picked by hand stays.
 */
export function syncCourses(
  domains: AccessDomain[], before: string[], after: string[], courseIds: string[],
): string[] {
  const opened = coursesOfDomains(domains, after.filter((id) => !before.includes(id)))
  const closed = coursesOfDomains(domains, before.filter((id) => !after.includes(id)))
  const stillNeeded = new Set(coursesOfDomains(domains, after))
  const removed = new Set(closed.filter((id) => !stillNeeded.has(id)))
  return [...new Set([...courseIds.filter((id) => !removed.has(id)), ...opened])]
}

/** Courses needed first by a selected course but not selected: students could never open the later one. */
export function missingPrerequisites(courses: AccessCourse[], selected: string[]): string[] {
  const byId = new Map(courses.map((c) => [c.id, c]))
  const have = new Set(selected)
  const missing = new Set<string>()
  const queue = [...selected]
  while (queue.length) {
    const need = byId.get(queue.pop()!)?.prerequisite_id
    if (need && byId.has(need) && !have.has(need) && !missing.has(need)) {
      missing.add(need)
      queue.push(need)
    }
  }
  return [...missing]
}
