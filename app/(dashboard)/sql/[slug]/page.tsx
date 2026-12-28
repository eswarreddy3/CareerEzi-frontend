"use client"

import { use, useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels"
import {
  ArrowLeft, CheckCircle2, ChevronRight, Eye, Lightbulb, Loader2, Play, Send, Star, XCircle, AlertTriangle, Database,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RichText } from "@/components/rich-text"
import { PointsBurst } from "@/components/points-burst"
import { ResultTable } from "@/components/sql/result-table"
import { SchemaPanel } from "@/components/sql/schema-panel"
import { QueryMapView } from "@/components/sql/query-map"
import { MapPanel, useMapPanel } from "@/components/sql/map-panel"
import { SqlEditor, type EditorReading, type SqlEditorHandle, putQuery } from "@/components/sql/sql-editor"
import { useIsMobile } from "@/hooks/use-mobile"
import { fireStars } from "@/lib/effects"
import { cn } from "@/lib/utils"
import {
  errorText, fetchQuestion, fetchSchema, runQuery, submitQuery,
  type SqlQuestion, type SqlResult, type SqlSchema, type SubmitResult,
} from "@/lib/sql-practice"

const DIFF_CLS = { Easy: "chip chip-success", Medium: "chip chip-warning", Hard: "chip chip-danger" } as const
const draftKey = (slug: string) => `careerezi-sql-draft:${slug}`

type Output =
  | { kind: "result"; result: SqlResult }
  | { kind: "error"; message: string }
  | { kind: "verdict"; verdict: SubmitResult }

function Handle({ vertical }: { vertical?: boolean }) {
  return (
    <PanelResizeHandle className={cn("bg-border hover:bg-primary/50 data-[resize-handle-active]:bg-primary transition-colors",
      vertical ? "h-[5px] cursor-row-resize" : "w-[5px] cursor-col-resize")} />
  )
}

export default function SqlQuestionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const router = useRouter()
  const isMobile = useIsMobile()
  const editor = useRef<SqlEditorHandle>(null)
  const [reading, setReading] = useState<EditorReading | null>(null)
  /** rows the last run gave, for the query map (none when cut at 1,000) */
  const [ran, setRan] = useState<{ query: string; rows: number | null } | null>(null)
  const mapPanel = useMapPanel()
  const [question, setQuestion] = useState<SqlQuestion | null>(null)
  const [schema, setSchema] = useState<SqlSchema | undefined>()
  const [code, setCode] = useState("")
  const [busy, setBusy] = useState<"run" | "submit" | null>(null)
  const [output, setOutput] = useState<Output | null>(null)
  const [outTab, setOutTab] = useState("output")
  const [showHint, setShowHint] = useState(false)
  const [showSolution, setShowSolution] = useState(false)
  const [burst, setBurst] = useState(0)

  useEffect(() => {
    setQuestion(null); setOutput(null); setShowHint(false); setShowSolution(false)
    fetchQuestion(slug).then((q) => {
      setQuestion(q)
      const draft = typeof window !== "undefined" ? localStorage.getItem(draftKey(slug)) : null
      setCode(draft ?? q.last_query ?? "SELECT \nFROM ")
      fetchSchema().then((all) => setSchema(all.find((d) => d.name === q.database))).catch(() => {})
    }).catch((e) => {
      toast.error(errorText(e, "Could not load the question"))
      router.push("/sql")
    })
  }, [slug, router])

  useEffect(() => {
    if (!question) return
    const t = setTimeout(() => localStorage.setItem(draftKey(slug), code), 400)
    return () => clearTimeout(t)
  }, [code, slug, question])

  const run = useCallback(async () => {
    if (!question || busy) return
    setBusy("run"); setOutTab("output")
    try {
      const result = await runQuery(question.database, code)
      setOutput({ kind: "result", result })
      setRan({ query: code, rows: result.truncated ? null : result.rows.length })
    } catch (e) {
      setOutput({ kind: "error", message: errorText(e, "The query failed") })
    } finally { setBusy(null) }
  }, [question, code, busy])

  const submit = useCallback(async () => {
    if (!question || busy) return
    setBusy("submit"); setOutTab("output")
    try {
      const v = await submitQuery(question.slug, code)
      setOutput({ kind: "verdict", verdict: v })
      if (v.result) setRan({ query: code, rows: v.result.truncated ? null : v.result.rows.length })
      setQuestion((q) => q && { ...q, tries: v.tries, solution: v.solution, solved: q.solved || v.correct })
      if (v.correct && v.points_awarded > 0) { fireStars(); setBurst(v.points_awarded) }
    } catch (e) {
      setOutput({ kind: "error", message: errorText(e, "Could not check the query") })
    } finally { setBusy(null) }
  }, [question, code, busy])

  if (!question) {
    return <div className="flex items-center justify-center h-[60vh]"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
  }

  const top = (
    <div className="flex items-center gap-2 px-3 py-2 border-b border-border bg-card shrink-0">
      <Button asChild variant="ghost" size="sm" className="h-8 px-2"><Link href="/sql" aria-label="All questions"><ArrowLeft className="h-4 w-4" /></Link></Button>
      <div className="min-w-0 flex-1">
        <h1 className="text-sm font-bold text-foreground truncate">{question.title}</h1>
        <div className="flex items-center gap-2 text-xs">
          <span className={DIFF_CLS[question.difficulty]}>{question.difficulty}</span>
          <span className="flex items-center gap-1 text-warning font-semibold"><Star className="h-3 w-3 fill-warning" />{question.points}</span>
          <span className="hidden sm:flex items-center gap-1 text-soft-foreground"><Database className="h-3 w-3" />{question.database_label}</span>
          {question.solved && <span className="flex items-center gap-1 text-success font-semibold"><CheckCircle2 className="h-3 w-3" />Solved</span>}
        </div>
      </div>
      <Button variant="outline" size="sm" onClick={run} disabled={!!busy} className="h-8 gap-1.5" title="Run (Ctrl + Enter)">
        {busy === "run" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5 fill-current" />} Run
      </Button>
      <Button size="sm" onClick={submit} disabled={!!busy} className="h-8 gap-1.5 gradient-bg text-white hover:opacity-90">
        {busy === "submit" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />} Submit
      </Button>
    </div>
  )

  const questionPanel = (
    <div className="h-full overflow-y-auto p-4 space-y-5">
      <RichText text={question.question} className="text-sm text-foreground/90 leading-relaxed" />
      {question.order_matters && (
        <p className="text-xs text-soft-foreground bg-secondary/50 rounded-lg px-3 py-2">The order of the rows is checked for this question.</p>
      )}
      {question.hint && (
        <div>
          {showHint ? (
            <div className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-foreground flex gap-2">
              <Lightbulb className="h-4 w-4 text-warning shrink-0 mt-0.5" /><span>{question.hint}</span>
            </div>
          ) : (
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setShowHint(true)}>
              <Lightbulb className="h-3.5 w-3.5" /> Show hint
            </Button>
          )}
        </div>
      )}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-foreground mb-2">Expected output</p>
        <ResultTable columns={question.expected.columns} rows={question.expected.rows} className="max-h-72" />
        {question.expected.total_rows > question.expected.rows.length && (
          <p className="text-[11px] text-muted-foreground mt-1">
            First {question.expected.rows.length} of {question.expected.total_rows} rows. Column names don&apos;t have to match.
          </p>
        )}
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-foreground mb-2">Solution</p>
        {!question.solution ? (
          <p className="text-xs text-muted-foreground">Submit once to see a solution.</p>
        ) : showSolution ? (
          <div className="space-y-2">
            <pre className="brand-code rounded-lg p-3 text-xs font-mono whitespace-pre-wrap">{question.solution}</pre>
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => { setCode(question.solution ?? ""); editor.current?.focus() }}>
              Copy into the editor
            </Button>
          </div>
        ) : (
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setShowSolution(true)}>
            <Eye className="h-3.5 w-3.5" /> Show solution
          </Button>
        )}
      </div>
    </div>
  )

  const outputPanel = (
    <Tabs value={outTab} onValueChange={setOutTab} className="flex flex-col h-full">
      <TabsList className="shrink-0 bg-transparent border-b border-border rounded-none h-9 justify-start px-2">
        <TabsTrigger value="output" className="text-xs">Output</TabsTrigger>
        <TabsTrigger value="expected" className="text-xs">Expected</TabsTrigger>
      </TabsList>
      <TabsContent value="output" className="flex-1 min-h-0 m-0 p-3 overflow-auto">
        <OutputView output={output} nextSlug={question.next_slug} />
      </TabsContent>
      <TabsContent value="expected" className="flex-1 min-h-0 m-0 p-3 overflow-auto">
        <ResultTable columns={question.expected.columns} rows={question.expected.rows} />
      </TabsContent>
    </Tabs>
  )

  const mapBox = (
    <MapPanel collapsed={mapPanel.collapsed} onToggle={mapPanel.toggle} stacked={isMobile}>
      <QueryMapView reading={reading} onPick={(s, e) => editor.current?.select(s, e)}
        rows={ran && reading && ran.query === reading.query ? ran.rows : null} />
    </MapPanel>
  )
  const editorBox = <SqlEditor ref={editor} value={code} onChange={setCode} onRun={run}
    schema={schema} onRead={setReading} />
  const schemaBox = <SchemaPanel schema={schema} onInsert={(t) => editor.current?.insert(t)}
    onQuery={(q) => putQuery(editor.current, q)} used={reading ?? undefined} className="h-full" />

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] -mx-4 -mt-4">
      {top}
      <PointsBurst points={burst} show={burst > 0} onDone={() => setBurst(0)} />
      {isMobile ? (
        <div className="flex-1 overflow-y-auto">
          <div className="border-b border-border">{questionPanel}</div>
          <div className="h-64 border-b border-border">{editorBox}</div>
          <div className="min-h-64 border-b border-border">{outputPanel}</div>
          <div className={cn("border-b border-border", !mapPanel.collapsed && "max-h-[32rem] overflow-auto")}>{mapBox}</div>
          <div className="h-96">{schemaBox}</div>
        </div>
      ) : (
        <div className="flex-1 min-h-0">
          {/* tables + editor on top, output + map under both, the question at the right */}
          <PanelGroup direction="horizontal" autoSaveId="sql-ide2-h">
            <Panel defaultSize={68} minSize={45}>
              <PanelGroup direction="vertical" autoSaveId="sql-ide2-v">
                <Panel defaultSize={52} minSize={20}>
                  <PanelGroup direction="horizontal" autoSaveId="sql-ide2-top">
                    <Panel defaultSize={26} minSize={16} maxSize={45} className="border-r border-border">{schemaBox}</Panel>
                    <Handle />
                    <Panel defaultSize={74} minSize={40}>{editorBox}</Panel>
                  </PanelGroup>
                </Panel>
                <Handle vertical />
                <Panel defaultSize={48} minSize={15}>
                  <PanelGroup direction="horizontal" autoSaveId="sql-ide2-out">
                    <Panel defaultSize={50} minSize={25}>{outputPanel}</Panel>
                    <Handle />
                    <Panel ref={mapPanel.ref} defaultSize={50} minSize={22} collapsible collapsedSize={4}
                      onCollapse={mapPanel.onCollapse} onExpand={mapPanel.onExpand}>{mapBox}</Panel>
                  </PanelGroup>
                </Panel>
              </PanelGroup>
            </Panel>
            <Handle />
            <Panel defaultSize={32} minSize={20} maxSize={50} className="border-l border-border">{questionPanel}</Panel>
          </PanelGroup>
        </div>
      )}
    </div>
  )
}

function OutputView({ output, nextSlug }: { output: Output | null; nextSlug: string | null }) {
  if (!output) {
    return <p className="text-xs text-muted-foreground">Run your query to see its result here. Submit checks it against the expected output. Ctrl + Enter runs.</p>
  }
  if (output.kind === "error") return <QueryError message={output.message} />
  if (output.kind === "result") return <ResultBlock result={output.result} />
  const v = output.verdict
  return (
    <div className="space-y-3">
      {v.correct ? (
        <div className="rounded-lg border border-success/30 bg-success/10 px-3 py-2.5 flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
          <div className="flex-1 text-sm">
            <p className="font-semibold text-foreground">Correct!{v.points_awarded > 0 ? ` +${v.points_awarded} points` : ""}</p>
            {v.already_solved && <p className="text-xs text-soft-foreground">You had solved this before, so no new points.</p>}
          </div>
          {nextSlug && (
            <Button asChild size="sm" className="h-7 gap-1"><Link href={`/sql/${nextSlug}`}>Next <ChevronRight className="h-3.5 w-3.5" /></Link></Button>
          )}
        </div>
      ) : v.error ? (
        <QueryError message={v.error.message} />
      ) : (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2.5 flex items-start gap-2">
          <XCircle className="h-5 w-5 text-danger shrink-0" />
          <div className="text-sm">
            <p className="font-semibold text-foreground">Not quite</p>
            {v.reason && <p className="text-xs text-soft-foreground mt-0.5">{v.reason}</p>}
          </div>
        </div>
      )}
      {v.result && <ResultBlock result={v.result} />}
    </div>
  )
}

function ResultBlock({ result }: { result: SqlResult }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] text-muted-foreground">
        {result.rows.length} row{result.rows.length !== 1 ? "s" : ""}{result.truncated ? " (only the first are shown)" : ""}
        {result.elapsed_ms !== undefined ? ` · ${result.elapsed_ms} ms` : ""}
      </p>
      <ResultTable columns={result.columns} rows={result.rows} />
    </div>
  )
}

function QueryError({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2.5 flex items-start gap-2">
      <AlertTriangle className="h-4 w-4 text-danger shrink-0 mt-0.5" />
      <p className="text-sm text-foreground font-mono whitespace-pre-wrap break-words">{message}</p>
    </div>
  )
}
