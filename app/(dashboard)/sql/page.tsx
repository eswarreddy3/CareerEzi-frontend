"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { CheckCircle2, ChevronRight, Database, FlaskConical, Search, Star, Circle, CircleDot } from "lucide-react"
import { toast } from "sonner"
import { AdminHero, adminCardGradient, SurfaceTexture } from "@/components/admin-stat-card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SchemaDiagramButton } from "@/components/sql/schema-diagram"
import { cn } from "@/lib/utils"
import {
  DATABASE_BLURB, errorText, fetchQuestions, fetchSchema,
  type SqlDatabase, type SqlQuestionList, type SqlSchema,
} from "@/lib/sql-practice"

const DIFF_CLS = { Easy: "chip chip-success", Medium: "chip chip-warning", Hard: "chip chip-danger" } as const
const ALL = "all"

export default function SqlPracticePage() {
  const [data, setData] = useState<SqlQuestionList | null>(null)
  const [schemas, setSchemas] = useState<SqlSchema[]>([])
  const [db, setDb] = useState<SqlDatabase | typeof ALL>(ALL)
  const [difficulty, setDifficulty] = useState(ALL)
  const [topic, setTopic] = useState(ALL)
  const [status, setStatus] = useState(ALL)
  const [q, setQ] = useState("")

  useEffect(() => {
    fetchQuestions().then(setData).catch((e) => toast.error(errorText(e, "Could not load the questions")))
    fetchSchema().then(setSchemas).catch(() => { /* the cards just show no diagram */ })
  }, [])

  const shown = useMemo(() => (data?.questions ?? []).filter((x) =>
    (db === ALL || x.database === db) &&
    (difficulty === ALL || x.difficulty === difficulty) &&
    (topic === ALL || x.topics.includes(topic)) &&
    (status === ALL || (status === "solved" ? x.solved : status === "tried" ? !x.solved && x.tries > 0 : x.tries === 0)) &&
    (!q.trim() || x.title.toLowerCase().includes(q.trim().toLowerCase()))
  ), [data, db, difficulty, topic, status, q])

  const perDb = (name: SqlDatabase) => {
    const list = data?.questions.filter((x) => x.database === name) ?? []
    return { total: list.length, solved: list.filter((x) => x.solved).length }
  }

  return (
    <div className="space-y-6">
      <AdminHero
        icon={Database}
        title="SQL Practice"
        subtitle="Write real MySQL queries on sample databases. Every answer is checked against the expected result."
        right={data ? (
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-2 text-sm font-semibold text-white bg-white/15 border border-white/25 px-3 py-1.5 rounded-xl">
              <CheckCircle2 className="h-4 w-4" /> {data.solved} / {data.total} solved
            </span>
            <Button asChild size="sm" variant="secondary" className="gap-1.5">
              <Link href="/sql/playground"><FlaskConical className="h-4 w-4" /> Playground</Link>
            </Button>
          </div>
        ) : undefined}
      />

      {data && !data.enabled && (
        <div className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground">
          SQL practice is being set up. You can read the questions; running queries will work once it is ready.
        </div>
      )}

      {/* The three databases */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(["college", "company", "shop"] as SqlDatabase[]).map((name, i) => {
          const s = schemas.find((x) => x.name === name)
          const c = perDb(name)
          const active = db === name
          return (
            <motion.div key={name} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className={cn("relative overflow-hidden rounded-2xl p-5 text-white ring-1 ring-inset shadow-lg shadow-black/10",
                active ? "ring-white/60" : "ring-white/10")}
              style={{ background: adminCardGradient(i + 2) }}>
              <SurfaceTexture />
              <div className="relative space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-base">{s?.label ?? name}</h3>
                    <p className="text-xs text-white/75 leading-relaxed mt-1">{DATABASE_BLURB[name]}</p>
                  </div>
                  <Database className="h-5 w-5 text-white/60 shrink-0" />
                </div>
                <div className="text-xs text-white/80">{s ? `${s.tables.length} tables · ` : ""}{c.solved} / {c.total} solved</div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setDb(active ? ALL : name)}
                    className="text-xs font-semibold bg-white/20 hover:bg-white/30 rounded-lg px-3 py-1.5">
                    {active ? "Show all" : "Show its questions"}
                  </button>
                  <SchemaDiagramButton schema={s} className="bg-white/10 border-white/30 text-white hover:bg-white/20 hover:text-white" />
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[12rem] max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search questions" className="pl-8 h-9" />
        </div>
        <FilterSelect value={difficulty} onChange={setDifficulty} label="Difficulty" options={["Easy", "Medium", "Hard"]} />
        <FilterSelect value={topic} onChange={setTopic} label="Topic" options={data?.topics ?? []} />
        <FilterSelect value={status} onChange={setStatus} label="Status"
          options={["solved", "tried", "new"]} names={{ solved: "Solved", tried: "Tried, not solved", new: "Not tried" }} />
        <span className="text-xs text-muted-foreground ml-auto">{shown.length} questions</span>
      </div>

      {/* List */}
      <div className="rounded-2xl border border-border bg-card divide-y divide-border overflow-hidden">
        {!data ? Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="p-4"><Skeleton className="h-5 w-2/3" /></div>
        )) : shown.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">No questions match these filters.</p>
        ) : shown.map((x) => (
          <Link key={x.slug} href={`/sql/${x.slug}`}
            className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/40 transition-colors group">
            {x.solved ? <CheckCircle2 className="h-4 w-4 text-success shrink-0" aria-label="solved" />
              : x.tries > 0 ? <CircleDot className="h-4 w-4 text-warning shrink-0" aria-label="tried" />
              : <Circle className="h-4 w-4 text-muted-foreground/50 shrink-0" aria-label="not tried" />}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground truncate">{x.title}</p>
              <p className="text-xs text-soft-foreground truncate">{x.database_label} · {x.topics.join(", ")}</p>
            </div>
            <span className={cn(DIFF_CLS[x.difficulty], "hidden sm:inline-flex")}>{x.difficulty}</span>
            <span className="flex items-center gap-1 text-xs text-warning font-semibold w-14 justify-end">
              <Star className="h-3 w-3 fill-warning" />{x.points}
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
          </Link>
        ))}
      </div>
    </div>
  )
}

function FilterSelect({ value, onChange, label, options, names }: {
  value: string; onChange: (v: string) => void; label: string; options: string[]; names?: Record<string, string>
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-9 w-auto min-w-[8.5rem] text-sm"><SelectValue placeholder={label} /></SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>All {label.toLowerCase()}</SelectItem>
        {options.map((o) => <SelectItem key={o} value={o}>{names?.[o] ?? o}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}
