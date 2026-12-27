"use client"

import { useMemo, useState } from "react"
import { KeyRound, Link2, Network } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { SqlSchema, SqlTable } from "@/lib/sql-practice"

const BOX_W = 230
const HEAD_H = 30
const ROW_H = 21
const GAP_X = 90
const GAP_Y = 28
const PAD = 24

interface Placed { table: SqlTable; x: number; y: number; h: number }

/** Tables in columns: a table sits right of every table it points at, so lines run right to left. */
function layout(schema: SqlSchema): { boxes: Record<string, Placed>; width: number; height: number } {
  const refs: Record<string, Set<string>> = {}
  for (const t of schema.tables) refs[t.name] = new Set()
  for (const r of schema.relationships) if (r.from_table !== r.to_table) refs[r.from_table]?.add(r.to_table)
  const level: Record<string, number> = {}
  const depth = (name: string, seen: Set<string>): number => {
    if (level[name] !== undefined) return level[name]
    if (seen.has(name)) return 0
    seen.add(name)
    const d = Math.max(-1, ...[...(refs[name] ?? [])].map((n) => depth(n, seen))) + 1
    level[name] = d
    return d
  }
  for (const t of schema.tables) depth(t.name, new Set())
  const columns: SqlTable[][] = []
  for (const t of schema.tables) (columns[level[t.name]] ??= []).push(t)
  const boxes: Record<string, Placed> = {}
  let height = 0
  columns.forEach((col, ci) => {
    let y = PAD
    for (const t of col) {
      const h = HEAD_H + t.columns.length * ROW_H + 6
      boxes[t.name] = { table: t, x: PAD + ci * (BOX_W + GAP_X), y, h }
      y += h + GAP_Y
    }
    height = Math.max(height, y)
  })
  return { boxes, width: PAD * 2 + columns.length * BOX_W + (columns.length - 1) * GAP_X, height: height + PAD - GAP_Y }
}

function rowY(p: Placed, column: string) {
  const i = Math.max(0, p.table.columns.findIndex((c) => c.name === column))
  return p.y + HEAD_H + i * ROW_H + ROW_H / 2
}

/** The tables of one database as boxes, with a line for every foreign key. */
export function SchemaDiagram({ schema }: { schema: SqlSchema }) {
  const { boxes, width, height } = useMemo(() => layout(schema), [schema])
  const [focus, setFocus] = useState<string | null>(null)
  const lit = (a: string, b: string) => !focus || focus === a || focus === b

  return (
    <div className="overflow-auto rounded-xl border border-border bg-secondary/20">
      <svg width={width} height={height} className="block" role="img" aria-label={`Tables of the ${schema.label} database and how they link`}>
        {schema.relationships.map((r, i) => {
          const from = boxes[r.from_table], to = boxes[r.to_table]
          if (!from || !to) return null
          const y1 = rowY(from, r.from_column), y2 = rowY(to, r.to_column)
          let d: string
          if (from === to) {
            const x = from.x + BOX_W
            d = `M ${x} ${y1} C ${x + 50} ${y1}, ${x + 50} ${y2}, ${x} ${y2}`
          } else if (to.x < from.x) {
            const x1 = from.x, x2 = to.x + BOX_W, mid = (x1 + x2) / 2
            d = `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`
          } else {
            const x1 = from.x + BOX_W, x2 = to.x, mid = (x1 + x2) / 2
            d = `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`
          }
          const on = lit(r.from_table, r.to_table)
          return (
            <g key={i} className={cn("transition-opacity", on ? "opacity-100" : "opacity-15")}>
              <path d={d} fill="none" className="stroke-primary" strokeWidth={on && focus ? 2.2 : 1.5} />
              <circle cx={from === to ? from.x + BOX_W : to.x < from.x ? from.x : from.x + BOX_W} cy={y1} r={3} className="fill-primary" />
              <title>{`${r.from_table}.${r.from_column} → ${r.to_table}.${r.to_column}`}</title>
            </g>
          )
        })}
        {Object.values(boxes).map((p) => {
          const on = !focus || focus === p.table.name ||
            schema.relationships.some((r) => (r.from_table === focus && r.to_table === p.table.name) || (r.to_table === focus && r.from_table === p.table.name))
          return (
            <foreignObject key={p.table.name} x={p.x} y={p.y} width={BOX_W} height={p.h}
              onMouseEnter={() => setFocus(p.table.name)} onMouseLeave={() => setFocus(null)}>
              <div className={cn("h-full rounded-lg border bg-card shadow-sm overflow-hidden transition-opacity",
                focus === p.table.name ? "border-primary" : "border-border", on ? "opacity-100" : "opacity-40")}>
                <div className="flex items-center justify-between px-2.5 bg-primary/10 border-b border-border" style={{ height: HEAD_H }}>
                  <span className="text-xs font-bold text-foreground font-mono">{p.table.name}</span>
                  <span className="text-[10px] text-muted-foreground">{p.table.rows} rows</span>
                </div>
                {p.table.columns.map((c) => (
                  <div key={c.name} className="flex items-center gap-1.5 px-2.5 text-[11px] font-mono" style={{ height: ROW_H }}>
                    {c.primary ? <KeyRound className="h-3 w-3 text-warning shrink-0" aria-label="primary key" />
                      : c.references ? <Link2 className="h-3 w-3 text-primary shrink-0" aria-label="foreign key" />
                      : <span className="w-3 shrink-0" />}
                    <span className={cn("truncate", c.primary ? "font-bold text-foreground" : "text-foreground/85")}>{c.name}</span>
                    <span className="ml-auto text-muted-foreground truncate">{c.type}</span>
                  </div>
                ))}
              </div>
            </foreignObject>
          )
        })}
      </svg>
    </div>
  )
}

export function SchemaDiagramButton({ schema, className }: { schema: SqlSchema | undefined; className?: string }) {
  const [open, setOpen] = useState(false)
  if (!schema) return null
  return (
    <>
      <Button variant="outline" size="sm" className={cn("h-7 gap-1.5 text-xs", className)} onClick={() => setOpen(true)}>
        <Network className="h-3.5 w-3.5" /> Diagram
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[min(97vw,1440px)] sm:max-w-[min(97vw,1440px)] max-h-[92vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{schema.label} database</DialogTitle>
            <DialogDescription>
              Each line joins a foreign key (<Link2 className="inline h-3 w-3 text-primary" />) to the primary key
              (<KeyRound className="inline h-3 w-3 text-warning" />) it points at. Point at a table to see only its links.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 overflow-auto"><SchemaDiagram schema={schema} /></div>
        </DialogContent>
      </Dialog>
    </>
  )
}
