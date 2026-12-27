"use client"

import { useState } from "react"
import { ChevronRight, KeyRound, Link2, Table2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SqlSchema } from "@/lib/sql-practice"
import { SchemaDiagramButton } from "@/components/sql/schema-diagram"

/** The tables of a database, each opening to its columns. Clicking a name puts it into the editor. */
export function SchemaPanel({ schema, onInsert, onQuery, className }: {
  schema: SqlSchema | undefined
  onInsert?: (text: string) => void
  /** A whole query from the diagram's join card. */
  onQuery?: (query: string) => void
  className?: string
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({})
  if (!schema) return <div className={cn("p-4 text-xs text-muted-foreground", className)}>Loading tables…</div>
  return (
    <div className={cn("flex flex-col min-h-0", className)}>
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-border shrink-0">
        <div className="min-w-0">
          <p className="text-xs font-bold text-foreground truncate">{schema.label}</p>
          <p className="text-[11px] text-muted-foreground">{schema.tables.length} tables</p>
        </div>
        <SchemaDiagramButton schema={schema} onQuery={onQuery} />
      </div>
      <div className="flex-1 overflow-y-auto py-1">
        {schema.tables.map((t) => (
          <div key={t.name}>
            <div className="flex items-center group">
              <button type="button" onClick={() => setOpen((o) => ({ ...o, [t.name]: !o[t.name] }))}
                className="flex items-center gap-1.5 flex-1 min-w-0 px-2 py-1.5 text-left hover:bg-secondary/60"
                aria-expanded={!!open[t.name]}>
                <ChevronRight className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform shrink-0", open[t.name] && "rotate-90")} />
                <Table2 className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="text-xs font-mono font-semibold text-foreground truncate">{t.name}</span>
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
                {t.columns.map((c) => (
                  <li key={c.name}>
                    <button type="button" disabled={!onInsert} onClick={() => onInsert?.(c.name)}
                      className="w-full flex items-center gap-1.5 pl-9 pr-2 py-0.5 text-left hover:bg-secondary/60 disabled:cursor-default"
                      title={c.references ? `→ ${c.references.table}.${c.references.column}` : c.nullable ? "can be NULL" : undefined}>
                      {c.primary ? <KeyRound className="h-3 w-3 text-warning shrink-0" aria-label="primary key" />
                        : c.references ? <Link2 className="h-3 w-3 text-primary shrink-0" aria-label="foreign key" />
                        : <span className="w-3 shrink-0" />}
                      <span className="text-[11px] font-mono text-foreground/90 truncate">{c.name}</span>
                      <span className="ml-auto text-[10px] font-mono text-muted-foreground truncate">{c.type}</span>
                    </button>
                    {c.references && (
                      <p className="pl-[3.25rem] pr-2 text-[10px] text-muted-foreground font-mono truncate">→ {c.references.table}.{c.references.column}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
