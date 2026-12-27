"use client"

import { cn } from "@/lib/utils"
import { cellText, type ResultColumn } from "@/lib/sql-practice"

/** A query result as a grid: NULL in grey, numbers to the right, the header stays on top. */
export function ResultTable({ columns, rows, className, empty = "No rows" }: {
  columns: ResultColumn[]
  rows: unknown[][]
  className?: string
  empty?: string
}) {
  if (!columns.length) return null
  return (
    <div className={cn("overflow-auto rounded-lg border border-border", className)}>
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
          ) : rows.map((r, i) => (
            <tr key={i} className="odd:bg-background even:bg-secondary/30 hover:bg-primary/5">
              <td className="px-2 py-1 text-right text-muted-foreground border-b border-border/50">{i + 1}</td>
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
}
