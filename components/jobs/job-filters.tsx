"use client"

// Jobs page filters — a job-portal style sidebar (sheet on mobile). Every option
// shows how many jobs it would leave, counted with all the OTHER filters applied
// (standard faceting), so a student never picks an option that empties the list.
// The facets come from the backend list: category (domain), exp_min/exp_max,
// cities, type, is_remote, created_at, eligibility, application.

import { RotateCcw } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Eligibility, ApplicationBrief } from "@/lib/jobs"

export interface FilterableJob {
  id: number | string
  title: string
  company: string
  type: string
  location?: string | null
  is_remote?: boolean
  source?: string
  source_label?: string
  created_at: string
  deadline: string | null
  category?: string | null
  exp_min?: number | null
  exp_max?: number | null
  cities?: string[]
  skills?: string[]
  eligibility?: Eligibility
  application?: ApplicationBrief | null
}

export const CATEGORIES: { value: string; label: string }[] = [
  { value: "software", label: "Software Development" },
  { value: "data_ai", label: "Data Science & AI" },
  { value: "it_infra", label: "Cloud, DevOps & IT" },
  { value: "qa_testing", label: "QA & Testing" },
  { value: "design_ux", label: "UI/UX & Design" },
  { value: "product", label: "Product & Business Analysis" },
  { value: "hardware_embedded", label: "Electronics, Embedded & VLSI" },
  { value: "electrical", label: "Electrical" },
]

export const EXPERIENCE = [
  { value: "any", label: "Any" },
  { value: "intern", label: "Internship" },
  { value: "fresher", label: "Fresher (0 yrs)" },
  { value: "1", label: "Up to 1 year" },
  { value: "2", label: "Up to 2 years" },
  { value: "3", label: "Up to 3 years" },
  { value: "3plus", label: "3+ years (experienced)" },
] as const

export const POSTED = [
  { value: "any", label: "Any time" },
  { value: "1", label: "Last 24 hours" },
  { value: "3", label: "Last 3 days" },
  { value: "7", label: "Last 7 days" },
] as const

const TYPES = [
  { value: "internship", label: "Internship" },
  { value: "full-time", label: "Full-time" },
  { value: "part-time", label: "Part-time" },
  { value: "contract", label: "Contract" },
]

/** Eligibility buckets (backend job_eligibility statuses; null = not checked yet). */
export const ELIGIBILITY = [
  { value: "eligible", label: "Eligible" },
  { value: "check", label: "Check eligibility" },
  { value: "likely_not_eligible", label: "Likely ineligible" },
  { value: "not_eligible", label: "Not eligible" },
  { value: "unknown", label: "Not checked yet" },
] as const
const eligKey = (j: FilterableJob) => j.eligibility?.status ?? "unknown"

/** Sort rank for "Eligible first": eligible → check → not checked → likely ineligible → not eligible. */
export const ELIGIBILITY_RANK: Record<string, number> = { eligible: 0, check: 1, unknown: 2, likely_not_eligible: 3, not_eligible: 4 }
export const eligibilityRank = (j: FilterableJob) => ELIGIBILITY_RANK[eligKey(j)] ?? 2

export interface JobFilterState {
  q: string
  categories: string[]
  exp: (typeof EXPERIENCE)[number]["value"]
  types: string[]
  mode: "any" | "remote" | "onsite"
  posted: (typeof POSTED)[number]["value"]
  cities: string[]
  sources: string[]
  /** eligibility statuses to show (empty = all) */
  eligibility: string[]
  applied: "any" | "not_applied" | "applied"
}

export const EMPTY_FILTERS: JobFilterState = {
  q: "", categories: [], exp: "any", types: [], mode: "any", posted: "any",
  cities: [], sources: [], eligibility: [], applied: "any",
}

export function activeFilterCount(f: JobFilterState): number {
  return (f.q ? 1 : 0) + f.categories.length + (f.exp !== "any" ? 1 : 0) + f.types.length
    + (f.mode !== "any" ? 1 : 0) + (f.posted !== "any" ? 1 : 0) + f.cities.length + f.sources.length
    + f.eligibility.length + (f.applied !== "any" ? 1 : 0)
}

const src = (j: FilterableJob) => j.source || "admin"

/** Does the job pass every filter, except the one section named in `skip` (for facet counts)? */
export function passes(j: FilterableJob, f: JobFilterState, skip?: keyof JobFilterState): boolean {
  if (skip !== "q" && f.q) {
    const q = f.q.toLowerCase()
    const hay = [j.title, j.company, j.location ?? "", ...(j.skills ?? [])].join(" ").toLowerCase()
    if (!q.split(/\s+/).every((w) => hay.includes(w))) return false
  }
  if (skip !== "categories" && f.categories.length && !f.categories.includes(j.category ?? "")) return false
  if (skip !== "exp" && f.exp !== "any") {
    if (f.exp === "intern") { if (j.type !== "internship") return false }
    else if (j.exp_min == null) return false
    else if (f.exp === "fresher" && j.exp_min > 0) return false
    else if (["1", "2", "3"].includes(f.exp) && j.exp_min > Number(f.exp)) return false
    else if (f.exp === "3plus" && j.exp_min < 3) return false
  }
  if (skip !== "types" && f.types.length && !f.types.includes(j.type)) return false
  if (skip !== "mode" && f.mode !== "any") {
    const remote = !!j.is_remote || (j.cities ?? []).includes("Remote")
    if ((f.mode === "remote") !== remote) return false
  }
  if (skip !== "posted" && f.posted !== "any") {
    if (Date.now() - new Date(j.created_at).getTime() > Number(f.posted) * 86400000) return false
  }
  if (skip !== "cities" && f.cities.length && !(j.cities ?? []).some((c) => f.cities.includes(c))) return false
  if (skip !== "sources" && f.sources.length && !f.sources.includes(src(j))) return false
  if (skip !== "eligibility" && f.eligibility.length && !f.eligibility.includes(eligKey(j))) return false
  if (skip !== "applied" && f.applied !== "any" && (f.applied === "applied") !== !!j.application) return false
  return true
}

function count(jobs: FilterableJob[], f: JobFilterState, skip: keyof JobFilterState, test: (j: FilterableJob) => boolean) {
  let n = 0
  for (const j of jobs) if (test(j) && passes(j, f, skip)) n++
  return n
}

// ─── UI ──────────────────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-soft-foreground">{title}</div>
      {children}
    </div>
  )
}

function Option({ checked, onClick, label, n, radio }: {
  checked: boolean; onClick: () => void; label: string; n: number; radio?: boolean
}) {
  const disabled = n === 0 && !checked
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className={cn(
        "w-full flex items-center gap-2 rounded-lg px-2 py-1 text-left text-sm transition-colors",
        checked ? "bg-primary/10 text-primary" : "text-foreground hover:bg-secondary/60",
        disabled && "opacity-40 cursor-not-allowed hover:bg-transparent",
      )}>
      <span className={cn(
        "h-3.5 w-3.5 flex-shrink-0 border flex items-center justify-center",
        radio ? "rounded-full" : "rounded",
        checked ? "border-primary bg-primary" : "border-muted-foreground/40",
      )}>
        {checked && <span className={cn("bg-primary-foreground", radio ? "h-1.5 w-1.5 rounded-full" : "h-1.5 w-1.5 rounded-sm")} />}
      </span>
      <span className="flex-1 truncate">{label}</span>
      <span className="text-xs tabular-nums text-muted-foreground">{n}</span>
    </button>
  )
}

export function JobFilterPanel({ jobs, value: f, onChange, sourceLabel, showEligibility }: {
  jobs: FilterableJob[]
  value: JobFilterState
  onChange: (f: JobFilterState) => void
  sourceLabel: (s: string) => string
  showEligibility: boolean
}) {
  const set = <K extends keyof JobFilterState>(k: K, v: JobFilterState[K]) => onChange({ ...f, [k]: v })
  const toggle = (k: "categories" | "types" | "cities" | "sources" | "eligibility", v: string) =>
    set(k, f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v])

  // Cities: the ones present in the feed, most jobs first.
  const cityCounts = new Map<string, number>()
  jobs.forEach((j) => (j.cities ?? []).forEach((c) => c !== "Remote" && cityCounts.set(c, (cityCounts.get(c) ?? 0) + 1)))
  const cities = [...cityCounts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c).slice(0, 12)
  const sources = Array.from(new Set(jobs.map(src)))
  const categories = CATEGORIES.filter((c) => jobs.some((j) => j.category === c.value))

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-foreground">Filters</span>
        {activeFilterCount({ ...f, q: "" }) > 0 && (
          <button onClick={() => onChange({ ...EMPTY_FILTERS, q: f.q })}
            className="text-xs text-primary hover:underline flex items-center gap-1">
            <RotateCcw className="h-3 w-3" /> Clear all
          </button>
        )}
      </div>

      {categories.length > 0 && (
        <Section title="Domain">
          {categories.map((c) => (
            <Option key={c.value} label={c.label} checked={f.categories.includes(c.value)} onClick={() => toggle("categories", c.value)}
              n={count(jobs, f, "categories", (j) => j.category === c.value)} />
          ))}
        </Section>
      )}

      {showEligibility && (
        <Section title="Eligibility">
          {ELIGIBILITY.map((e) => {
            const n = count(jobs, f, "eligibility", (j) => eligKey(j) === e.value)
            return (n > 0 || f.eligibility.includes(e.value)) && (
              <Option key={e.value} label={e.label} checked={f.eligibility.includes(e.value)} onClick={() => toggle("eligibility", e.value)} n={n} />
            )
          })}
        </Section>
      )}

      <Section title="Experience">
        {EXPERIENCE.map((e) => (
          <Option key={e.value} radio label={e.label} checked={f.exp === e.value} onClick={() => set("exp", e.value)}
            n={count(jobs, f, "exp", (j) => passes(j, { ...EMPTY_FILTERS, exp: e.value }))} />
        ))}
      </Section>

      <Section title="Job type">
        {TYPES.filter((t) => jobs.some((j) => j.type === t.value)).map((t) => (
          <Option key={t.value} label={t.label} checked={f.types.includes(t.value)} onClick={() => toggle("types", t.value)}
            n={count(jobs, f, "types", (j) => j.type === t.value)} />
        ))}
      </Section>

      <Section title="Work mode">
        {([["any", "Any"], ["remote", "Remote"], ["onsite", "On-site / hybrid"]] as const).map(([v, label]) => (
          <Option key={v} radio label={label} checked={f.mode === v} onClick={() => set("mode", v)}
            n={count(jobs, f, "mode", (j) => passes(j, { ...EMPTY_FILTERS, mode: v }))} />
        ))}
      </Section>

      <Section title="Date posted">
        {POSTED.map((p) => (
          <Option key={p.value} radio label={p.label} checked={f.posted === p.value} onClick={() => set("posted", p.value)}
            n={count(jobs, f, "posted", (j) => passes(j, { ...EMPTY_FILTERS, posted: p.value }))} />
        ))}
      </Section>

      {cities.length > 0 && (
        <Section title="Location">
          {cities.map((c) => (
            <Option key={c} label={c} checked={f.cities.includes(c)} onClick={() => toggle("cities", c)}
              n={count(jobs, f, "cities", (j) => (j.cities ?? []).includes(c))} />
          ))}
        </Section>
      )}

      <Section title="Applications">
        {([["any", "All jobs"], ["not_applied", "Not applied yet"], ["applied", "Applied"]] as const).map(([v, label]) => (
          <Option key={v} radio label={label} checked={f.applied === v} onClick={() => set("applied", v)}
            n={count(jobs, f, "applied", (j) => passes(j, { ...EMPTY_FILTERS, applied: v }))} />
        ))}
      </Section>

      {sources.length > 1 && (
        <Section title="Source">
          {sources.map((s) => (
            <Option key={s} label={sourceLabel(s)} checked={f.sources.includes(s)} onClick={() => toggle("sources", s)}
              n={count(jobs, f, "sources", (j) => src(j) === s)} />
          ))}
        </Section>
      )}
    </div>
  )
}
