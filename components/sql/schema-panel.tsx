"use client"

import { useMemo, useState } from "react"
import { motion } from "framer-motion"
import { ChevronRight, KeyRound, Link2, Table2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SqlSchema } from "@/lib/sql-practice"
import type { Reading } from "@/lib/sql-reader"
import { SchemaDiagramButton } from "@/components/sql/schema-diagram"

/** The tables of a database, each opening to its columns. Clicking a name puts it into the editor. */
export function SchemaPanel({ schema, onInsert, onQuery, used, className }: {
  schema: SqlSchema | undefined
  onInsert?: (text: string) => void
  /** A whole query from the diagram's join card. */
  onQuery?: (query: string) => void
  /** What the query in the editor reads: those tables and columns light up. */
  used?: Pick<Reading, "tables" | "columns">
  className?: string
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const usedTables = useMemo(() => new Set(used?.tables ?? []), [used])
  const usedCols = useMemo(() => new Set(used?.columns ?? []), [used])
  if (!schema) return <div className={cn("p-4 text-xs text-muted-foreground", className)}>Loading tables…</div>
  return (
    <div className={cn("flex flex-col min-h-0", className)}>
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-border shrink-0">
        <div className="min-w-0">
          <p className="text-xs font-bold text-foreground truncate">{schema.label}</p>
          <p className="text-[11px] text-muted-foreground">
            {schema.tables.length} tables{usedTables.size > 0 && <span className="text-primary"> · {usedTables.size} in your query</span>}
          </p>
        </div>
        <SchemaDiagramButton schema={schema} onQuery={onQuery} used={used} />
      </div>
      <div className="flex-1 overflow-y-auto py-1">
        {schema.tables.map((t) => {
          const inQuery = usedTables.has(t.name)
          const colCount = t.columns.filter((c) => usedCols.has(`${t.name}.${c.name}`)).length
          return (
          <div key={t.name} className={cn("transition-colors duration-300", inQuery && "bg-primary/5")}>
            <div className="flex items-center group">
              <button type="button" onClick={() => setOpen((o) => ({ ...o, [t.name]: !o[t.name] }))}
                className="flex items-center gap-1.5 flex-1 min-w-0 px-2 py-1.5 text-left hover:bg-secondary/60"
                aria-expanded={!!open[t.name]}>
                <ChevronRight className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform shrink-0", open[t.name] && "rotate-90")} />
                <Table2 className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className={cn("text-xs font-mono font-semibold truncate transition-colors", inQuery ? "text-primary" : "text-foreground")}>{t.name}</span>
                {inQuery && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 22 }}
                    className="shrink-0 rounded-full bg-primary/15 px-1.5 text-[9px] font-semibold text-primary"
                    title={`Your query uses ${colCount} of its columns`}>
                    {colCount > 0 ? colCount : "in query"}
                  </motion.span>
                )}
                <span className="ml-auto text-[10px] text-muted-foreground pr-1">{t.rows}</span>
              </button>
              {onInsert && (
                <button type="button" onClick={() => onInsert(t.name)} title={`Put ${t.name} in the editor`}
                  className="px-2 text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-primary">
                  insert
                </button>
              )}
            </div>
            {open[t.name] && (
              <ul className="pb-1">
                {t.columns.map((c) => {
                  const hot = usedCols.has(`${t.name}.${c.name}`)
                  return (
                  <li key={c.name}>
                    <button type="button" disabled={!onInsert} onClick={() => onInsert?.(c.name)}
                      className={cn("w-full flex items-center gap-1.5 pl-9 pr-2 py-0.5 text-left hover:bg-secondary/60 disabled:cursor-default transition-colors",
                        hot && "bg-primary/10")}
                      title={c.references ? `→ ${c.references.table}.${c.references.column}` : c.nullable ? "can be NULL" : undefined}>
                      {c.primary ? <KeyRound className="h-3 w-3 text-warning shrink-0" aria-label="primary key" />
                        : c.references ? <Link2 className="h-3 w-3 text-primary shrink-0" aria-label="foreign key" />
                        : <span className="w-3 shrink-0" />}
                      <span className={cn("text-[11px] font-mono truncate", hot ? "text-primary font-semibold" : "text-foreground/90")}>{c.name}</span>
                      <span className="ml-auto text-[10px] font-mono text-muted-foreground truncate">{c.type}</span>
                    </button>
                    {c.references && (
                      <p className="pl-[3.25rem] pr-2 text-[10px] text-muted-foreground font-mono truncate">→ {c.references.table}.{c.references.column}</p>
                    )}
                  </li>
                  )
                })}
              </ul>
            )}
          </div>
          )
        })}
      </div>
    </div>
  )
}
