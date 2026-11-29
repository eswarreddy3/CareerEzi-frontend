"use client"

// Splits a resume template into fixed A4 pages.
//
// Every template renders ONE tall sheet (794px wide). On its own that sheet just
// grows when content is added, so the preview shows one ever-longer page and the
// printed PDF cuts lines in half at the page edge with no margin on page 2.
//
// <PagedResume> measures the rendered sheet and, for each A4 boundary, pushes any
// block that would cross it (or sit in the bottom/top page margin) down to the
// top of the next page. Pages are a fixed size (PAGE_H) with fixed margins
// (PAGE_MARGIN_BOTTOM / PAGE_MARGIN_TOP), and the sheet is stretched to a whole
// number of pages so sidebars and backgrounds fill the last one. The same code
// runs for the on-screen preview and for the hidden print copy, so what you see
// is what "Save as PDF" writes (the print stylesheet uses @page margin 0).
//
// The templates themselves are untouched: blocks are found from the DOM. A
// "block" is an element with no block-level children (a line, a heading, a
// bullet), or a short side-by-side row (title + dates) which moves as a unit.
// A section heading moves with the first entry under it.

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

export const PAGE_W = 794
/** A4 at 96dpi is 1122.52px. */
export const PAGE_H = 1122.5
/** Space kept empty at the top of pages 2+ and at the bottom of every page. */
export const PAGE_MARGIN_TOP = 40
export const PAGE_MARGIN_BOTTOM = 36

/** The hidden print copy (#resume-print-area). Not display:none — it must be laid
 *  out to be measured — so it sits off-canvas; the print stylesheet brings it back. */
export const PRINT_AREA_STYLE: CSSProperties = {
  position: "fixed", left: -10000, top: 0, width: PAGE_W, visibility: "hidden", pointerEvents: "none",
}

const CONTENT_H = PAGE_H - PAGE_MARGIN_TOP - PAGE_MARGIN_BOTTOM
const MAX_PAGES = 20

type Saved = { prev: string; set: string }
type Changes = Map<HTMLElement, { marginTop?: Saved; minHeight?: Saved }>

const BLOCK = new Set(["block", "flex", "grid", "list-item", "table", "flow-root"])

function isRow(cs: CSSStyleDeclaration) {
  if (cs.display === "grid" || cs.display === "table") return true
  return cs.display === "flex" && !cs.flexDirection.startsWith("column")
}

function inFlow(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false
  const cs = getComputedStyle(el)
  return BLOCK.has(cs.display) && cs.position !== "absolute" && cs.position !== "fixed" && cs.float === "none"
}

function hasBlockChildren(el: HTMLElement) {
  for (const c of el.children) if (inFlow(c)) return true
  return false
}

/** Undo everything the last run changed (only where React hasn't since rewritten it). */
function restore(changes: Changes) {
  for (const [el, c] of changes) {
    if (c.marginTop && el.style.marginTop === c.marginTop.set) el.style.marginTop = c.marginTop.prev
    if (c.marginTop) el.removeAttribute("data-page-start")
    if (c.minHeight && el.style.minHeight === c.minHeight.set) el.style.minHeight = c.minHeight.prev
  }
  changes.clear()
}

function setStyle(changes: Changes, el: HTMLElement, prop: "marginTop" | "minHeight", value: string) {
  const c = changes.get(el) ?? {}
  if (!c[prop]) c[prop] = { prev: el.style[prop], set: "" }
  el.style[prop] = value
  c[prop]!.set = el.style[prop]
  changes.set(el, c)
}

/** Lay `sheet` out on A4 pages; returns the page count. */
function paginate(sheet: HTMLElement, changes: Changes): number {
  restore(changes)
  const rect = sheet.getBoundingClientRect()
  const scale = rect.width / PAGE_W || 1   // the preview is zoomed / scaled
  const pos = (el: Element) => {
    const top0 = sheet.getBoundingClientRect().top
    const r = el.getBoundingClientRect()
    return { top: (r.top - top0) / scale, bottom: (r.bottom - top0) / scale, height: r.height / scale }
  }

  // The blocks, in document order.
  const blocks: HTMLElement[] = []
  const collect = (el: HTMLElement) => {
    for (const c of el.children) {
      if (!inFlow(c)) continue
      const short = pos(c).height < PAGE_H * 0.35
      if (!hasBlockChildren(c) || (isRow(getComputedStyle(c)) && short)) blocks.push(c)
      else collect(c)
    }
  }
  collect(sheet)
  if (!blocks.length) return 1

  /** A one-line block with bold text: a section heading or an entry title row. */
  const isTitle = (el: Element): boolean => {
    if (!inFlow(el) || pos(el).height >= 40) return false
    if (hasBlockChildren(el) && !isRow(getComputedStyle(el))) return false
    return [el, ...el.querySelectorAll("*")].some((n) => parseInt(getComputedStyle(n).fontWeight) >= 600)
  }

  /** What actually moves: the outermost wrapper that starts where the block does,
   *  plus the title lines right above it (section heading, "Role — Company",
   *  dates), so a title never ends a page without its first line. */
  const anchor = (el: HTMLElement, pageTop: number) => {
    let cur = el
    for (let step = 0; step < 4; step++) {
      while (cur.parentElement && cur.parentElement !== sheet && cur === cur.parentElement.firstElementChild
        && Math.abs(pos(cur.parentElement).top - pos(cur).top) < 1) cur = cur.parentElement
      // Up to 2 short lines above, at least one of them bold (title + date line).
      let lead: HTMLElement | null = null
      let p = cur.previousElementSibling
      for (let i = 0; i < 2 && p && inFlow(p) && pos(p).height < 40; i++, p = p.previousElementSibling) {
        if (isTitle(p)) { lead = p as HTMLElement; break }
      }
      if (!lead || pos(lead).top <= pageTop + 1 || pos(el).bottom - pos(lead).top > 160) break
      cur = lead
    }
    return cur
  }

  const push = (el: HTMLElement, to: number) => {
    // Margins can collapse with neighbours, so re-measure and correct.
    for (let i = 0; i < 3; i++) {
      const delta = to - pos(el).top
      if (Math.abs(delta) < 0.5) return
      const mt = parseFloat(getComputedStyle(el).marginTop) || 0
      setStyle(changes, el, "marginTop", `${mt + delta}px`)
      // Print drops a margin that spans a page break, so there this block becomes a
      // forced break with a PAGE_MARGIN_TOP margin instead (@media print, globals.css).
      el.setAttribute("data-page-start", "")
    }
  }

  let pages = 1
  for (; pages < MAX_PAGES; pages++) {
    const end = pages * PAGE_H - PAGE_MARGIN_BOTTOM   // last usable y on this page
    const next = pages * PAGE_H + PAGE_MARGIN_TOP     // first usable y on the next one
    if (Math.max(...blocks.map((b) => pos(b).bottom)) <= end + 0.5) break
    for (const b of blocks) {
      const p = pos(b)
      if (p.bottom <= end + 0.5 || p.top >= next - 0.5) continue
      if (p.height > CONTENT_H) continue          // taller than a page: let it run on
      const target = anchor(b, (pages - 1) * PAGE_H + (pages > 1 ? PAGE_MARGIN_TOP : 0))
      if (pos(target).top >= next - 0.5) continue
      push(target, next)
    }
  }
  // Whole pages, so backgrounds and sidebars fill the last one. Half a pixel
  // short of N × A4 so the browser never starts a blank extra page.
  setStyle(changes, sheet, "minHeight", `${pages * PAGE_H - 0.5}px`)
  return pages
}

export function PagedResume({ children, showBreaks = false, gapColor = "#27272a", onPages }: {
  children: ReactNode
  /** Draw the page gaps (preview only — never in the print copy). */
  showBreaks?: boolean
  gapColor?: string
  onPages?: (n: number) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const changes = useRef<Changes>(new Map())
  const [pages, setPages] = useState(1)
  const run = useRef<() => void>(() => {})

  run.current = () => {
    const sheet = ref.current?.firstElementChild
    if (!(sheet instanceof HTMLElement)) return
    const n = paginate(sheet, changes.current)
    setPages(n)
    onPages?.(n)
  }

  // After every render (content, template or zoom changed).
  useLayoutEffect(() => { run.current() })

  // Fonts and photos can change line heights after the first layout.
  useLayoutEffect(() => {
    let alive = true
    document.fonts?.ready.then(() => { if (alive) run.current() })
    const el = ref.current
    const ro = new ResizeObserver(() => run.current())
    if (el) ro.observe(el)
    const onLoad = () => run.current()
    el?.addEventListener("load", onLoad, true)
    return () => { alive = false; ro.disconnect(); el?.removeEventListener("load", onLoad, true) }
  }, [])

  return (
    // Positioned only for the preview's gap markers: a positioned wrapper around
    // text makes "Save as PDF" write it out of order (see CLAUDE.md template rules).
    <div style={{ position: showBreaks ? "relative" : undefined, width: PAGE_W }}>
      <div ref={ref}>{children}</div>
      {showBreaks && Array.from({ length: pages - 1 }, (_, i) => (
        <div key={i} aria-hidden className="resume-page-gap"
          style={{ position: "absolute", left: -1, right: -1, top: (i + 1) * PAGE_H - 7, height: 14, background: gapColor, display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 8 }}>
          <span style={{ fontSize: 10, color: "#a1a1aa", fontFamily: "system-ui, sans-serif" }}>Page {i + 2}</span>
        </div>
      ))}
    </div>
  )
}
