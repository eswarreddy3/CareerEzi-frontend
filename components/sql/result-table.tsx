"use client"

import { useRef, useState } from "react"
import { PaginationBar } from "@/components/pagination-bar"
import { cn } from "@/lib/utils"
import { cellText, type ResultColumn, type SqlResult } from "@/lib/sql-practice"

const PAGE_SIZE = 50

/** The line above a result: how many rows, whether they were cut, and the time taken. */
export function ResultSummary({ result }: { result: SqlResult }) {
  const n = result.rows.length
  return (
    <p className="text-[11px] text-muted-foreground">
      {result.truncated
        ? `Showing the first ${n.toLocaleString()} rows. Use WHERE or LIMIT to narrow it down.`
        : `${n.toLocaleString()} row${n !== 1 ? "s" : ""}`}
      {result.elapsed_ms !== undefined ? ` · ${result.elapsed_ms} ms` : ""}
    </p>
  )
}

/** A query result as a grid: NULL in grey, numbers to the right, the header stays on top.
 *  Over 50 rows it is paged here in the browser: the rows are already loaded, so no query runs again. */
export function ResultTable({ columns, rows, className, empty = "No rows" }: {
  columns: ResultColumn[]
  rows: unknown[][]
  className?: string
  empty?: string
}) {
  const [page, setPage] = useState(1)
  const [shownRows, setShownRows] = useState(rows)
  const top = useRef<HTMLDivElement>(null)
  const grid = useRef<HTMLDivElement>(null)
  // A new result starts at page 1 again.
  if (shownRows !== rows) { setShownRows(rows); setPage(1) }

  if (!columns.length) return null
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const start = (Math.min(page, pages) - 1) * PAGE_SIZE
  const goTo = (p: number) => {
    setPage(p)
    if (grid.current) grid.current.scrollTop = 0
    top.current?.scrollIntoView({ block: "nearest" })
  }

  const table = (
    <div ref={grid} className={cn("overflow-auto rounded-lg border border-border", className)}>
      <table className="w-full text-xs font-mono border-collapse">
        <thead className="sticky top-0 bg-secondary z-10">
          <tr>
            <th className="px-2 py-1.5 text-right text-muted-foreground font-medium border-b border-border w-10">#</th>
            {columns.map((c, i) => (
              <th key={i} title={c.name} className={cn("px-3 py-1.5 font-semibold text-foreground border-b border-border whitespace-nowrap max-w-[14rem] truncate",
                c.numeric ? "text-right" : "text-left")}>{c.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={columns.length + 1} className="px-3 py-6 text-center text-muted-foreground font-sans">{empty}</td></tr>
          ) : rows.slice(start, start + PAGE_SIZE).map((r, i) => (
            <tr key={start + i} className="odd:bg-background even:bg-secondary/30 hover:bg-primary/5">
              <td className="px-2 py-1 text-right text-muted-foreground border-b border-border/50">{start + i + 1}</td>
              {r.map((v, j) => (
                <td key={j} className={cn("px-3 py-1 border-b border-border/50 whitespace-nowrap max-w-[28rem] truncate",
                  columns[j]?.numeric && "text-right tabular-nums",
                  v === null ? "text-muted-foreground italic" : "text-foreground/90")}
                  title={cellText(v)}>{cellText(v)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
  if (pages === 1) return table
  return (
    <div>
      <div ref={top} />
      {table}
      <PaginationBar page={page} pages={pages} total={rows.length} pageSize={PAGE_SIZE} onPageChange={goTo}
        itemLabel="rows" className="sticky -bottom-3 z-10 bg-background py-2 text-xs sm:flex-wrap" />
    </div>
  )
}
