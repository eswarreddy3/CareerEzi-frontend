"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels"
import { AlertTriangle, ArrowLeft, FlaskConical, Loader2, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ResultTable } from "@/components/sql/result-table"
import { SchemaPanel } from "@/components/sql/schema-panel"
import { QueryMapView } from "@/components/sql/query-map"
import { MapPanel, useMapPanel } from "@/components/sql/map-panel"
import { SqlEditor, type EditorReading, type SqlEditorHandle, putQuery } from "@/components/sql/sql-editor"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"
import {
  DATABASE_LABELS, errorText, fetchSchema, runQuery, type SqlDatabase, type SqlResult, type SqlSchema,
} from "@/lib/sql-practice"

const START: Record<SqlDatabase, string> = {
  college: "SELECT d.dept_code, COUNT(*) AS students\nFROM students s\nJOIN departments d ON d.dept_id = s.dept_id\nGROUP BY d.dept_code\nORDER BY students DESC;",
  company: "SELECT e.first_name, m.first_name AS manager\nFROM employees e\nLEFT JOIN employees m ON m.employee_id = e.manager_id\nLIMIT 20;",
  shop: "SELECT p.product_name, SUM(oi.quantity) AS sold\nFROM order_items oi\nJOIN products p ON p.product_id = oi.product_id\nGROUP BY p.product_id, p.product_name\nORDER BY sold DESC\nLIMIT 10;",
}

/** Free SQL on the sample databases: nothing is checked, nothing is scored. */
export default function SqlPlaygroundPage() {
  const isMobile = useIsMobile()
  const editor = useRef<SqlEditorHandle>(null)
  const [reading, setReading] = useState<EditorReading | null>(null)
  const [ran, setRan] = useState<{ query: string; rows: number | null } | null>(null)
  const mapPanel = useMapPanel()
  const [schemas, setSchemas] = useState<SqlSchema[]>([])
  const [db, setDb] = useState<SqlDatabase>("college")
  const [code, setCode] = useState(START.college)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<SqlResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  // The panels need their elements in the page when their effects run: draw them only once mounted.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  useEffect(() => { fetchSchema().then(setSchemas).catch((e) => setError(errorText(e, "SQL practice is not available right now"))) }, [])

  const run = useCallback(async () => {
    if (busy) return
    setBusy(true); setError(null)
    try {
      const r = await runQuery(db, code)
      setResult(r)
      setRan({ query: code, rows: r.truncated ? null : r.rows.length })
    }
    catch (e) { setResult(null); setError(errorText(e, "The query failed")) }
    finally { setBusy(false) }
  }, [busy, db, code])

  const changeDb = (v: string) => {
    const next = v as SqlDatabase
    if (code === START[db]) setCode(START[next])
    setDb(next); setResult(null); setError(null)
  }

  const out = (
    <div className="h-full overflow-auto p-3">
      {error ? (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2.5 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-danger shrink-0 mt-0.5" />
          <p className="text-sm text-foreground font-mono whitespace-pre-wrap break-words">{error}</p>
        </div>
      ) : result ? (
        <div className="space-y-1.5">
          <p className="text-[11px] text-muted-foreground">
            {result.rows.length} row{result.rows.length !== 1 ? "s" : ""}{result.truncated ? " (only the first 1,000 are shown)" : ""}
            {result.elapsed_ms !== undefined ? ` · ${result.elapsed_ms} ms` : ""}
          </p>
          <ResultTable columns={result.columns} rows={result.rows} />
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Write any SELECT query and press Run (Ctrl + Enter). Only reading queries run here.</p>
      )}
    </div>
  )
  const mapBox = (
    <MapPanel collapsed={mapPanel.collapsed} onToggle={mapPanel.toggle} stacked={isMobile}>
      <QueryMapView reading={reading} onPick={(s, e) => editor.current?.select(s, e)}
        rows={ran && reading && ran.query === reading.query ? ran.rows : null} />
    </MapPanel>
  )
  const schemaBox = <SchemaPanel schema={schemas.find((s) => s.name === db)} onInsert={(t) => editor.current?.insert(t)}
    onQuery={(q) => putQuery(editor.current, q)} used={reading ?? undefined} className="h-full" />
  const editorBox = <SqlEditor ref={editor} value={code} onChange={setCode} onRun={run}
    schema={schemas.find((s) => s.name === db)} onRead={setReading} />

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] -mx-4 -mt-4">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border bg-card shrink-0">
        <Button asChild variant="ghost" size="sm" className="h-8 px-2"><Link href="/sql" aria-label="SQL practice"><ArrowLeft className="h-4 w-4" /></Link></Button>
        <FlaskConical className="h-4 w-4 text-primary" />
        <h1 className="text-sm font-bold text-foreground flex-1">SQL Playground</h1>
        <Select value={db} onValueChange={changeDb}>
          <SelectTrigger className="h-8 w-40 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {(Object.keys(DATABASE_LABELS) as SqlDatabase[]).map((d) => <SelectItem key={d} value={d}>{DATABASE_LABELS[d]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button size="sm" onClick={run} disabled={busy} className="h-8 gap-1.5 gradient-bg text-white hover:opacity-90" title="Run (Ctrl + Enter)">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5 fill-current" />} Run
        </Button>
      </div>
      {!mounted ? <div className="flex-1" /> : isMobile ? (
        <div className="flex-1 overflow-y-auto">
          <div className="h-64 border-b border-border">{editorBox}</div>
          <div className="min-h-48 border-b border-border">{out}</div>
          <div className={cn("border-b border-border", !mapPanel.collapsed && "max-h-[32rem] overflow-auto")}>{mapBox}</div>
          <div className="h-96">{schemaBox}</div>
        </div>
      ) : (
        <div className="flex-1 min-h-0">
          {/* tables + editor on top, output + map under both */}
          <PanelGroup direction="vertical" autoSaveId="sql-lab2-v">
            <Panel defaultSize={50} minSize={20}>
              <PanelGroup direction="horizontal" autoSaveId="sql-lab2-top">
                <Panel defaultSize={22} minSize={14} maxSize={40} className="border-r border-border">{schemaBox}</Panel>
                <PanelResizeHandle className="w-[5px] bg-border hover:bg-primary/50 cursor-col-resize" />
                <Panel defaultSize={78} minSize={40}>{editorBox}</Panel>
              </PanelGroup>
            </Panel>
            <PanelResizeHandle className={cn("h-[5px] bg-border hover:bg-primary/50 cursor-row-resize")} />
            <Panel defaultSize={50} minSize={15}>
              <PanelGroup direction="horizontal" autoSaveId="sql-lab2-out">
                <Panel defaultSize={50} minSize={25}>{out}</Panel>
                <PanelResizeHandle className="w-[5px] bg-border hover:bg-primary/50 cursor-col-resize" />
                <Panel ref={mapPanel.ref} defaultSize={50} minSize={22} collapsible collapsedSize={3}
                  onCollapse={mapPanel.onCollapse} onExpand={mapPanel.onExpand}>{mapBox}</Panel>
              </PanelGroup>
            </Panel>
          </PanelGroup>
        </div>
      )}
    </div>
  )
}
