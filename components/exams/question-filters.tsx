"use client"

import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DIFFICULTIES, type ExamMeta } from "@/lib/exams"

export interface QuestionFilterValues { search: string; category: string; topic: string; difficulty: string }
export const NO_FILTERS: QuestionFilterValues = { search: "", category: "", topic: "", difficulty: "" }

const ALL = "all"
/** The category of every coding problem */
export const CODING = "Coding"
/** The categories of essays and spoken answers */
export const WRITTEN_CATEGORIES = ["Writing", "Speaking"]

export function FilterSelect({ label, all, value, options, onChange, className = "w-full sm:w-44" }: {
  label: string
  /** Text of the choice that means "no filter" */
  all: string
  value: string
  options: { value: string; label: string }[]
  onChange: (v: string) => void
  className?: string
}) {
  return (
    <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
      <SelectTrigger aria-label={label} className={className}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{all}</SelectItem>
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

export function SearchBox({ value, onChange, placeholder }: {
  value: string; onChange: (v: string) => void; placeholder: string
}) {
  return (
    <div className="relative w-full sm:w-64">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className="pl-9 bg-secondary/50" />
    </div>
  )
}

/** Put it in a flex-wrap row; other filters can sit next to it. */
export function QuestionFilters({ meta, value, onChange, coding = false, written = false }: {
  meta: ExamMeta | null; value: QuestionFilterValues; onChange: (v: QuestionFilterValues) => void
  /** Coding problems instead of multiple-choice questions */
  coding?: boolean
  /** Essays and spoken answers instead of multiple-choice questions */
  written?: boolean
}) {
  const group = (category: string) => (category === CODING ? "coding" : WRITTEN_CATEGORIES.includes(category) ? "written" : "mcq")
  const mine = coding ? "coding" : written ? "written" : "mcq"
  // A topic name can be used in two categories; its count then covers both
  const topics = new Map<string, number>()
  for (const t of meta?.topics ?? []) {
    if (group(t.category) === mine && (!value.category || t.category === value.category)) topics.set(t.topic, (topics.get(t.topic) ?? 0) + t.questions)
  }
  const set = (patch: Partial<QuestionFilterValues>) => onChange({ ...value, ...patch })
  return (
    <>
      <SearchBox value={value.search} onChange={(search) => set({ search })} placeholder={coding ? "Search problems..." : "Search questions..."} />
      {!coding && !written && <FilterSelect label="Category" all="All categories" value={value.category}
        options={(meta?.categories ?? []).map((c) => ({ value: c, label: c }))}
        onChange={(category) => set({ category, topic: "" })} />}
      <FilterSelect label="Topic" all="All topics" value={value.topic}
        options={[...topics].map(([t, n]) => ({ value: t, label: `${t} (${n})` }))}
        onChange={(topic) => set({ topic })} />
      <FilterSelect label="Difficulty" all="All levels" value={value.difficulty} className="w-full sm:w-32"
        options={DIFFICULTIES.map((d) => ({ value: d, label: d }))} onChange={(difficulty) => set({ difficulty })} />
    </>
  )
}
