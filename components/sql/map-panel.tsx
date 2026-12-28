"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import type { ImperativePanelHandle } from "react-resizable-panels"
import { ChevronDown, ChevronUp, PanelRightClose, Route } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * The block that holds the query map, next to the output. It can be hidden:
 * side by side it folds into a thin strip at the right, stacked (phones) into
 * its header bar.
 */
export function MapPanel({ collapsed, onToggle, stacked, children, className }: {
  collapsed: boolean
  onToggle: () => void
  /** on phones the blocks are stacked, so it folds up instead of to the side */
  stacked?: boolean
  children: ReactNode
  className?: string
}) {
  if (collapsed && !stacked) {
    return (
      <button type="button" onClick={onToggle} title="Show the query map" aria-label="Show the query map" aria-expanded={false}
        className="flex h-full w-full flex-col items-center gap-2 border-l border-border bg-card py-3 text-muted-foreground hover:bg-primary/5 hover:text-primary">
        <Route className="h-4 w-4 shrink-0" />
        <span className="text-[11px] font-semibold [writing-mode:vertical-rl]">Query map</span>
      </button>
    )
  }
  return (
    <section className={cn("flex h-full min-h-0 flex-col", !stacked && "border-l border-border", className)} aria-label="Query map">
      <div className="flex h-9 shrink-0 items-center gap-1.5 border-b border-border px-3">
        <Route className="h-3.5 w-3.5 text-primary" />
        <span className="flex-1 text-xs font-semibold text-foreground">Query map</span>
        <button type="button" onClick={onToggle} aria-expanded={!collapsed}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-soft-foreground hover:bg-secondary hover:text-foreground"
          title={collapsed ? "Show the query map" : "Hide the query map"}
          aria-label={collapsed ? "Show the query map" : "Hide the query map"}>
          {stacked
            ? collapsed ? <>Show <ChevronDown className="h-3.5 w-3.5" /></> : <>Hide <ChevronUp className="h-3.5 w-3.5" /></>
            : <>Hide <PanelRightClose className="h-3.5 w-3.5" /></>}
        </button>
      </div>
      {!collapsed && <div className="min-h-0 flex-1 overflow-auto p-3">{children}</div>}
    </section>
  )
}


const HIDDEN_KEY = "careerezi-sql-map-hidden"

/**
 * Whether the map is hidden, kept between visits. `ref`, `onCollapse` and
 * `onExpand` go on its react-resizable-panels Panel (when there is one).
 */
export function useMapPanel() {
  const ref = useRef<ImperativePanelHandle>(null)
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => { if (localStorage.getItem(HIDDEN_KEY) === "1") setCollapsed(true) }, [])
  // the panel follows the saved choice, also when it is drawn later (the question page waits for the question)
  useEffect(() => {
    const p = ref.current
    if (!p) return
    if (collapsed && !p.isCollapsed()) p.collapse()
    if (!collapsed && p.isCollapsed()) p.expand()
  })
  const remember = (c: boolean) => { setCollapsed(c); localStorage.setItem(HIDDEN_KEY, c ? "1" : "0") }
  return { ref, collapsed, toggle: () => remember(!collapsed), onCollapse: () => remember(true), onExpand: () => remember(false) }
}
