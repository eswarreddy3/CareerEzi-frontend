import type { User, UserRole } from "@/store/authStore"

// Staff permissions — same keys as app/services/permissions.py in the backend,
// which is what enforces them. This file only decides what to show.
export const CONTENT_AREAS = [
  { key: "content.courses",  label: "Courses",            href: "/super-admin/courses",  hint: "Courses, levels, lessons, and their MCQs and assignments" },
  { key: "content.domains",  label: "Domain Programs",    href: "/super-admin/domains",  hint: "Domains and which courses they contain" },
  { key: "content.aptitude", label: "Aptitude Questions", href: "/super-admin/aptitude", hint: "Aptitude question uploads" },
  { key: "content.coding",   label: "Coding Problems",    href: "/super-admin/coding",   hint: "Coding modules, problems and test cases" },
  { key: "content.sql",      label: "SQL Practice",       href: "/super-admin/sql",      hint: "SQL practice questions and their solutions" },
  { key: "content.exams",    label: "Exam Papers",        href: "/super-admin/exams",    hint: "Exam questions and draft papers, with their answers. An exam manager makes papers ready" },
] as const

export const CONTENT_DELETE = "content.delete"
/** Make exam papers ready, reopen and archive them. Super admin and exam managers; can't be ticked for staff. */
export const EXAMS_PUBLISH = "exams.publish"
/** Give a paper to students. Super admin and exam managers. It never opens results. */
export const EXAMS_CONDUCT = "exams.conduct"
const EXAM_MANAGER_PERMISSIONS = ["content.exams", EXAMS_PUBLISH, EXAMS_CONDUCT]

type Viewer = Pick<User, "role" | "permissions"> | null | undefined

/** Vendors, college admins and branch admins: on the exam pages everything they can open is their own. */
export const isExamOwner = (user: Viewer) => !!user && ["vendor", "college_admin", "branch_admin"].includes(user.role)

export function can(user: Viewer, permission: string): boolean {
  if (user?.role === "super_admin") return true
  if (user?.role === "exam_manager") return EXAM_MANAGER_PERMISSIONS.includes(permission)
  return user?.role === "staff" && (user.permissions ?? []).includes(permission)
}

const isUnder = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + "/")

/** May this staff member or exam manager open this dashboard page? */
export function staffCanOpen(user: Viewer, pathname: string): boolean {
  return CONTENT_AREAS.some((a) => can(user, a.key) && isUnder(pathname, a.href))
}

/** The only signed-in pages each of these roles can open. A new shared page must be added here. */
const OWN_PAGES: Partial<Record<UserRole, string[]>> = {
  super_admin:   ["/super-admin", "/profile"],
  college_admin: ["/admin", "/feed", "/notifications", "/profile"],
  branch_admin:  ["/branch-admin", "/feed", "/notifications"],
  vendor:        ["/vendor"],
}
/** Students open everything except these. */
const ADMIN_AREAS = ["/admin", "/branch-admin", "/super-admin", "/vendor"]

/** Page guard: is this page not for this role? Every role is checked; the backend enforces the data. */
export function outsideOwnPages(user: Viewer, pathname: string): boolean {
  if (!user) return false                       // signed out: usePageAccess sends them to /login
  if (user.role === "staff" || user.role === "exam_manager") return !staffCanOpen(user, pathname)
  const own = OWN_PAGES[user.role]
  if (own) return !own.some((href) => isUnder(pathname, href))
  return ADMIN_AREAS.some((href) => isUnder(pathname, href))
}

/** Where a signed-in user lands. */
export function homeFor(user: Viewer): string {
  switch (user?.role) {
    case "super_admin":   return "/super-admin"
    case "college_admin": return "/admin"
    case "branch_admin":  return "/branch-admin"
    case "exam_manager":
    case "staff":         return CONTENT_AREAS.find((a) => can(user, a.key))?.href ?? "/"
    case "vendor":        return "/vendor"
    default:              return "/dashboard"
  }
}
