"use client"

// The "what can students open" editor, used for a plan, for one college and (domains
// and courses only) for one branch of a college.

import { useState, type ReactNode } from "react"
import { AlertTriangle, BookOpen, Brain, Building2, Code2, Globe, Layers, Search, Sparkles } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import api from "@/lib/api"
import {
  AI_PACKS, coursesOfDomains, missingPrerequisites, syncCourses,
  type AccessColumns, type AccessCourse, type AccessDomain, type LearningColumns,
} from "@/lib/college-access"

interface CodingModule {
  id: number
  name: string
  icon: string | null
  is_active: boolean
}

interface PrepCompany {
  id: number
  name: string
  industry: string | null
  is_active: boolean
}

interface AptitudeTopic {
  topic: string
  count: number
}

// `all*` = unrestricted (null in the API). The id lists only apply when it is off.
export interface LearningAccess {
  allDomains: boolean
  domainIds: string[]
  allCourses: boolean
  courseIds: string[]
}

export interface Access extends LearningAccess {
  allModules: boolean
  moduleIds: number[]
  allCompanies: boolean
  companyIds: number[]
  allAptitude: boolean
  aptitudeTopics: string[]
  aiKeys: string[]
}

export interface Catalog {
  domains: AccessDomain[]
  courses: AccessCourse[]
  modules: CodingModule[]
  companies: PrepCompany[]
  aptitude: AptitudeTopic[]
}

// All of it must load: saving against a half-loaded catalog would drop access.
export async function loadCatalog(): Promise<Catalog> {
  const [domains, courses, modules, companies, aptitude] = await Promise.all([
    api.get("/super-admin/domains"),
    api.get("/super-admin/courses"),
    api.get("/super-admin/coding-modules"),
    api.get("/super-admin/companies"),
    api.get("/super-admin/aptitude/topics"),
  ])
  return {
    domains: domains.data, courses: courses.data, modules: modules.data,
    companies: companies.data, aptitude: aptitude.data,
  }
}

const toggled = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item]

// Ids of deleted domains/courses/modules are dropped so the counts stay true.
const known = <T,>(ids: T[] | null, items: { id: T }[]) =>
  (ids ?? []).filter((id) => items.some((i) => i.id === id))

export function toLearning(source: LearningColumns, { domains, courses }: Catalog): LearningAccess {
  return {
    allDomains: source.allowed_domain_ids == null,
    domainIds: known(source.allowed_domain_ids, domains),
    allCourses: source.allowed_course_ids == null,
    courseIds: known(source.allowed_course_ids, courses),
  }
}

export function learningPayload(a: LearningAccess): LearningColumns {
  return {
    // null = unrestricted (all unlocked); [] = everything locked
    allowed_domain_ids: a.allDomains ? null : [...a.domainIds].sort(),
    allowed_course_ids: a.allCourses ? null : [...a.courseIds].sort(),
  }
}

export function toAccess(source: AccessColumns, catalog: Catalog): Access {
  const { modules, companies, aptitude } = catalog
  return {
    ...toLearning(source, catalog),
    allModules: source.allowed_coding_module_ids == null,
    moduleIds: known(source.allowed_coding_module_ids, modules),
    allCompanies: source.allowed_company_ids == null,
    companyIds: known(source.allowed_company_ids, companies),
    allAptitude: source.allowed_aptitude_topics == null,
    aptitudeTopics: (source.allowed_aptitude_topics ?? []).filter((t) => aptitude.some((a) => a.topic === t)),
    aiKeys: source.allowed_ai_feature_keys ?? [],
  }
}

export function toPayload(a: Access) {
  return {
    ...learningPayload(a),
    allowed_coding_module_ids: a.allModules ? null : [...a.moduleIds].sort((x, y) => x - y),
    allowed_company_ids: a.allCompanies ? null : [...a.companyIds].sort((x, y) => x - y),
    allowed_aptitude_topics: a.allAptitude ? null : [...a.aptitudeTopics].sort(),
    allowed_ai_feature_keys: [...a.aiKeys].sort(),
  }
}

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

interface PickerItem<T> {
  id: T
  label: ReactNode
  hint?: string
  /** Text the search box looks in; the box only appears on long lists. */
  searchText?: string
}

/** A whole "All / Only selected" section for a plain list. */
function ListSection<T extends string | number>({
  icon, title, hint, noun, items, all, selected, onChange,
}: {
  icon: ReactNode; title: string; hint: string; noun: string; items: PickerItem<T>[]
  all: boolean; selected: T[]; onChange: (all: boolean, selected: T[]) => void
}) {
  const [search, setSearch] = useState("")
  const query = search.trim().toLowerCase()
  const visible = items.filter((i) => !query || (i.searchText ?? "").toLowerCase().includes(query))
  const visibleIds = visible.map((i) => i.id)

  return (
    <Section icon={icon} title={title} hint={hint} count={all ? "All" : `${selected.length} / ${items.length}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Switching to "Only selected" starts from what students have today, not from nothing */}
        <ScopePicker
          noun={noun}
          all={all}
          onChange={(v) => onChange(v, !v && selected.length === 0 ? items.map((i) => i.id) : selected)}
        />
        {!all && (
          // Both act on the items currently shown by the search
          <BulkActions
            onAll={() => onChange(false, [...new Set([...selected, ...visibleIds])])}
            onNone={() => onChange(false, selected.filter((id) => !visibleIds.includes(id)))}
          />
        )}
      </div>
      {!all && (
        <>
          {items.length > 12 && (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label={`Search ${noun}`}
                placeholder={`Search ${noun}...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="border-border bg-secondary/50 pl-10 text-foreground"
              />
            </div>
          )}
          <div className={GRID}>
            {visible.map((item) => (
              <OptionCard
                key={item.id}
                checked={selected.includes(item.id)}
                onToggle={() => onChange(false, toggled(selected, item.id))}
              >
                <span className="block text-sm font-medium text-foreground">{item.label}</span>
                {item.hint && <span className="block text-xs text-muted-foreground">{item.hint}</span>}
              </OptionCard>
            ))}
          </div>
          {visible.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">No {noun} found</p>
          )}
          {selected.length === 0 && <Warning>Nothing selected, so all {noun} will be locked.</Warning>}
        </>
      )}
    </Section>
  )
}

const inactiveNote = <span className="text-xs text-muted-foreground"> (inactive)</span>

const GRID = "grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3"

/** Domains + courses. `T` lets a full Access pass through with its other settings untouched. */
export function LearningEditor<T extends LearningAccess>({
  catalog, access, onChange,
}: {
  catalog: Catalog; access: T; onChange: (access: T) => void
}) {
  const [courseSearch, setCourseSearch] = useState("")

  const { domains, courses } = catalog
  const allDomainIds = domains.map((d) => d.id)
  const openDomainIds = access.allDomains ? allDomainIds : access.domainIds
  const domainCourseIds = coursesOfDomains(domains, openDomainIds)
  const patch = (changes: Partial<LearningAccess>) => onChange({ ...access, ...changes })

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

  return (
    <>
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
    </>
  )
}

export function AccessEditor({
  catalog, access, onChange,
}: {
  catalog: Catalog; access: Access; onChange: (access: Access) => void
}) {
  const { modules, companies, aptitude } = catalog
  const patch = (changes: Partial<Access>) => onChange({ ...access, ...changes })

  return (
    <>
      <LearningEditor catalog={catalog} access={access} onChange={onChange} />

      {modules.length > 0 && (
        <ListSection
          icon={<Code2 className="h-5 w-5" />}
          title="Coding modules"
          hint="Which coding practice modules students can open."
          noun="modules"
          items={modules.map((m) => ({
            id: m.id, label: <>{m.icon} {m.name}{!m.is_active && inactiveNote}</>, searchText: m.name,
          }))}
          all={access.allModules}
          selected={access.moduleIds}
          onChange={(allModules, moduleIds) => patch({ allModules, moduleIds })}
        />
      )}

      {companies.length > 0 && (
        <ListSection
          icon={<Building2 className="h-5 w-5" />}
          title="Company Prep"
          hint="Which companies' hiring rounds, questions and tips students can open."
          noun="companies"
          items={companies.map((c) => ({
            id: c.id,
            label: <>{c.name}{!c.is_active && inactiveNote}</>,
            hint: c.industry ?? undefined,
            searchText: `${c.name} ${c.industry ?? ""}`,
          }))}
          all={access.allCompanies}
          selected={access.companyIds}
          onChange={(allCompanies, companyIds) => patch({ allCompanies, companyIds })}
        />
      )}

      {aptitude.length > 0 && (
        <ListSection
          icon={<Brain className="h-5 w-5" />}
          title="Aptitude practice"
          hint="Which aptitude topics students can practise."
          noun="aptitude topics"
          items={aptitude.map((t) => ({
            id: t.topic, label: t.topic, hint: `${t.count.toLocaleString()} question(s)`, searchText: t.topic,
          }))}
          all={access.allAptitude}
          selected={access.aptitudeTopics}
          onChange={(allAptitude, aptitudeTopics) => patch({ allAptitude, aptitudeTopics })}
        />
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
    </>
  )
}
