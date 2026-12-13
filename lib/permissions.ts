import type { User } from "@/store/authStore"

// Staff permissions — same keys as app/services/permissions.py in the backend,
// which is what enforces them. This file only decides what to show.
export const CONTENT_AREAS = [
  { key: "content.courses",  label: "Courses",            href: "/super-admin/courses",  hint: "Courses, levels, lessons, and their MCQs and assignments" },
  { key: "content.domains",  label: "Domain Programs",    href: "/super-admin/domains",  hint: "Domains and which courses they contain" },
  { key: "content.aptitude", label: "Aptitude Questions", href: "/super-admin/aptitude", hint: "Aptitude question uploads" },
  { key: "content.coding",   label: "Coding Problems",    href: "/super-admin/coding",   hint: "Coding modules, problems and test cases" },
] as const

export const CONTENT_DELETE = "content.delete"

type Viewer = Pick<User, "role" | "permissions"> | null | undefined

export function can(user: Viewer, permission: string): boolean {
  if (user?.role === "super_admin") return true
  return user?.role === "staff" && (user.permissions ?? []).includes(permission)
}

const isUnder = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + "/")

/** May this staff member open this dashboard page? */
export function staffCanOpen(user: Viewer, pathname: string): boolean {
  return CONTENT_AREAS.some((a) => can(user, a.key) && isUnder(pathname, a.href))
}

/** Page guard for the roles that only have a few pages of their own (staff, vendor). */
export function outsideOwnPages(user: Viewer, pathname: string): boolean {
  if (user?.role === "staff") return !staffCanOpen(user, pathname)
  if (user?.role === "vendor") return !isUnder(pathname, "/vendor")
  return false
}

/** Where a signed-in user lands. */
export function homeFor(user: Viewer): string {
  switch (user?.role) {
    case "super_admin":   return "/super-admin"
    case "college_admin": return "/admin"
    case "branch_admin":  return "/branch-admin"
    case "staff":         return CONTENT_AREAS.find((a) => can(user, a.key))?.href ?? "/"
    case "vendor":        return "/vendor"
    default:              return "/dashboard"
  }
}
