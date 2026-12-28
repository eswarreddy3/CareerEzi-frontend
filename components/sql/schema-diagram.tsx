"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowLeftRight, Check, Copy, CornerDownLeft, KeyRound, Link2, Network, X } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { SqlRelationship, SqlSchema, SqlTable } from "@/lib/sql-practice"
import type { Reading } from "@/lib/sql-reader"

type Used = Pick<Reading, "tables" | "columns">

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

/** "order_items" → "order item", "categories" → "category": good enough for the sample tables. */
function one(table: string) {
  const t = table.replace(/_/g, " ")
  if (t.endsWith("ies")) return t.slice(0, -3) + "y"
  if (t.endsWith("ses")) return t.slice(0, -2)
  return t.endsWith("s") ? t.slice(0, -1) : t
}

/** The relationship in words, for the tooltip of its line. */
function sentence(r: SqlRelationship, schema: SqlSchema) {
  const col = schema.tables.find((t) => t.name === r.from_table)?.columns.find((c) => c.name === r.from_column)
  const a = one(r.from_table), b = one(r.to_table)
  if (r.from_table === r.to_table) {
    return { main: `Each ${a} can point to another ${a} through ${r.from_column}.`, back: `One ${a} can be pointed at by many.` }
  }
  return {
    main: `Each ${a} ${col?.nullable ? "may belong" : "belongs"} to one ${b}.`,
    back: `One ${b} can have many ${r.from_table.replace(/_/g, " ")}.`,
  }
}

/** A column worth showing next to the keys: the first plain one, text first. */
function plainColumn(t: SqlTable | undefined) {
  const plain = (t?.columns ?? []).filter((c) => !c.primary && !c.references)
  return plain.find((c) => /name/i.test(c.name)) ?? plain.find((c) => /char|text/i.test(c.type)) ?? plain[0]
}

/**
 * A ready query that joins the two tables of one line. `fromMany` starts at the
 * table holding the foreign key; `left` keeps rows without a match.
 */
export function joinQuery(r: SqlRelationship, schema: SqlSchema, fromMany: boolean, left: boolean) {
  const kw = left ? "LEFT JOIN" : "JOIN"
  const table = (n: string) => schema.tables.find((t) => t.name === n)
  if (r.from_table === r.to_table) {
    const t = table(r.from_table), name = plainColumn(t)?.name ?? r.to_column
    const [a, b] = fromMany ? ["child", "parent"] : ["parent", "child"]
    const on = fromMany ? `parent.${r.to_column} = child.${r.from_column}` : `child.${r.from_column} = parent.${r.to_column}`
    return `SELECT ${a}.${r.to_column}, ${a}.${name}, ${b}.${name} AS ${b}_${name}\nFROM ${r.from_table} AS ${a}\n${kw} ${r.from_table} AS ${b}\n  ON ${on};`
  }
  const [start, other] = fromMany ? [r.from_table, r.to_table] : [r.to_table, r.from_table]
  const [startCol, otherCol] = fromMany ? [r.from_column, r.to_column] : [r.to_column, r.from_column]
  const st = table(start), ot = table(other)
  const pick = [
    `${start}.${st?.columns.find((c) => c.primary)?.name ?? startCol}`,
    plainColumn(st) && `${start}.${plainColumn(st)!.name}`,
    plainColumn(ot) && `${other}.${plainColumn(ot)!.name}`,
  ].filter(Boolean)
  return `SELECT ${pick.join(", ")}\nFROM ${start}\n${kw} ${other}\n  ON ${other}.${otherCol} = ${start}.${startCol};`
}

/** What the join gives back, in words. */
function joinNote(r: SqlRelationship, schema: SqlSchema, fromMany: boolean, left: boolean) {
  if (r.from_table === r.to_table) {
    return fromMany
      ? `Each ${one(r.from_table)} next to its parent.${left ? " Ones without a parent stay, with NULL." : " Ones without a parent drop out."}`
      : `Each ${one(r.from_table)} once per child it has.${left ? " Ones with no children stay, with NULL." : " Ones with no children drop out."}`
  }
  const [start, other] = fromMany ? [r.from_table, r.to_table] : [r.to_table, r.from_table]
  const rows = schema.tables.find((t) => t.name === start)?.rows
  const how = fromMany
    ? `Each ${one(start)} meets its one ${one(other)}, so at most ${rows ?? "as many"} rows.`
    : `Each ${one(start)} repeats once for every ${one(other)} it has.`
  const keep = left
    ? `LEFT JOIN keeps every ${one(start)}; the ${other} columns are NULL where nothing matches.`
    : `JOIN keeps only the ${start} that have a matching ${one(other)}.`
  return `${how} ${keep}`
}

interface Line {
  r: SqlRelationship
  d: string
  /** where the foreign key leaves its table, and which way the line goes out from it */
  x1: number; y1: number; s1: number
  /** where it reaches the key it points at */
  x2: number; y2: number; s2: number
  mid: { x: number; y: number }
  fromLevel: number
}

function lines(schema: SqlSchema, boxes: Record<string, Placed>): Line[] {
  const out: Line[] = []
  for (const r of schema.relationships) {
    const from = boxes[r.from_table], to = boxes[r.to_table]
    if (!from || !to) continue
    const y1 = rowY(from, r.from_column), y2 = rowY(to, r.to_column)
    let x1: number, x2: number, s1: number, s2: number, c1: number, c2: number
    if (from === to) {
      x1 = x2 = from.x + BOX_W; s1 = s2 = 1; c1 = c2 = x1 + 55
    } else if (to.x < from.x) {
      x1 = from.x; x2 = to.x + BOX_W; s1 = -1; s2 = 1; c1 = c2 = (x1 + x2) / 2
    } else {
      x1 = from.x + BOX_W; x2 = to.x; s1 = 1; s2 = -1; c1 = c2 = (x1 + x2) / 2
    }
    const d = `M ${x1} ${y1} C ${c1} ${y1}, ${c2} ${y2}, ${x2} ${y2}`
    // the curve's point half way: (P0 + 3·P1 + 3·P2 + P3) / 8
    const mid = { x: (x1 + 3 * c1 + 3 * c2 + x2) / 8, y: (y1 + 3 * y1 + 3 * y2 + y2) / 8 }
    out.push({ r, d, x1, y1, s1, x2, y2, s2, mid, fromLevel: Math.round((from.x - PAD) / (BOX_W + GAP_X)) })
  }
  return out
}

/** The tables of one database as boxes, with a line for every foreign key. */
export function SchemaDiagram({ schema, onQuery, onCardChange, used }: {
  schema: SqlSchema
  /** What the query in the editor reads: outlined while nothing else is pointed at. */
  used?: Used
  /** Told when the join card opens or closes (the dialog leaves Esc to an open card). */
  onCardChange?: (open: boolean) => void
  /** Puts a query into the editor; without it the join card only copies. */
  onQuery?: (query: string) => void
}) {
  const { boxes, width, height } = useMemo(() => layout(schema), [schema])
  const all = useMemo(() => lines(schema, boxes), [schema, boxes])
  const still = useReducedMotion()
  const [focus, setFocus] = useState<string | null>(null)
  const [hoverLine, setHoverLine] = useState<number | null>(null)
  const [hoverCol, setHoverCol] = useState<{ table: string; column: string } | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const [fromMany, setFromMany] = useState(true)
  const [left, setLeft] = useState(false)
  const [copied, setCopied] = useState(false)
  const usedTables = useMemo(() => new Set(used?.tables ?? []), [used])
  const usedCols = useMemo(() => new Set(used?.columns ?? []), [used])
  /** a line is one of the query's joins when both its columns are used */
  const joined = (l: Line) => usedCols.has(`${l.r.from_table}.${l.r.from_column}`) && usedCols.has(`${l.r.to_table}.${l.r.to_column}`)
  const quiet = hoverLine === null && !hoverCol && picked === null && !focus
  const columnsCount = Math.max(...Object.values(boxes).map((b) => Math.round((b.x - PAD) / (BOX_W + GAP_X)))) + 1
  const linesStart = still ? 0 : 0.25 + columnsCount * 0.14

  const touches = (l: Line, table: string, column: string) =>
    (l.r.from_table === table && l.r.from_column === column) || (l.r.to_table === table && l.r.to_column === column)
  /** Lines a column joins through, for pointing at a column. */
  const linesOf = (table: string, column: string) => all.flatMap((l, i) => (touches(l, table, column) ? [i] : []))
  // what is lit up, most direct first: the line pointed at, the column pointed at, the line clicked
  const active: number[] | null = hoverLine !== null ? [hoverLine]
    : hoverCol ? linesOf(hoverCol.table, hoverCol.column)
    : picked !== null ? [picked] : null
  const near = (l: Line) => !!focus && (focus === l.r.from_table || focus === l.r.to_table)
  const lineOn = (l: Line, i: number) =>
    active ? active.includes(i) : focus ? near(l) : usedTables.size === 0 || joined(l)
  const flowing = (l: Line, i: number) => (active ? active.includes(i) : near(l))
  const tableOn = (name: string) => {
    if (active) return active.some((i) => all[i].r.from_table === name || all[i].r.to_table === name)
    return !focus || focus === name ||
      schema.relationships.some((r) => (r.from_table === focus && r.to_table === name) || (r.to_table === focus && r.from_table === name))
  }
  const columnHot = (table: string, column: string) =>
    (hoverCol?.table === table && hoverCol.column === column) || !!active?.some((i) => touches(all[i], table, column))
  const tip = hoverLine !== null && hoverLine !== picked ? all[hoverLine] : null
  const card = picked !== null ? all[picked] : null
  const query = card ? joinQuery(card.r, schema, fromMany, left) : ""

  // Esc closes the card first; the dialog around it is told a card is open and stays
  useEffect(() => {
    onCardChange?.(picked !== null)
    if (picked === null) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setPicked(null) }
    // bubbling, so the dialog's own Esc check (capture) still sees the card as open
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [picked, onCardChange])

  const pick = (i: number) => {
    setPicked((p) => (p === i ? null : i))
    setFromMany(true); setLeft(false); setCopied(false)
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(query); setCopied(true); setTimeout(() => setCopied(false), 1500) }
    catch { toast.error("Could not copy. Select the query and copy it instead.") }
  }
  // the card opens below the line, or above it near the bottom, and never past the sides
  const CARD_W = 340
  const cardLeft = card ? Math.min(Math.max(card.mid.x - CARD_W / 2, 8), Math.max(8, width - CARD_W - 8)) : 0
  const cardUp = card ? card.mid.y > height - 250 : false

  return (
    <div className="overflow-auto rounded-xl border border-border bg-secondary/20">
      <div className="relative" style={{ width, height }}>
        <svg width={width} height={height} className="block" role="img" aria-label={`Tables of the ${schema.label} database and how they link`}
          onClick={(e) => { if (e.target === e.currentTarget) setPicked(null) }}>
          {all.map((l, i) => {
            const on = lineOn(l, i)
            const flow = flowing(l, i) && !still
            const delay = linesStart + l.fromLevel * 0.12 + i * 0.03
            return (
              <g key={i} className={cn("transition-opacity duration-200", on ? "opacity-100" : "opacity-15")}>
                <motion.path d={l.d} fill="none" className="stroke-primary"
                  strokeWidth={picked === i ? 3 : flowing(l, i) || (quiet && joined(l)) ? 2.4 : 1.5}
                  initial={still ? false : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ pathLength: { delay, duration: 0.7, ease: "easeInOut" }, opacity: { delay, duration: 0.1 } }} />
                {flow && (
                  <path d={l.d} fill="none" className="stroke-primary-foreground/90 sql-flow" strokeWidth={1.6}
                    strokeDasharray="3 9" strokeLinecap="round" />
                )}
                <motion.g initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: delay + 0.6, duration: 0.25 }}
                  className="stroke-primary" strokeWidth={flowing(l, i) ? 2 : 1.4} fill="none">
                  {/* many: a fork where the foreign key leaves */}
                  <path d={`M ${l.x1 + l.s1 * 11} ${l.y1} L ${l.x1} ${l.y1 - 5} M ${l.x1 + l.s1 * 11} ${l.y1} L ${l.x1} ${l.y1} M ${l.x1 + l.s1 * 11} ${l.y1} L ${l.x1} ${l.y1 + 5}`} />
                  {/* one: a bar at the key it points at */}
                  <path d={`M ${l.x2 + l.s2 * 7} ${l.y2 - 5} L ${l.x2 + l.s2 * 7} ${l.y2 + 5}`} />
                </motion.g>
                {/* a wide, invisible line that is easy to point at */}
                <path d={l.d} fill="none" stroke="transparent" strokeWidth={14} className="cursor-pointer outline-none"
                  tabIndex={0} role="button" aria-pressed={picked === i}
                  aria-label={`Join ${l.r.from_table}.${l.r.from_column} to ${l.r.to_table}.${l.r.to_column}`}
                  onMouseEnter={() => setHoverLine(i)} onMouseLeave={() => setHoverLine(null)}
                  onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setHoverLine(i) }} onBlur={() => setHoverLine(null)}
                  onClick={() => pick(i)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(i) } }} />
              </g>
            )
          })}
          {Object.values(boxes).map((p, n) => {
            const level = Math.round((p.x - PAD) / (BOX_W + GAP_X))
            const on = tableOn(p.table.name) && (!quiet || usedTables.size === 0 || usedTables.has(p.table.name))
            const mine = quiet && usedTables.has(p.table.name)
            return (
              <motion.g key={p.table.name}
                initial={still ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + level * 0.14 + n * 0.02, type: "spring", stiffness: 260, damping: 24 }}>
                <foreignObject x={p.x} y={p.y} width={BOX_W} height={p.h}
                  onMouseEnter={() => setFocus(p.table.name)} onMouseLeave={() => setFocus(null)}>
                  <div className={cn("h-full rounded-lg border bg-card overflow-hidden transition-all duration-200",
                    focus === p.table.name ? "border-primary shadow-lg shadow-primary/20"
                      : mine ? "border-primary/70 ring-2 ring-primary/25" : "border-border shadow-sm",
                    on ? "opacity-100" : "opacity-40")}>
                    <div className="flex items-center justify-between px-2.5 bg-primary/10 border-b border-border" style={{ height: HEAD_H }}>
                      <span className="flex items-center gap-1.5 text-xs font-bold text-foreground font-mono">
                        {usedTables.has(p.table.name) && <span className="h-1.5 w-1.5 rounded-full bg-primary" title="Your query uses this table" />}
                        {p.table.name}
                      </span>
                      <span className="text-[10px] text-muted-foreground">{p.table.rows} rows</span>
                    </div>
                    {p.table.columns.map((c) => {
                      const hot = columnHot(p.table.name, c.name) || (quiet && usedCols.has(`${p.table.name}.${c.name}`))
                      const joins = linesOf(p.table.name, c.name)
                      const partners = joins.map((i) => {
                        const r = all[i].r
                        return r.from_table === p.table.name && r.from_column === c.name ? `${r.to_table}.${r.to_column}` : `${r.from_table}.${r.from_column}`
                      })
                      return (
                        <div key={c.name} className={cn("flex items-center gap-1.5 px-2.5 text-[11px] font-mono transition-colors",
                          joins.length > 0 && "cursor-pointer", hot && "bg-primary/15")} style={{ height: ROW_H }}
                          title={partners.length ? `Joins to ${partners.join(", ")}` : undefined}
                          onMouseEnter={joins.length ? () => setHoverCol({ table: p.table.name, column: c.name }) : undefined}
                          onMouseLeave={joins.length ? () => setHoverCol(null) : undefined}
                          onClick={joins.length === 1 ? () => pick(joins[0]) : undefined}>
                          {c.primary ? <KeyRound className="h-3 w-3 text-warning shrink-0" aria-label="primary key" />
                            : c.references ? <Link2 className="h-3 w-3 text-primary shrink-0" aria-label="foreign key" />
                            : <span className="w-3 shrink-0" />}
                          <span className={cn("truncate", c.primary ? "font-bold text-foreground" : "text-foreground/85")}>{c.name}</span>
                          <span className="ml-auto text-muted-foreground truncate">{c.type}</span>
                        </div>
                      )
                    })}
                  </div>
                </foreignObject>
              </motion.g>
            )
          })}
        </svg>
        <AnimatePresence>
          {tip && (
            <motion.div key={hoverLine} role="tooltip"
              initial={{ opacity: 0, y: 4, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+10px)] w-60 rounded-lg border border-border bg-popover px-3 py-2 shadow-xl"
              style={{ left: tip.mid.x, top: tip.mid.y }}>
              <p className="text-xs font-semibold text-foreground">{sentence(tip.r, schema).main}</p>
              <p className="text-[11px] text-soft-foreground mt-0.5">{sentence(tip.r, schema).back}</p>
              <p className="text-[10px] font-mono text-muted-foreground mt-1.5">{tip.r.from_table}.{tip.r.from_column} → {tip.r.to_table}.{tip.r.to_column}</p>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {card && (
            <motion.div key={picked} role="dialog" aria-label="Join these tables"
              initial={{ opacity: 0, y: cardUp ? 6 : -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              className={cn("absolute z-20 rounded-xl border border-primary/40 bg-popover p-3 shadow-2xl", cardUp && "-translate-y-full")}
              style={{ left: cardLeft, top: cardUp ? card.mid.y - 14 : card.mid.y + 14, width: CARD_W }}>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-foreground">{sentence(card.r, schema).main}</p>
                  <p className="text-[10px] font-mono text-muted-foreground mt-0.5 truncate">
                    {card.r.from_table}.{card.r.from_column} → {card.r.to_table}.{card.r.to_column}
                  </p>
                </div>
                <button type="button" onClick={() => setPicked(null)} aria-label="Close"
                  className="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-2.5 flex items-center gap-1.5">
                <div className="inline-flex rounded-md border border-border p-0.5" role="group" aria-label="Kind of join">
                  {([false, true] as const).map((v) => (
                    <button key={String(v)} type="button" onClick={() => setLeft(v)} aria-pressed={left === v}
                      className={cn("rounded px-2 py-0.5 text-[11px] font-mono font-semibold transition-colors",
                        left === v ? "bg-primary text-primary-foreground" : "text-soft-foreground hover:text-foreground")}>
                      {v ? "LEFT JOIN" : "JOIN"}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => setFromMany((f) => !f)}
                  className="ml-auto inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-soft-foreground hover:text-foreground hover:border-primary/50"
                  title="Start from the other table">
                  <ArrowLeftRight className="h-3 w-3" />
                  from {card.r.from_table === card.r.to_table ? (fromMany ? "child" : "parent") : fromMany ? card.r.from_table : card.r.to_table}
                </button>
              </div>
              <motion.pre key={query} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}
                className="mt-2 brand-code rounded-lg px-3 py-2 text-[11px] leading-relaxed font-mono whitespace-pre-wrap break-words select-all">
                {query}
              </motion.pre>
              <p className="mt-2 text-[11px] text-soft-foreground leading-snug">{joinNote(card.r, schema, fromMany, left)}</p>
              <div className="mt-2.5 flex justify-end gap-1.5">
                <Button type="button" size="sm" variant="outline" className="h-7 gap-1.5 text-xs" onClick={copy}>
                  {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "Copied" : "Copy"}
                </Button>
                {onQuery && (
                  <Button type="button" size="sm" className="h-7 gap-1.5 text-xs" onClick={() => { onQuery(query); setPicked(null) }}>
                    <CornerDownLeft className="h-3.5 w-3.5" /> Insert into editor
                  </Button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export function SchemaDiagramButton({ schema, className, onQuery, used }: {
  schema: SqlSchema | undefined
  used?: Used
  className?: string
  onQuery?: (query: string) => void
}) {
  const [open, setOpen] = useState(false)
  const cardOpen = useRef(false)
  if (!schema) return null
  return (
    <>
      <Button variant="outline" size="sm" className={cn("h-7 gap-1.5 text-xs", className)} onClick={() => setOpen(true)}>
        <Network className="h-3.5 w-3.5" /> Diagram
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[min(97vw,1440px)] sm:max-w-[min(97vw,1440px)] max-h-[92vh] flex flex-col"
          // no line gets focus (and its tooltip) on opening, and Esc on an open join card closes only the card
          onOpenAutoFocus={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => { if (cardOpen.current) e.preventDefault() }}>
          <DialogHeader>
            <DialogTitle>{schema.label} database</DialogTitle>
            <DialogDescription>
              Each line joins a foreign key (<Link2 className="inline h-3 w-3 text-primary" />) to the primary key
              (<KeyRound className="inline h-3 w-3 text-warning" />) it points at: the fork is the &ldquo;many&rdquo; side, the bar the &ldquo;one&rdquo;.
              Point at a table, a key or a line to see how they link; click a line for a ready JOIN.
              {used && used.tables.length > 0 && " Tables your query uses are outlined."}
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 overflow-auto">
            <SchemaDiagram schema={schema} used={used} onCardChange={(o) => { cardOpen.current = o }} onQuery={onQuery && ((q) => {
              setOpen(false)
              // after the dialog has handed focus back, so the editor keeps it
              setTimeout(() => onQuery(q), 50)
            })} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
