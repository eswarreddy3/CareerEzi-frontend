"use client"

import { useEffect, useState, type ReactNode } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowDown, CornerDownRight, Layers, List, Route, Table2, Workflow } from "lucide-react"
import { cn } from "@/lib/utils"
import type { MapStep, MapTable, QueryMap } from "@/lib/sql-map"
import type { EditorReading } from "@/components/sql/sql-editor"

type View = "list" | "flow"
const VIEW_KEY = "careerezi-sql-map-view"

const ordinal = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`

/**
 * The query's steps in the order MySQL runs them. Drawn from the editor's reading;
 * while the query has errors the last map that made sense stays, faded.
 */
export function QueryMapView({ reading, rows, onPick }: {
  reading: EditorReading | null
  /** rows the query returned, when the query on screen is the one that ran */
  rows?: number | null
  /** select a step's text in the editor */
  onPick?: (start: number, end: number) => void
}) {
  const still = useReducedMotion()
  const good = !!reading?.map && reading.map.tables.length > 0 && !reading.hints.some((h) => h.level === "error")
  const [shown, setShown] = useState<{ map: QueryMap; query: string } | null>(null)
  useEffect(() => { if (good && reading?.map) setShown({ map: reading.map, query: reading.query }) }, [good, reading])
  const stale = !!shown && !good
  const [view, setView] = useState<View>("list")
  useEffect(() => { if (localStorage.getItem(VIEW_KEY) === "flow") setView("flow") }, [])
  const pickView = (v: View) => { setView(v); localStorage.setItem(VIEW_KEY, v) }

  if (!shown) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
        <Route className="h-8 w-8 text-muted-foreground/60" />
        <p className="text-sm font-semibold text-foreground">The map appears as you write</p>
        <p className="text-xs text-soft-foreground max-w-sm">
          Write a query with SELECT and FROM. You will see each step in the order the database runs it, which is not the order you write it.
        </p>
      </div>
    )
  }
  const { map } = shown
  const key = map.steps.map((s) => s.kind).join("-")
  const result: ReactNode = (
    <>
      {map.unions > 0 && `Then the same for ${map.unions} more SELECT${map.unions > 1 ? "s" : ""}, and the rows are put together (UNION). `}
      {rows !== null && rows !== undefined && !stale
        ? <><span className="font-semibold text-foreground">{rows.toLocaleString()} row{rows === 1 ? "" : "s"}</span> came out when you ran it.</>
        : "Run the query to see how many rows come out."}
    </>
  )

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <p className="flex-1 text-[11px] text-soft-foreground"
          title="You write SELECT first, but the database runs it after FROM, WHERE and GROUP BY.">
          Numbered in the order the database runs them. Click a step to find it.
        </p>
        <div className="inline-flex shrink-0 rounded-md border border-border p-0.5" role="group" aria-label="Map layout">
          {([["list", List, "List"], ["flow", Workflow, "Flow"]] as const).map(([v, Icon, label]) => (
            <button key={v} type="button" onClick={() => pickView(v)} aria-pressed={view === v}
              className={cn("inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors",
                view === v ? "bg-primary text-primary-foreground" : "text-soft-foreground hover:text-foreground")}>
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>
      <AnimatePresence>
        {stale && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="rounded-md border border-warning/30 bg-warning/10 px-2.5 py-1.5 text-[11px] text-foreground">
            This is your last query that made sense. Fix the errors under the editor to update the map.
          </motion.p>
        )}
      </AnimatePresence>
      {map.ctes.length > 0 && (
        <p className="flex items-center gap-1.5 text-[11px] text-soft-foreground">
          <Layers className="h-3.5 w-3.5 text-primary" /> First WITH builds {map.ctes.join(", ")}, used below like {map.ctes.length > 1 ? "tables" : "a table"}.
        </p>
      )}

      {view === "flow" ? (
        <FlowView map={map} stale={stale} still={!!still} runKey={shown.query} onPick={onPick} result={result} />
      ) : (
      <ol className={cn("relative transition-opacity duration-300", stale && "opacity-45")} aria-label="Steps in running order">
        {/* the path down the steps, drawn again when the steps change */}
        <motion.span key={key} aria-hidden className="absolute left-[13px] top-3 bottom-8 w-0.5 origin-top rounded-full bg-gradient-to-b from-primary via-primary/60 to-primary/20"
          initial={still ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.5, ease: "easeOut" }} />
        <AnimatePresence initial={false}>
          {map.steps.map((st, n) => (
            <motion.li key={st.kind} layout={!still}
              initial={still ? false : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}
              transition={{ delay: still ? 0 : n * 0.05, duration: 0.22 }}
              className="relative pl-10 pb-2.5">
              <StepCard step={st} tables={map.tables} distinct={map.distinct} onPick={onPick} />
            </motion.li>
          ))}
        </AnimatePresence>
        <motion.li layout={!still} className="relative pl-10">
          <span className="absolute left-0 top-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-primary/50 bg-background">
            <ArrowDown className="h-3.5 w-3.5 text-primary" />
          </span>
          <p className="pt-1.5 text-xs text-soft-foreground">{result}</p>
        </motion.li>
      </ol>
      )}
    </div>
  )
}

/**
 * The same steps left to right, joined by arrows. A dot runs along the arrows
 * each time the map changes, the way the rows go from step to step.
 */
function FlowView({ map, stale, still, runKey, onPick, result }: {
  map: QueryMap; stale: boolean; still: boolean; runKey: string
  onPick?: (s: number, e: number) => void; result: ReactNode
}) {
  return (
    <div className={cn("relative transition-opacity duration-300", stale && "opacity-45")}>
    <div className="overflow-x-auto pb-2">
      <ol className="flex min-w-max items-center py-1 pr-8" aria-label="Steps in running order">
        <AnimatePresence initial={false}>
          {map.steps.flatMap((st, n) => [
            ...(n > 0 ? [<Arrow key={`a-${st.kind}`} index={n} still={still} runKey={runKey} />] : []),
            <motion.li key={st.kind} layout={!still}
              initial={still ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
              transition={{ delay: still ? 0 : n * 0.06, duration: 0.22 }}
              className={cn("shrink-0", st.kind === "from" ? "w-60" : "w-44")}>
              <FlowCard step={st} tables={map.tables} distinct={map.distinct} onPick={onPick} />
            </motion.li>,
          ])}
        </AnimatePresence>
        <Arrow index={map.steps.length} still={still} runKey={runKey} />
        <motion.li layout={!still} className="flex w-44 shrink-0 items-center">
          <div className="rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-primary">Result</p>
            <p className="mt-0.5 text-[11px] leading-snug text-soft-foreground">{result}</p>
          </div>
        </motion.li>
      </ol>
    </div>
      {/* more to the right: scroll */}
      <span aria-hidden className="pointer-events-none absolute right-0 top-0 h-full w-8 bg-gradient-to-l from-background to-transparent" />
    </div>
  )
}

function Arrow({ index, still, runKey }: { index: number; still: boolean; runKey: string }) {
  return (
    <li aria-hidden className="relative flex w-8 shrink-0 items-center">
      <svg className="h-2 w-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 32 8">
        <line x1="0" y1="4" x2="30" y2="4" className="stroke-primary/35" strokeWidth={2} />
        {!still && <line x1="0" y1="4" x2="30" y2="4" className="stroke-primary sql-flow" strokeWidth={2} strokeDasharray="3 9" strokeLinecap="round" />}
      </svg>
      <span className="absolute right-0 h-0 w-0 border-y-[5px] border-l-[7px] border-y-transparent border-l-primary/60" />
      {!still && (
        <motion.span key={runKey} className="absolute h-2 w-2 rounded-full bg-primary shadow-[0_0_8px] shadow-primary"
          initial={{ left: 0, opacity: 0 }} animate={{ left: "calc(100% - 8px)", opacity: [0, 1, 1, 0] }}
          transition={{ delay: 0.25 + index * 0.16, duration: 0.4, ease: "easeInOut" }} />
      )}
    </li>
  )
}

function FlowCard({ step, tables, distinct, onPick }: {
  step: MapStep; tables: MapTable[]; distinct: boolean; onPick?: (s: number, e: number) => void
}) {
  return (
    <button type="button" onClick={() => onPick?.(step.s, step.e)} disabled={!onPick}
      className="flex w-full flex-col rounded-xl border border-border bg-card p-2.5 text-left shadow-sm transition-colors hover:border-primary/50 hover:bg-primary/5 disabled:cursor-default">
      <div className="flex items-center gap-1.5">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">{step.runs}</span>
        <span className="font-mono text-[11px] font-bold text-primary">{step.title}</span>
        {step.kind === "select" && distinct && <span className="chip chip-primary text-[9px] py-0">DISTINCT</span>}
      </div>
      {step.kind === "from" ? <FlowTables tables={tables} /> : (
        <code className="mt-1.5 line-clamp-3 break-words font-mono text-[11px] text-foreground/85" title={step.text}>{step.text || "…"}</code>
      )}
      <p className="mt-1.5 line-clamp-4 text-[10px] leading-snug text-soft-foreground">{step.note}</p>
      {step.written !== step.runs && (
        <p className="mt-auto pt-1.5 text-[10px] text-muted-foreground">written {ordinal(step.written)}, runs {ordinal(step.runs)}</p>
      )}
    </button>
  )
}

/** FROM's tables top to bottom, each join on the line between two of them. */
function FlowTables({ tables }: { tables: MapTable[] }) {
  return (
    <div className="mt-1.5">
      {tables.map((t, i) => {
        const cross = !!t.join && !t.on && !t.join.startsWith("NATURAL")
        return (
          <motion.div key={`${t.name}-${t.alias}-${i}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.08 }}>
            {t.join && (
              <div className={cn("ml-3 border-l-2 py-1 pl-2.5", cross ? "border-warning/60" : "border-primary/40")} title={t.note ?? undefined}>
                <span className={cn("rounded px-1.5 py-px font-mono text-[9px] font-semibold",
                  cross ? "bg-warning/15 text-warning" : "bg-primary/10 text-primary")}>
                  {t.join === "," ? "comma (CROSS JOIN)" : t.join}
                </span>
                {t.on && <code className="mt-0.5 block truncate font-mono text-[10px] text-soft-foreground">{t.on.startsWith("USING") ? t.on : `ON ${t.on}`}</code>}
              </div>
            )}
            <div className="flex items-center gap-1 rounded-md border border-border bg-background px-1.5 py-1 font-mono text-[11px] text-foreground">
              <Table2 className="h-3 w-3 shrink-0 text-primary" />
              <span className="truncate">{t.name}</span>
              {t.alias && <span className="text-muted-foreground">{t.alias}</span>}
              {t.rows !== null && <span className="ml-auto shrink-0 text-[10px] text-muted-foreground">{t.rows.toLocaleString()}</span>}
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}

function StepCard({ step, tables, distinct, onPick }: {
  step: MapStep; tables: MapTable[]; distinct: boolean; onPick?: (s: number, e: number) => void
}) {
  const moved = step.written !== step.runs
  return (
    <>
      <span className={cn("absolute left-0 top-0.5 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold shadow-sm",
        "bg-primary text-primary-foreground ring-4 ring-background")}>{step.runs}</span>
      <button type="button" onClick={() => onPick?.(step.s, step.e)} disabled={!onPick}
        className="group w-full rounded-lg border border-border bg-card px-3 py-2 text-left transition-colors hover:border-primary/50 hover:bg-primary/5 disabled:cursor-default">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-primary">{step.title}</span>
          {step.kind === "select" && distinct && <span className="chip chip-primary text-[10px] py-0">DISTINCT</span>}
          {moved && (
            <span className="ml-auto text-[10px] text-muted-foreground" title="Where it is in your query">written {ordinal(step.written)}</span>
          )}
        </div>
        {step.kind === "from" ? <TablesFlow tables={tables} /> : (
          <code className="mt-1 block truncate font-mono text-[11px] text-foreground/85" title={step.text}>{step.text || "…"}</code>
        )}
        <p className="mt-1 text-[11px] leading-snug text-soft-foreground">{step.note}</p>
      </button>
    </>
  )
}

function TablesFlow({ tables }: { tables: MapTable[] }) {
  return (
    <ul className="mt-1.5 space-y-1.5">
      {tables.map((t, i) => (
        <motion.li key={`${t.name}-${t.alias}-${i}`} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
          className={cn(i > 0 && "pl-4")}>
          <div className="flex flex-wrap items-center gap-1.5">
            {t.join && (
              <>
                <CornerDownRight className="h-3.5 w-3.5 text-muted-foreground" />
                <span className={cn("rounded px-1.5 py-px font-mono text-[10px] font-semibold",
                  !t.on && !t.join.startsWith("NATURAL") ? "bg-warning/15 text-warning" : "bg-primary/10 text-primary")}>
                  {t.join === "," ? "comma (CROSS JOIN)" : t.join}
                </span>
              </>
            )}
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] text-foreground">
              <Table2 className="h-3 w-3 text-primary" />
              {t.name}{t.alias && <span className="text-muted-foreground">{t.alias}</span>}
              {t.rows !== null && <span className="text-[10px] text-muted-foreground">· {t.rows.toLocaleString()} rows</span>}
            </span>
            {t.on && <code className="font-mono text-[10px] text-soft-foreground truncate max-w-full" title={t.on}>{t.on.startsWith("USING") ? t.on : `ON ${t.on}`}</code>}
          </div>
          {t.note && <p className="mt-0.5 pl-5 text-[10px] text-muted-foreground">{t.note}</p>}
        </motion.li>
      ))}
    </ul>
  )
}
