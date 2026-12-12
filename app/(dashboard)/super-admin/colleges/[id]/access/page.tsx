"use client"

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  AlertTriangle, ArrowLeft, BookOpen, Code2, Globe, Layers, Loader2, Save, Search, Sparkles,
} from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { cn } from "@/lib/utils"
import api from "@/lib/api"
import {
  AI_PACKS, coursesOfDomains, missingPrerequisites, syncCourses,
  type AccessCourse, type AccessDomain,
} from "@/lib/college-access"

interface CollegeAccess {
  id: number
  name: string
  package: string | null
  student_count: number
  allowed_domain_ids: string[] | null
  allowed_course_ids: string[] | null
  allowed_coding_module_ids: number[] | null
  allowed_ai_feature_keys: string[] | null
}

interface CodingModule {
  id: number
  name: string
  icon: string | null
  is_active: boolean
}

// `all*` = unrestricted (null in the API). The id lists only apply when it is off.
interface Access {
  allDomains: boolean
  domainIds: string[]
  allCourses: boolean
  courseIds: string[]
  allModules: boolean
  moduleIds: number[]
  aiKeys: string[]
}

interface Catalog {
  domains: AccessDomain[]
  courses: AccessCourse[]
  modules: CodingModule[]
}

const toggled = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item]

// Ids of deleted domains/courses/modules are dropped so the counts stay true.
function toAccess(college: CollegeAccess, { domains, courses, modules }: Catalog): Access {
  const known = <T,>(ids: T[] | null, items: { id: T }[]) =>
    (ids ?? []).filter((id) => items.some((i) => i.id === id))
  return {
    allDomains: college.allowed_domain_ids == null,
    domainIds: known(college.allowed_domain_ids, domains),
    allCourses: college.allowed_course_ids == null,
    courseIds: known(college.allowed_course_ids, courses),
    allModules: college.allowed_coding_module_ids == null,
    moduleIds: known(college.allowed_coding_module_ids, modules),
    aiKeys: college.allowed_ai_feature_keys ?? [],
  }
}

function toPayload(a: Access) {
  return {
    // null = unrestricted (all unlocked); [] = everything locked
    allowed_domain_ids: a.allDomains ? null : [...a.domainIds].sort(),
    allowed_course_ids: a.allCourses ? null : [...a.courseIds].sort(),
    allowed_coding_module_ids: a.allModules ? null : [...a.moduleIds].sort((x, y) => x - y),
    allowed_ai_feature_keys: [...a.aiKeys].sort(),
  }
}

const scopeLabel = (all: boolean, count: number) => (all ? "All" : count === 0 ? "None" : String(count))

function Section({
  icon, title, hint, count, children,
}: {
  icon: ReactNode; title: string; hint: string; count: string; children: ReactNode
}) {
  return (
    <GlassCard className="space-y-4 p-4 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 text-primary">{icon}</div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          <p className="text-sm text-muted-foreground">{hint}</p>
        </div>
        <span className="chip chip-primary shrink-0">{count}</span>
      </div>
      {children}
    </GlassCard>
  )
}

/** "Everything" and "nothing selected" are opposite settings, so the choice is explicit. */
function ScopePicker({
  noun, all, onChange,
}: {
  noun: string; all: boolean; onChange: (all: boolean) => void
}) {
  const option = (value: boolean, label: string) => (
    <button
      type="button"
      aria-pressed={all === value}
      onClick={() => all !== value && onChange(value)}
      className={cn(
        "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
        all === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {value && <Globe className="h-3.5 w-3.5" />}
      {label}
    </button>
  )
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div className="inline-flex rounded-lg border border-border bg-secondary/30 p-1">
        {option(true, `All ${noun}`)}
        {option(false, "Only selected")}
      </div>
      <span className="text-xs text-muted-foreground">
        {all ? `Every one of the ${noun} is unlocked, including any added later.` : "Anything not ticked is locked for students."}
      </span>
    </div>
  )
}

function BulkActions({ onAll, onNone }: { onAll: () => void; onNone: () => void }) {
  return (
    <div className="flex gap-2">
      <Button type="button" size="sm" variant="outline" className="border-border" onClick={onAll}>Select all</Button>
      <Button type="button" size="sm" variant="outline" className="border-border" onClick={onNone}>Clear</Button>
    </div>
  )
}

function OptionCard({
  checked, onToggle, children,
}: {
  checked: boolean; onToggle: () => void; children: ReactNode
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
        checked ? "border-primary/50 bg-primary/5" : "border-border bg-secondary/30 hover:border-primary/40",
      )}
    >
      <Checkbox checked={checked} onCheckedChange={onToggle} className="mt-0.5" />
      <span className="min-w-0 flex-1">{children}</span>
    </label>
  )
}

function Warning({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm text-foreground">
      <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
      {children}
    </div>
  )
}

const GRID = "grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3"

export default function CollegeAccessPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()

  const [college, setCollege] = useState<CollegeAccess | null>(null)
  const [catalog, setCatalog] = useState<Catalog>({ domains: [], courses: [], modules: [] })
  const [saved, setSaved] = useState<Access | null>(null)
  const [access, setAccess] = useState<Access | null>(null)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [courseSearch, setCourseSearch] = useState("")
  const [confirmLeave, setConfirmLeave] = useState(false)

  // All four must load: saving against a half-loaded catalog would drop access.
  const load = useCallback(async () => {
    setFailed(false)
    try {
      const [c, d, co, m] = await Promise.all([
        api.get(`/super-admin/colleges/${id}`),
        api.get("/super-admin/domains"),
        api.get("/super-admin/courses"),
        api.get("/super-admin/coding-modules"),
      ])
      const loaded: Catalog = { domains: d.data, courses: co.data, modules: m.data }
      const initial = toAccess(c.data, loaded)
      setCatalog(loaded)
      setCollege(c.data)
      setSaved(initial)
      setAccess(initial)
    } catch {
      setFailed(true)
    }
  }, [id])

  useEffect(() => { load() }, [load])

  const dirty = useMemo(
    () => !!access && !!saved && JSON.stringify(toPayload(access)) !== JSON.stringify(toPayload(saved)),
    [access, saved],
  )

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = "" }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  if (failed) {
    return (
      <GlassCard className="space-y-4 py-12 text-center">
        <p className="text-sm text-muted-foreground">Could not load this college&apos;s access settings.</p>
        <div className="flex justify-center gap-3">
          <Button variant="outline" className="border-border" onClick={() => router.push("/super-admin/colleges")}>
            Back to colleges
          </Button>
          <Button onClick={load}>Try again</Button>
        </div>
      </GlassCard>
    )
  }
  if (!college || !access) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const { domains, courses, modules } = catalog
  const allDomainIds = domains.map((d) => d.id)
  const openDomainIds = access.allDomains ? allDomainIds : access.domainIds
  const domainCourseIds = coursesOfDomains(domains, openDomainIds)
  const patch = (changes: Partial<Access>) => setAccess({ ...access, ...changes })

  // Every domain change goes through here so its courses always follow.
  const changeDomains = (allDomains: boolean, domainIds: string[]) => {
    const after = allDomains ? allDomainIds : domainIds
    patch({
      allDomains,
      domainIds,
      courseIds: access.allCourses
        ? access.courseIds
        : syncCourses(domains, openDomainIds, after, access.courseIds),
    })
  }

  // Switching to "Only selected" starts from what students have today, not from nothing.
  const setDomainScope = (all: boolean) =>
    changeDomains(all, !all && access.domainIds.length === 0 ? allDomainIds : access.domainIds)
  const setCourseScope = (all: boolean) =>
    patch({
      allCourses: all,
      courseIds: all ? access.courseIds : access.allDomains ? courses.map((c) => c.id) : domainCourseIds,
    })
  const setModuleScope = (all: boolean) =>
    patch({
      allModules: all,
      moduleIds: !all && access.moduleIds.length === 0 ? modules.map((m) => m.id) : access.moduleIds,
    })

  const isCourseOpen = (courseId: string) => access.allCourses || access.courseIds.includes(courseId)
  const courseTitle = (courseId: string) => courses.find((c) => c.id === courseId)?.title ?? courseId
  const query = courseSearch.trim().toLowerCase()
  const domainsOfCourse = (courseId: string) => domains.filter((d) => d.course_ids.includes(courseId))
  const visibleCourses = courses.filter((c) =>
    !query || [c.title, c.category ?? "", ...domainsOfCourse(c.id).map((d) => d.title)]
      .some((text) => text.toLowerCase().includes(query)))
  const visibleIds = visibleCourses.map((c) => c.id)
  const missingFromDomains = access.allCourses
    ? [] : domainCourseIds.filter((courseId) => !access.courseIds.includes(courseId))
  const missingFirst = access.allCourses ? [] : missingPrerequisites(courses, access.courseIds)
  const addCourses = (ids: string[]) => patch({ courseIds: [...new Set([...access.courseIds, ...ids])] })

  const save = async () => {
    setSaving(true)
    try {
      await api.patch(`/super-admin/colleges/${college.id}`, toPayload(access))
      setSaved(access)
      toast.success("Access updated", { description: college.name })
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to update access settings")
    } finally {
      setSaving(false)
    }
  }

  const summary = [
    `Domains: ${scopeLabel(access.allDomains, access.domainIds.length)}`,
    `Courses: ${scopeLabel(access.allCourses, access.courseIds.length)}`,
    `Coding modules: ${scopeLabel(access.allModules, access.moduleIds.length)}`,
    `AI packs: ${access.aiKeys.length}`,
  ].join(" · ")

  return (
    <div className="space-y-6">
      <div>
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 mb-2 text-muted-foreground"
          onClick={() => (dirty ? setConfirmLeave(true) : router.push("/super-admin/colleges"))}
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" /> Colleges
        </Button>
        <h1 className="font-serif text-3xl font-bold text-foreground">Manage Access</h1>
        <p className="mt-1 text-muted-foreground">
          {college.name} · {college.package ?? "No package"} · {college.student_count.toLocaleString()} student(s)
        </p>
      </div>

      {/* ── Domains ── */}
      <Section
        icon={<Layers className="h-5 w-5" />}
        title="Domains"
        hint="Ticking a domain also ticks its courses below. Unticking it removes them, unless another ticked domain uses them."
        count={access.allDomains ? "All" : `${access.domainIds.length} / ${domains.length}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ScopePicker noun="domains" all={access.allDomains} onChange={setDomainScope} />
          {!access.allDomains && (
            <BulkActions onAll={() => changeDomains(false, allDomainIds)} onNone={() => changeDomains(false, [])} />
          )}
        </div>
        {!access.allDomains && (
          <>
            <div className={GRID}>
              {domains.map((domain) => {
                const open = domain.course_ids.filter(isCourseOpen).length
                const total = domain.course_ids.length
                const checked = access.domainIds.includes(domain.id)
                return (
                  <OptionCard
                    key={domain.id}
                    checked={checked}
                    onToggle={() => changeDomains(false, toggled(access.domainIds, domain.id))}
                  >
                    <span className={cn("block text-sm font-medium", domain.icon_color)}>
                      {domain.title}
                      {!domain.is_active && <span className="text-xs text-muted-foreground"> (inactive)</span>}
                    </span>
                    <span className={cn("block text-xs", checked && open < total ? "text-warning" : "text-muted-foreground")}>
                      {total === 0 ? "No courses in this domain yet"
                        : checked ? `${open} of ${total} course(s) unlocked`
                        : `${total} course(s)`}
                    </span>
                  </OptionCard>
                )
              })}
            </div>
            {access.domainIds.length === 0 && <Warning>No domains selected, so every domain will be locked.</Warning>}
          </>
        )}
      </Section>

      {/* ── Courses ── */}
      <Section
        icon={<BookOpen className="h-5 w-5" />}
        title="Courses"
        hint="What students can open in the Learn section and inside their domains."
        count={access.allCourses ? "All" : `${access.courseIds.length} / ${courses.length}`}
      >
        <ScopePicker noun="courses" all={access.allCourses} onChange={setCourseScope} />
        {access.allCourses && !access.allDomains && (
          <Warning>
            <span className="min-w-0 flex-1">
              All courses are unlocked, including those outside the selected domains.
            </span>
            <Button type="button" size="sm" variant="outline" className="border-border" onClick={() => setCourseScope(false)}>
              Limit to selected domains
            </Button>
          </Warning>
        )}
        {!access.allCourses && (
          <>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  aria-label="Search courses"
                  placeholder="Search by course, category or domain..."
                  value={courseSearch}
                  onChange={(e) => setCourseSearch(e.target.value)}
                  className="border-border bg-secondary/50 pl-10 text-foreground"
                />
              </div>
              {/* Both act on the courses currently shown by the search */}
              <BulkActions
                onAll={() => addCourses(visibleIds)}
                onNone={() => patch({ courseIds: access.courseIds.filter((c) => !visibleIds.includes(c)) })}
              />
            </div>
            {access.courseIds.length === 0 && <Warning>No courses selected, so every course will be locked.</Warning>}
            {missingFromDomains.length > 0 && (
              <Warning>
                <span className="min-w-0 flex-1">
                  Locked inside an unlocked domain: {missingFromDomains.map(courseTitle).join(", ")}
                </span>
                <Button type="button" size="sm" variant="outline" className="border-border" onClick={() => addCourses(missingFromDomains)}>
                  Unlock them
                </Button>
              </Warning>
            )}
            {missingFirst.length > 0 && (
              <Warning>
                <span className="min-w-0 flex-1">
                  Students must finish these before a selected course opens, but they are locked:{" "}
                  {missingFirst.map(courseTitle).join(", ")}
                </span>
                <Button type="button" size="sm" variant="outline" className="border-border" onClick={() => addCourses(missingFirst)}>
                  Unlock them
                </Button>
              </Warning>
            )}
            <div className={GRID}>
              {visibleCourses.map((course) => (
                <OptionCard
                  key={course.id}
                  checked={access.courseIds.includes(course.id)}
                  onToggle={() => patch({ courseIds: toggled(access.courseIds, course.id) })}
                >
                  <span className={cn("block text-sm font-medium", course.icon_color)}>
                    {course.title}
                    {!course.is_active && <span className="text-xs text-muted-foreground"> (inactive)</span>}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {domainsOfCourse(course.id).map((d) => d.title).join(", ") || "Not in any domain"}
                  </span>
                </OptionCard>
              ))}
            </div>
            {visibleCourses.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">No courses found</p>
            )}
          </>
        )}
      </Section>

      {/* ── Coding modules ── */}
      {modules.length > 0 && (
        <Section
          icon={<Code2 className="h-5 w-5" />}
          title="Coding modules"
          hint="Which coding practice modules students can open."
          count={access.allModules ? "All" : `${access.moduleIds.length} / ${modules.length}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ScopePicker noun="modules" all={access.allModules} onChange={setModuleScope} />
            {!access.allModules && (
              <BulkActions
                onAll={() => patch({ moduleIds: modules.map((m) => m.id) })}
                onNone={() => patch({ moduleIds: [] })}
              />
            )}
          </div>
          {!access.allModules && (
            <>
              <div className={GRID}>
                {modules.map((mod) => (
                  <OptionCard
                    key={mod.id}
                    checked={access.moduleIds.includes(mod.id)}
                    onToggle={() => patch({ moduleIds: toggled(access.moduleIds, mod.id) })}
                  >
                    <span className="block text-sm font-medium text-foreground">
                      {mod.icon} {mod.name}
                      {!mod.is_active && <span className="text-xs text-muted-foreground"> (inactive)</span>}
                    </span>
                  </OptionCard>
                ))}
              </div>
              {access.moduleIds.length === 0 && (
                <Warning>No modules selected, so every coding module will be locked.</Warning>
              )}
            </>
          )}
        </Section>
      )}

      {/* ── AI packs: off unless granted, and the only setting that costs money ── */}
      <Section
        icon={<Sparkles className="h-5 w-5 text-coding" />}
        title="Saarthi AI"
        hint="Off unless granted. Without a pack, students see no AI anywhere. Each pack uses the monthly AI budget."
        count={`${access.aiKeys.length} / ${AI_PACKS.length}`}
      >
        <div className={GRID}>
          {AI_PACKS.map((pack) => (
            <OptionCard
              key={pack.key}
              checked={access.aiKeys.includes(pack.key)}
              onToggle={() => patch({ aiKeys: toggled(access.aiKeys, pack.key) })}
            >
              <span className="block text-sm font-medium text-foreground">{pack.label}</span>
              <span className="block text-xs text-muted-foreground">{pack.hint}</span>
            </OptionCard>
          ))}
        </div>
      </Section>

      {/* ── Save bar ── */}
      <div className="sticky bottom-4 z-30 flex flex-col gap-3 rounded-xl border border-border bg-popover p-4 shadow-lg sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">{summary}</p>
          <p className={cn("text-xs", dirty ? "text-warning" : "text-muted-foreground")}>
            {dirty ? "You have unsaved changes" : "No unsaved changes"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="border-border" disabled={!dirty || saving} onClick={() => setAccess(saved)}>
            Discard
          </Button>
          <Button disabled={!dirty || saving} onClick={save}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save access
          </Button>
        </div>
      </div>

      <AlertDialog open={confirmLeave} onOpenChange={setConfirmLeave}>
        <AlertDialogContent className="border-border bg-secondary">
          <AlertDialogHeader>
            <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
            <AlertDialogDescription>Your access changes for {college.name} will be lost.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay</AlertDialogCancel>
            <AlertDialogAction onClick={() => router.push("/super-admin/colleges")}>Leave</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
