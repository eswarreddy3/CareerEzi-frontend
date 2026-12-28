"use client"

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { useTheme } from "next-themes"
import type { Monaco, OnMount } from "@monaco-editor/react"
import { AnimatePresence, motion } from "framer-motion"
import { AlertCircle, AlertTriangle, ChevronUp, Info } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import type { SqlSchema } from "@/lib/sql-practice"
import { readQuery, type Hint, type HintLevel, type Reading } from "@/lib/sql-reader"
import { buildMap, type QueryMap } from "@/lib/sql-map"

/** What the editor tells the page after reading the query. */
export type EditorReading = Reading & { map: QueryMap | null; query: string }

type Editor = Parameters<OnMount>[0]

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false })

/** How long typing must pause before the query is read again. */
const READ_DELAY = 250

export interface SqlEditorHandle {
  /** Put text at the cursor (a table or column name from the schema). */
  insert: (text: string) => void
  /** Replace the whole query in one step that Ctrl+Z undoes. Says whether there was a query before. */
  setQuery: (text: string) => boolean
  focus: () => void
  /** Select part of the query (offsets in the text) and show it. */
  select: (start: number, end: number) => void
}

/** A query from the diagram into the editor, saying how to get the old one back. */
export function putQuery(editor: SqlEditorHandle | null, query: string) {
  if (!editor) return
  if (editor.setQuery(query)) toast.success("Join query is in the editor", { description: "Ctrl + Z brings your own query back." })
}

const LEVEL = {
  error: { icon: AlertCircle, cls: "text-danger", bar: "border-danger/30 bg-danger/10" },
  warning: { icon: AlertTriangle, cls: "text-warning", bar: "border-warning/30 bg-warning/10" },
  info: { icon: Info, cls: "text-primary", bar: "border-primary/25 bg-primary/5" },
} as const

/**
 * Monaco in SQL mode. Ctrl/Cmd + Enter runs. With a schema, the query is read as
 * it is typed (`lib/sql-reader.ts`, in the browser only): mistakes are underlined
 * and listed under the editor, and `onRead` gets the tables and columns it uses.
 */
export const SqlEditor = forwardRef<SqlEditorHandle, {
  value: string
  onChange: (v: string) => void
  onRun?: () => void
  schema?: SqlSchema
  onRead?: (reading: EditorReading) => void
}>(function SqlEditor({ value, onChange, onRun, schema, onRead }, ref) {
  const { resolvedTheme } = useTheme()
  const ed = useRef<Editor | null>(null)
  const mon = useRef<Monaco | null>(null)
  const run = useRef(onRun)
  run.current = onRun
  const read = useRef(onRead)
  read.current = onRead
  const [hints, setHints] = useState<Hint[]>([])
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(false)
  /**
   * Monaco keeps its own text. What it sent up comes back down as `value`, sometimes
   * a render late: a late copy must not overwrite letters typed since. So a `value`
   * is applied only when it is not one of ours (a draft, another database, a JOIN).
   */
  const sent = useRef<string[]>([])

  useImperativeHandle(ref, () => ({
    insert(text) {
      const e = ed.current
      if (!e) { onChange((value ? value + " " : "") + text); return }
      const sel = e.getSelection()
      if (sel) e.executeEdits("schema", [{ range: sel, text, forceMoveMarkers: true }])
      e.focus()
    },
    setQuery(text) {
      const e = ed.current
      const had = (e ? e.getValue() : value).trim() !== ""
      const model = e?.getModel()
      if (!e || !model) { onChange(text); return had }
      e.pushUndoStop()
      e.executeEdits("join", [{ range: model.getFullModelRange(), text, forceMoveMarkers: true }])
      e.pushUndoStop()
      e.focus()
      return had
    },
    focus() { ed.current?.focus() },
    select(start, end) { goTo({ code: "", level: "info", message: "", start, end }) },
  }))

  useEffect(() => {
    const e = ed.current, model = e?.getModel()
    if (!e || !model) return
    const i = sent.current.indexOf(value)
    if (i >= 0) { sent.current.splice(0, i + 1); return }
    sent.current = []
    if (e.getValue() === value) return
    e.pushUndoStop()
    e.executeEdits("outside", [{ range: model.getFullModelRange(), text: value, forceMoveMarkers: true }])
    e.pushUndoStop()
  }, [value, ready])

  // read the query once typing pauses
  useEffect(() => {
    if (!schema) return
    const t = setTimeout(() => {
      const r = readQuery(value, schema)
      setHints(r.hints)
      read.current?.({ ...r, map: buildMap(value, schema), query: value })
    }, READ_DELAY)
    return () => clearTimeout(t)
  }, [value, schema])

  // the same hints as squiggles, with the message on hover
  useEffect(() => {
    const e = ed.current, monaco = mon.current, model = e?.getModel()
    if (!monaco || !model) return
    const sev: Record<HintLevel, number> = {
      error: monaco.MarkerSeverity.Error, warning: monaco.MarkerSeverity.Warning, info: monaco.MarkerSeverity.Info,
    }
    const len = model.getValueLength()
    monaco.editor.setModelMarkers(model, "sql-reader", hints.filter((h) => h.end <= len).map((h) => {
      const a = model.getPositionAt(h.start), b = model.getPositionAt(h.end)
      return { severity: sev[h.level], message: h.message, startLineNumber: a.lineNumber, startColumn: a.column, endLineNumber: b.lineNumber, endColumn: b.column }
    }))
  }, [hints, ready])

  useEffect(() => { if (hints.length <= 1) setOpen(false) }, [hints.length])

  const goTo = (h: Hint) => {
    const e = ed.current, model = e?.getModel()
    if (!e || !model) return
    const a = model.getPositionAt(h.start), b = model.getPositionAt(Math.min(h.end, model.getValueLength()))
    e.setSelection({ startLineNumber: a.lineNumber, startColumn: a.column, endLineNumber: b.lineNumber, endColumn: b.column })
    e.revealLineInCenterIfOutsideViewport(a.lineNumber)
    e.focus()
  }

  const worst = hints.find((h) => h.level === "error") ?? hints.find((h) => h.level === "warning") ?? hints[0]

  return (
    <div className="h-full flex flex-col min-h-0">
      <div className="flex-1 min-h-0">
        <MonacoEditor
          height="100%"
          language="sql"
          theme={resolvedTheme === "light" ? "vs" : "vs-dark"}
          defaultValue={value}
          onChange={(v) => {
            const text = v ?? ""
            sent.current.push(text)
            if (sent.current.length > 200) sent.current.splice(0, 100)
            onChange(text)
          }}
          onMount={(e, monaco) => {
            ed.current = e
            mon.current = monaco
            e.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => run.current?.())
            setReady(true)
          }}
          options={{
            minimap: { enabled: false }, fontSize: 14, lineNumbers: "on", scrollBeyondLastLine: false,
            wordWrap: "on", tabSize: 2, automaticLayout: true, padding: { top: 10 },
            fontFamily: "var(--font-mono), JetBrains Mono, monospace",
          }}
          loading={<div className="p-4 text-xs text-muted-foreground">Loading editor…</div>}
        />
      </div>
      <AnimatePresence initial={false}>
        {worst && (
          <motion.div key="hints" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }} className="shrink-0 overflow-hidden border-t border-border" role="status" aria-live="polite">
            <AnimatePresence initial={false}>
              {open && (
                <motion.ul key="list" initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.18 }}
                  className="max-h-40 overflow-y-auto border-b border-border bg-card">
                  {hints.map((h, i) => <HintRow key={`${h.code}-${h.start}-${i}`} hint={h} onClick={() => goTo(h)} />)}
                </motion.ul>
              )}
            </AnimatePresence>
            <div className={cn("flex items-center gap-2 px-3 py-1.5 border-l-2", LEVEL[worst.level].bar)}>
              <motion.div key={open ? "count" : worst.message} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} className="flex-1 min-w-0">
                {open
                  ? <p className="text-xs text-soft-foreground">{hints.length} hints about this query. Click one to see where it is.</p>
                  : <HintRow hint={worst} onClick={() => goTo(worst)} bare />}
              </motion.div>
              {hints.length > 1 && (
                <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
                  className="shrink-0 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-soft-foreground hover:text-foreground hover:bg-secondary">
                  {open ? "Hide" : `${hints.length} hints`}
                  <ChevronUp className={cn("h-3 w-3 transition-transform", !open && "rotate-180")} />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
})

function HintRow({ hint, onClick, bare }: { hint: Hint; onClick: () => void; bare?: boolean }) {
  const L = LEVEL[hint.level]
  const Icon = L.icon
  const row = (
    <button type="button" onClick={onClick} title="Show it in the query"
      className={cn("w-full flex items-start gap-2 text-left text-xs text-foreground/90 hover:text-foreground", !bare && "px-3 py-1.5 hover:bg-secondary/60")}>
      <Icon className={cn("h-3.5 w-3.5 shrink-0 mt-px", L.cls)} aria-label={hint.level} />
      <span className={cn(bare && "truncate")}>{hint.message}</span>
    </button>
  )
  return bare ? row : <li>{row}</li>
}
