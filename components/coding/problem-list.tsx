"use client"

/** The coding problems as a list with their status, and the search and filters over them. Used by the coding page and each topic's page. */

import { useDeferredValue, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowRight, CheckCircle2, Circle, RotateCcw, Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DIFFICULTIES, DIFFICULTY_TEXT, type CodingProblem, type Difficulty } from "@/lib/coding-topics"
import { cn } from "@/lib/utils"

const STATUS = {
  solved: { label: "Solved", chip: "chip-success", icon: CheckCircle2, action: "Review" },
  tried: { label: "Tried", chip: "chip-warning", icon: RotateCcw, action: "Try again" },
  open: { label: "Not started", chip: "chip-neutral", icon: Circle, action: "Solve" },
}
/** Number, problem, status, difficulty, points, action. On phones: problem and status. */
const COLUMNS = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 md:grid-cols-[2rem_minmax(0,1fr)_7.5rem_5rem_4.5rem_6rem] md:gap-x-5 md:px-5"

/** `topicName` is shown where problems of several topics are mixed. */
function ProblemRow({ problem, topic, topicName, number }: { problem: CodingProblem; topic: string; topicName?: string; number: number }) {
  const status = STATUS[problem.state ?? "open"]
  const under = topicName ?? problem.tags.slice(0, 3).join(", ")
  return (
    <Link href={`/coding/${topic}/${problem.slug}`} className={cn(COLUMNS, "group py-4 transition-colors hover:bg-secondary/50 focus-visible:bg-secondary/50")}>
      <span className="hidden text-sm tabular-nums text-muted-foreground md:block">{number}</span>
      <span className="min-w-0">
        <span className="line-clamp-2 font-medium leading-snug">{problem.title}</span>
        {under && <span className="mt-1 hidden truncate text-xs text-muted-foreground md:block">{under}</span>}
        <span className="mt-1 flex items-center gap-3 text-xs text-soft-foreground md:hidden">
          <span className={cn("font-medium", DIFFICULTY_TEXT[problem.difficulty])}>{problem.difficulty}</span>{problem.points} points
          {topicName && <span className="truncate text-muted-foreground">{topicName}</span>}
        </span>
      </span>
      <span><span className={cn("chip inline-flex items-center gap-1.5 whitespace-nowrap", status.chip)}><status.icon aria-hidden className="h-3 w-3" />{status.label}</span></span>
      <span className={cn("hidden text-sm font-medium md:block", DIFFICULTY_TEXT[problem.difficulty])}>{problem.difficulty}</span>
      <span className="hidden text-sm tabular-nums text-soft-foreground md:block">{problem.points}</span>
      <span className="hidden items-center justify-end gap-1.5 whitespace-nowrap text-sm font-medium text-primary md:flex">
        {status.action}<ArrowRight aria-hidden className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
      </span>
    </Link>
  )
}

type Listed = CodingProblem & { topic: string; topicName?: string }
type Status = "Unsolved" | "Solved"

/** Search and filters. `active` says whether any is on. */
export function useProblemFilter<T extends Listed>(problems: T[]) {
  const [search, setSearch] = useState("")
  const [level, setLevel] = useState<Difficulty | null>(null)
  const [status, setStatus] = useState<Status | null>(null)
  const words = useDeferredValue(search.trim().toLowerCase())

  const filtered = useMemo(() => problems.filter((p) =>
    (!level || p.difficulty === level)
    && (!status || (p.state === "solved") === (status === "Solved"))
    && (!words || [p.title, p.topicName ?? "", ...p.tags].some((t) => t.toLowerCase().includes(words)))), [problems, level, status, words])

  return {
    filtered, search, setSearch, level, setLevel, status, setStatus, problems,
    active: !!(words || level || status),
    clear: () => { setSearch(""); setLevel(null); setStatus(null) },
  }
}

const pill = (on: boolean) => cn("rounded-full px-3 py-1.5 text-xs transition-colors",
  on ? "bg-foreground font-medium text-background" : "text-soft-foreground hover:bg-secondary hover:text-foreground")

export function ProblemFilters({ filter, placeholder }: { filter: ReturnType<typeof useProblemFilter<Listed>>; placeholder: string }) {
  const { problems, level, status } = filter
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="relative min-w-56 flex-1">
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" value={filter.search} onChange={(e) => filter.setSearch(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="rounded-full pl-9" />
      </div>
      <div className="-mx-1 flex flex-wrap items-center gap-0.5" role="group" aria-label="Filter problems">
        {DIFFICULTIES.map((d) => {
          const all = problems.filter((p) => p.difficulty === d)
          return (
            <button key={d} type="button" aria-pressed={level === d} className={pill(level === d)} onClick={() => filter.setLevel(level === d ? null : d)}>
              {d} <span className="tabular-nums opacity-70">{all.filter((p) => p.state === "solved").length}/{all.length}</span>
            </button>
          )
        })}
        <span aria-hidden className="mx-1.5 hidden h-4 w-px bg-border sm:block" />
        {(["Unsolved", "Solved"] as const).map((s) => (
          <button key={s} type="button" aria-pressed={status === s} className={pill(status === s)} onClick={() => filter.setStatus(status === s ? null : s)}>{s}</button>
        ))}
      </div>
    </div>
  )
}

const PAGE = 50

/** The problems that passed the filters, 50 at a time. */
export function ProblemList({ filter }: { filter: ReturnType<typeof useProblemFilter<Listed>> }) {
  const { filtered, problems, active } = filter
  const [pages, setPages] = useState(1)
  const shown = filtered.slice(0, pages * PAGE)
  if (!filtered.length) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-soft-foreground">{problems.length ? "No problem matches." : "No problems here yet."}</p>
        {active && <Button variant="outline" size="sm" className="mt-3" onClick={filter.clear}>Clear search and filters</Button>}
      </div>
    )
  }
  return (
    <div>
      <p className="pb-3 text-xs text-muted-foreground" aria-live="polite">
        {active ? `${filtered.length} of ${problems.length} problems` : `${problems.length} problems`}
      </p>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div aria-hidden className={cn(COLUMNS, "hidden border-b border-border bg-secondary/40 py-3 text-xs font-medium text-soft-foreground md:grid")}>
          <span>No.</span><span>Problem</span><span>Status</span><span>Difficulty</span><span>Points</span><span />
        </div>
        <ul className="divide-y divide-border">
          {shown.map((p, i) => <li key={p.id}><ProblemRow problem={p} topic={p.topic} topicName={p.topicName} number={p.topicName ? i + 1 : problems.indexOf(p) + 1} /></li>)}
        </ul>
      </div>
      {shown.length < filtered.length && (
        <Button variant="ghost" size="sm" className="mt-3 w-full" onClick={() => setPages((n) => n + 1)}>Show more</Button>
      )}
    </div>
  )
}
