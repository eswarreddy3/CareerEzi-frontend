"use client"

import { useState } from "react"
import Link from "next/link"
import { FileCheck2 } from "lucide-react"
import { AdminHero } from "@/components/admin-stat-card"
import { DataTable, type Column } from "@/components/data-table"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { ExamsOverview } from "@/components/exams/exams-overview"
import { FilterSelect, SearchBox } from "@/components/exams/question-filters"
import { formatWhen, PHASE_CHIP, usePagedList, useSettled, type ExamPhase, type ExamType, type Totals } from "@/lib/exams"

interface Row {
  id: number; title: string; type: ExamType | null; phase: ExamPhase; starts_at: string; ends_at: string
  totals: Totals; started: number; finished: number; average: number | null
}

/** Exams of a college (college admin) or of one branch (branch admin). `base` is this page's address. */
export function ExamResultsTable({ base }: { base: string }) {
  const [search, setSearch] = useState("")
  const [type, setType] = useState("")
  const list = usePagedList<Row>("/exam-results/exams", "exams", { search: useSettled(search), type })
  const types = (list.data?.types ?? []) as string[]

  const columns: Column<Row>[] = [
    {
      key: "title", header: "Exam", className: "whitespace-normal min-w-48",
      render: (e) => (
        <div>
          <Link href={`${base}/${e.id}`} className="text-sm font-medium text-foreground hover:text-primary">{e.title}</Link>
          {e.type && <p className="text-xs text-muted-foreground">{e.type.name}</p>}
        </div>
      ),
    },
    { key: "starts_at", header: "Opens", render: (e) => formatWhen(e.starts_at) },
    { key: "ends_at", header: "Closes", render: (e) => formatWhen(e.ends_at) },
    { key: "started", header: "Started / finished", render: (e) => `${e.started} / ${e.finished}` },
    { key: "average", header: "Average", render: (e) => (e.average === null ? "–" : `${e.average} / ${e.totals.marks}`) },
    { key: "phase", header: "Status", render: (e) => <Badge variant="outline" className={PHASE_CHIP[e.phase].className}>{PHASE_CHIP[e.phase].label}</Badge> },
  ]
  return (
    <div className="space-y-6">
    <ExamsOverview base={base} types={types} />
    <GlassCard className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <SearchBox value={search} onChange={setSearch} placeholder="Search exams..." />
        <FilterSelect label="Test type" all="All types" value={type} onChange={setType} options={types.map((t) => ({ value: t, label: t }))} />
      </div>
      <DataTable columns={columns} data={list.rows} keyField="id" isLoading={list.loading} server={list.paging} itemLabel="exams"
        emptyMessage={list.failed ? "Could not load the exams. Please try again." : "No exams yet"} />
    </GlassCard>
    </div>
  )
}

export function ExamResultsList({ base, subtitle }: { base: string; subtitle: string }) {
  return (
    <div className="space-y-6">
      <AdminHero eyebrow="Exams" title="Exams and results" icon={FileCheck2} subtitle={subtitle} />
      <ExamResultsTable base={base} />
    </div>
  )
}
