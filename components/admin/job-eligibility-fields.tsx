"use client"

// Eligibility rules for an admin-posted job — shared by the super-admin, college
// admin and branch admin job forms. These are HARD rules (backend
// job_eligibility): a student who fails one sees "Not eligible" and cannot apply.
// Leave a field empty for "no rule".

import { useEffect, useState } from "react"
import { ShieldCheck, Users } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { fetchEligibleCount, type JobCriteria } from "@/lib/jobs"
import { useBranches } from "@/lib/branches"
import { cn } from "@/lib/utils"

export const EMPTY_CRITERIA: JobCriteria = {
  min_cgpa: null, max_backlogs: null, min_tenth_percent: null, min_twelfth_percent: null,
  eligible_branches: null, passout_years: null,
}

export function criteriaFrom(c?: Partial<JobCriteria> | null): JobCriteria {
  return { ...EMPTY_CRITERIA, ...(c ?? {}) }
}

/** One-line summary for job lists, e.g. "CGPA ≥ 7 · CSE, IT · 2026 batch". */
export function criteriaSummary(c?: Partial<JobCriteria> | null): string | null {
  if (!c) return null
  const parts: string[] = []
  if (c.min_cgpa != null) parts.push(`CGPA ≥ ${c.min_cgpa}`)
  if (c.max_backlogs != null) parts.push(c.max_backlogs === 0 ? "No backlogs" : `≤ ${c.max_backlogs} backlogs`)
  if (c.min_tenth_percent != null) parts.push(`10th ≥ ${c.min_tenth_percent}%`)
  if (c.min_twelfth_percent != null) parts.push(`12th ≥ ${c.min_twelfth_percent}%`)
  if (c.eligible_branches?.length) parts.push(c.eligible_branches.join(", "))
  if (c.passout_years?.length) parts.push(`${c.passout_years.join("/")} batch`)
  return parts.length ? parts.join(" · ") : null
}

const num = (v: string, int = false): number | null => {
  if (v.trim() === "") return null
  const n = int ? parseInt(v, 10) : parseFloat(v)
  return Number.isFinite(n) ? n : null
}

export function JobEligibilityFields({ value, onChange }: { value: JobCriteria; onChange: (c: JobCriteria) => void }) {
  // College / branch admin: their college's branches. Super admin (global jobs): every college's.
  const { names: collegeBranches } = useBranches()
  const set = <K extends keyof JobCriteria>(k: K, v: JobCriteria[K]) => onChange({ ...value, [k]: v })
  const thisYear = new Date().getFullYear()
  const years = [thisYear - 1, thisYear, thisYear + 1, thisYear + 2, thisYear + 3]
  const branches = value.eligible_branches ?? []
  const batches = value.passout_years ?? []

  const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])

  // Live "who does this reach" preview — new-job emails and pushes go only to eligible students.
  const [reach, setReach] = useState<{ total: number; eligible: number; missing_data: number } | null>(null)
  const key = JSON.stringify(value)
  useEffect(() => {
    const id = setTimeout(() => {
      fetchEligibleCount(JSON.parse(key)).then(setReach).catch(() => setReach(null))
    }, 400)
    return () => clearTimeout(id)
  }, [key])

  return (
    <div className="space-y-3 rounded-xl border border-border p-3">
      <div>
        <div className="text-sm font-medium flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-success" /> Eligibility</div>
        <p className="text-xs text-muted-foreground">Optional. Students who don&apos;t meet these see &ldquo;Not eligible&rdquo; and can&apos;t apply.</p>
      </div>
      {reach && (
        <div className="flex items-start gap-2 rounded-lg bg-secondary/50 px-3 py-2 text-xs text-soft-foreground">
          <Users className="h-3.5 w-3.5 mt-0.5 flex-shrink-0 text-primary" />
          <span>
            <span className="font-semibold text-foreground">{reach.eligible}</span> of {reach.total} students meet these rules
            {reach.missing_data > 0 && <> · {reach.missing_data} have no marks/batch on record</>}.
            {" "}Notifications go only to eligible students.
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">Min CGPA</Label>
          <Input type="number" step="0.1" min="0" max="10" placeholder="e.g. 6.5" className="bg-secondary/50"
            value={value.min_cgpa ?? ""} onChange={(e) => set("min_cgpa", num(e.target.value))} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Max backlogs</Label>
          <Input type="number" min="0" placeholder="e.g. 0" className="bg-secondary/50"
            value={value.max_backlogs ?? ""} onChange={(e) => set("max_backlogs", num(e.target.value, true))} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Min 10th %</Label>
          <Input type="number" min="0" max="100" placeholder="e.g. 60" className="bg-secondary/50"
            value={value.min_tenth_percent ?? ""} onChange={(e) => set("min_tenth_percent", num(e.target.value))} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Min 12th %</Label>
          <Input type="number" min="0" max="100" placeholder="e.g. 60" className="bg-secondary/50"
            value={value.min_twelfth_percent ?? ""} onChange={(e) => set("min_twelfth_percent", num(e.target.value))} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs">Branches <span className="text-muted-foreground">(none selected = all)</span></Label>
        <div className="flex flex-wrap gap-1.5">
          {Array.from(new Set([...collegeBranches, ...branches])).map((b) => (
            <button key={b} type="button"
              onClick={() => { const next = toggle(branches, b); set("eligible_branches", next.length ? next : null) }}
              className={cn(
                "px-2.5 py-1 rounded-lg text-xs font-medium border transition-all",
                branches.includes(b) ? "bg-primary/15 border-primary/40 text-primary"
                                     : "border-border text-muted-foreground hover:text-foreground",
              )}>
              {b}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs">Passout batch <span className="text-muted-foreground">(none selected = any)</span></Label>
        <div className="flex flex-wrap gap-1.5">
          {Array.from(new Set([...years, ...batches])).sort().map((y) => (
            <button key={y} type="button"
              onClick={() => { const next = toggle(batches, y).sort(); set("passout_years", next.length ? next : null) }}
              className={cn(
                "px-2.5 py-1 rounded-lg text-xs font-medium border transition-all tabular-nums",
                batches.includes(y) ? "bg-primary/15 border-primary/40 text-primary"
                                    : "border-border text-muted-foreground hover:text-foreground",
              )}>
              {y}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
