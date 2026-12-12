// What a college's students can open: shared by the colleges list, the create
// form and the Manage Access page.
//
// For domains, courses and coding modules the API uses `null` = everything
// unlocked (including items added later) and `[]` = everything locked. AI packs
// are the opposite: nothing unless listed.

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
// `job_assist` is sold on its own (backend app/models/ai.py).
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
]

/** Domain choice is offered on any paid plan (base, pro, enterprise), not free. */
export function hasDomainControl(planType: string | null) {
  return planType === "base" || planType === "pro" || planType === "enterprise"
}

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
