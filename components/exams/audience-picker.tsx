"use client"

import { useEffect } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { useGet, type ExamTargets } from "@/lib/exams"

interface Group { branch: string | null; section: string | null; passout_year: number | null; students: number }

function Choice({ label, count, checked, onChange }: {
  label: string; count?: number; checked: boolean | "indeterminate"; onChange: (on: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(v === true)} />
      {label}{count !== undefined && <span className="text-xs text-muted-foreground tabular-nums">{count}</span>}
    </label>
  )
}

const count = (groups: Group[]) => groups.reduce((n, g) => n + g.students, 0)
const unique = <T,>(values: (T | null)[]) => [...new Set(values.filter((v): v is T => v !== null))].sort()

/** Which students get the exam: by branch, section and passout year. Nothing ticked = everyone.
 *  `ownBranch`: a branch admin, who has one branch and chooses only its sections. */
export function AudiencePicker({ collegeId, value, onChange, onCount, ownBranch = false }: {
  collegeId: number; value: ExamTargets; onChange: (t: ExamTargets) => void
  /** How many students match now; null when the students could not be loaded */
  onCount?: (students: number | null) => void
  ownBranch?: boolean
}) {
  const { data: groups, failed, reload } = useGet<Group[]>(`/exam-manage/colleges/${collegeId}/audience`)

  const { branches, passout_years: years } = value
  const inYears = (groups ?? []).filter((g) => !years.length || (g.passout_year !== null && years.includes(g.passout_year)))
  const limited = Object.keys(branches).length > 0
  const matching = inYears.filter((g) => !limited
    || (g.branch !== null && g.branch in branches && (branches[g.branch] === null || (g.section !== null && branches[g.branch]!.includes(g.section)))))

  const students = groups && count(matching)
  useEffect(() => { if (students !== null || failed) onCount?.(students) }, [students, failed, onCount])

  if (failed) return <p className="text-sm text-muted-foreground">Could not load the college&apos;s students. <button type="button" className="text-primary underline" onClick={reload}>Try again</button></p>
  if (!groups) return <Skeleton className="h-40" />

  const setBranch = (name: string, sections: string[] | null | undefined) => {
    const next = { ...branches }
    if (sections === undefined || sections?.length === 0) {
      if (ownBranch) next[name] = null          // their branch always stays: nothing ticked = all of it
      else delete next[name]
    }
    else next[name] = sections
    onChange({ ...value, branches: next })
  }
  const toggleSection = (branch: string, all: string[], section: string, on: boolean) => {
    const current = branch in branches ? branches[branch] ?? all : []
    setBranch(branch, on ? [...current, section] : current.filter((s) => s !== section))
  }
  // Branches saved on the exam that have no students now are still listed, so they can be removed
  const names = unique([...groups.map((g) => g.branch), ...Object.keys(branches)])

  return (
    <div className="space-y-6">
      <p className="text-sm text-foreground">
        <span className="text-2xl font-bold tabular-nums">{students}</span> {students === 1 ? "student gets" : "students get"} this exam
        {!limited && !years.length && <span className="text-muted-foreground"> (the whole college)</span>}
      </p>
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-foreground">Passout year</h3>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Choice label="All years" checked={!years.length} onChange={(on) => on && onChange({ ...value, passout_years: [] })} />
          {unique([...groups.map((g) => g.passout_year), ...years]).map((y) => (
            <Choice key={y} label={String(y)} count={count(groups.filter((g) => g.passout_year === y))} checked={years.includes(y)}
              onChange={(on) => onChange({ ...value, passout_years: on ? [...years, y] : years.filter((x) => x !== y) })} />
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-foreground">{ownBranch ? "Your branch" : "Branches and sections"}</h3>
        {!ownBranch && <Choice label="All branches" checked={!limited} onChange={(on) => on && onChange({ ...value, branches: {} })} />}
        <ul className="divide-y divide-border rounded-lg border border-border">
          {names.map((b) => {
            const rows = inYears.filter((g) => g.branch === b)
            const sections = unique(groups.filter((g) => g.branch === b).map((g) => g.section))
            const chosen = b in branches ? branches[b] : undefined
            return (
              <li key={b} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5">
                <div className="min-w-40">
                  <Choice label={b} count={count(rows)} checked={chosen === null ? true : chosen ? "indeterminate" : false}
                    onChange={(on) => setBranch(b, on ? null : undefined)} />
                </div>
                {sections.map((s) => (
                  <Choice key={s} label={`Section ${s}`} count={count(rows.filter((g) => g.section === s))}
                    checked={chosen === null || !!chosen?.includes(s)} onChange={(on) => toggleSection(b, sections, s, on)} />
                ))}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
