"use client"

import { useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowRight, CalendarClock, ListChecks, UserRound } from "lucide-react"
import { SectionHeading, adminCardColor } from "@/components/admin-stat-card"
import { PaginationBar } from "@/components/pagination-bar"
import { CARD_LINK, CardGrid, EdgeCard, inWords, PHASE_EDGE, PhaseBadge, plural, StatusPills, TurnoutBar, useLiveRefresh } from "@/components/exams/card-parts"
import { ExamsOverview } from "@/components/exams/exams-overview"
import { FilterSelect, SearchBox } from "@/components/exams/question-filters"
import { formatWhen, PHASE_CHIP, usePagedList, useSettled, type ExamPhase, type ExamType, type Totals } from "@/lib/exams"

interface Row {
  id: number; title: string; type: ExamType | null; phase: ExamPhase; starts_at: string; ends_at: string
  totals: Totals; invited: number; started: number; finished: number; average: number | null; average_percent: number | null
  /** null without a pass mark, or while nobody has finished */
  pass_percent: number | null; passed: number | null
  /** College admins and HODs only. A vendor's exam shows as CareerEzi */
  conducted_by?: { kind: ConductedBy; label: string }; for_students?: string
}

type ConductedBy = "college" | "hod" | "careerezi"
const CONDUCTORS: { value: ConductedBy; label: string }[] = [
  { value: "college", label: "College admin" }, { value: "hod", label: "HOD" }, { value: "careerezi", label: "CareerEzi" },
]

const PHASES = ["live", "upcoming", "ended"] as const

/** The average as a ring, with the number in it. */
function Ring({ value }: { value: number | null }) {
  const size = 56, r = 23, around = 2 * Math.PI * r, v = Math.max(0, Math.min(100, value ?? 0))
  return (
    <div className="flex flex-shrink-0 flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--secondary)" strokeWidth="6" />
          {value !== null && v > 0 && (
            <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--primary)" strokeWidth="6" strokeLinecap="round" strokeDasharray={around}
              initial={{ strokeDashoffset: around }} animate={{ strokeDashoffset: around * (1 - v / 100) }} transition={{ duration: 0.9, ease: "easeOut" }} />
          )}
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-foreground">{value === null ? "–" : `${Math.round(value)}%`}</span>
      </div>
      <span className="text-[11px] text-muted-foreground">Average</span>
    </div>
  )
}

function ExamCard({ exam: e, href, index }: { exam: Row; href: string; index: number }) {
  const live = e.phase === "live"
  return (
    <EdgeCard index={index} edge={PHASE_EDGE[e.phase]}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2"><PhaseBadge phase={e.phase} />{e.type && <span className="text-xs text-muted-foreground">{e.type.name}</span>}</div>
          <h3 className="font-semibold leading-snug text-foreground transition-colors group-hover:text-primary"><Link href={href} className={CARD_LINK}>{e.title}</Link></h3>
          <p className="flex items-center gap-1.5 text-xs text-soft-foreground">
            <CalendarClock className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />
            {live ? `Closes ${inWords(e.ends_at)}` : e.phase === "upcoming" ? `Opens ${inWords(e.starts_at)}, ${formatWhen(e.starts_at)}` : formatWhen(e.starts_at)}
          </p>
          {e.conducted_by && (
            <p className="flex items-start gap-1.5 text-xs text-soft-foreground">
              <UserRound className="mt-px h-3.5 w-3.5 flex-shrink-0" aria-hidden />
              <span>Conducted by {e.conducted_by.label}{e.for_students && <> · For {e.for_students}</>}</span>
            </p>
          )}
        </div>
        {e.phase !== "upcoming" && <Ring value={e.average_percent ?? null} />}
      </div>
      <div className="mt-auto space-y-2">
        {e.phase === "upcoming" ? (
          <p className="text-sm text-soft-foreground">{plural(e.invited ?? 0, "student")} invited · {plural(e.totals.questions, "question")} · {e.totals.minutes} minutes</p>
        ) : (
          <TurnoutBar invited={e.invited} started={e.started} finished={e.finished}
            right={typeof e.passed === "number" && <span><span className="font-semibold tabular-nums text-foreground">{e.passed}</span> passed</span>} />
        )}
        <span className="flex items-center gap-1 text-xs font-medium text-primary" aria-hidden>
          {live ? "Watch it live" : e.phase === "upcoming" ? "See the students" : e.finished ? "Open the report" : "See who was absent"}<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
        </span>
      </div>
    </EdgeCard>
  )
}

/** Exams of a college (college admin) or of one branch (branch admin). `base` is this page's address. */
export function ExamResultsTable({ base }: { base: string }) {
  const [search, setSearch] = useState("")
  const [type, setType] = useState("")
  const [phase, setPhase] = useState("")
  const [by, setBy] = useState("")
  const list = usePagedList<Row>("/exam-results/exams", "exams", { search: useSettled(search), type, phase, by }, 10)
  const types = (list.data?.types ?? []) as string[]
  const counts = (list.data?.phases ?? {}) as Partial<Record<(typeof PHASES)[number], number>>
  const all = PHASES.reduce((sum, p) => sum + (counts[p] ?? 0), 0)
  useLiveRefresh((counts.live ?? 0) > 0, list.refresh)

  const chosen = !!(search || type || phase || by)
  const clear = () => { setSearch(""); setType(""); setPhase(""); setBy("") }
  return (
    <div className="space-y-8">
      <ExamsOverview base={base} types={types} />

      <section className="space-y-4">
        <SectionHeading icon={ListChecks} color={adminCardColor(6)} title="Exams" subtitle="Choose one to see its report, questions and students" />
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <StatusPills value={phase} onChange={setPhase} options={[{ value: "", label: "All", count: all }, ...PHASES.map((p) => ({ value: p, label: PHASE_CHIP[p].label, count: counts[p] ?? 0, live: p === "live" }))]} />
          <div className="flex flex-wrap gap-2">
            <SearchBox value={search} onChange={setSearch} placeholder="Search exams..." />
            {types.length > 0 && <FilterSelect label="Test type" all="All types" value={type} onChange={setType} options={types.map((t) => ({ value: t, label: t }))} />}
            <FilterSelect label="Conducted by" all="Anyone" value={by} onChange={setBy} options={CONDUCTORS} />
          </div>
        </div>

        <CardGrid loading={list.loading} failed={list.failed} empty={!list.rows.length} noun="exam" chosen={chosen} onRetry={list.reload} onClear={clear}>
          {list.rows.map((e, i) => <ExamCard key={e.id} exam={e} href={`${base}/${e.id}`} index={i} />)}
        </CardGrid>
        <PaginationBar {...list.paging} disabled={list.loading} itemLabel="exams" />
      </section>
    </div>
  )
}
