"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Database, Loader2, Pencil, Play, Plus, Search, Trash2, Upload, X } from "lucide-react"
import { toast } from "sonner"
import { AdminHero } from "@/components/admin-stat-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ConfirmDialog } from "@/components/admin/confirm-dialog"
import { ResultTable } from "@/components/sql/result-table"
import { SchemaDiagram } from "@/components/sql/schema-diagram"
import { useAuthStore } from "@/store/authStore"
import { can, CONTENT_DELETE } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import {
  adminBulk, adminCheck, adminCreate, adminDelete, adminFetchQuestions, adminFetchSchema, adminUpdate, DATABASE_LABELS, errorText,
  type AdminSqlInput, type AdminSqlQuestion, type SqlDatabase, type SqlResult, type SqlSchema,
} from "@/lib/sql-practice"

const DIFF_CLS = { Easy: "chip chip-success", Medium: "chip chip-warning", Hard: "chip chip-danger" } as const
const EMPTY: AdminSqlInput = {
  slug: "", title: "", database: "college", difficulty: "Easy", topics: [], question: "", hint: "", solution: "",
  order_matters: false, points: null, sort_order: 0, is_active: true,
}
const TEMPLATE = JSON.stringify([{
  slug: "college-hostel-count", title: "Hostel students", database: "college", difficulty: "Easy",
  topics: ["Aggregates", "WHERE"], question: "How many students live in the hostel?",
  hint: "COUNT(*) counts the rows left after WHERE.", solution: "SELECT COUNT(*) FROM students WHERE hostel = 1",
  order_matters: false,
}], null, 2)

export default function SuperAdminSqlPage() {
  const user = useAuthStore((s) => s.user)
  const [rows, setRows] = useState<AdminSqlQuestion[] | null>(null)
  const [topics, setTopics] = useState<string[]>([])
  const [enabled, setEnabled] = useState(true)
  const [schemas, setSchemas] = useState<SqlSchema[]>([])
  const [q, setQ] = useState("")
  const [db, setDb] = useState("all")
  const [editing, setEditing] = useState<AdminSqlInput & { id?: number } | null>(null)
  const [deleting, setDeleting] = useState<AdminSqlQuestion | null>(null)
  const [diagramDb, setDiagramDb] = useState<SqlDatabase>("college")
  const fileRef = useRef<HTMLInputElement>(null)

  const load = () => adminFetchQuestions().then((d) => { setRows(d.questions); setTopics(d.topics); setEnabled(d.enabled) })
    .catch((e) => toast.error(errorText(e, "Could not load the questions")))
  useEffect(() => {
    load()
    adminFetchSchema().then(setSchemas).catch(() => {})
  }, [])

  const shown = useMemo(() => (rows ?? []).filter((r) =>
    (db === "all" || r.database === db) &&
    (!q.trim() || `${r.title} ${r.slug}`.toLowerCase().includes(q.trim().toLowerCase()))), [rows, db, q])

  const onFile = async (f: File | undefined) => {
    if (!f) return
    try {
      const parsed = JSON.parse(await f.text())
      const items = Array.isArray(parsed) ? parsed : parsed?.questions
      if (!Array.isArray(items)) throw new Error("The file must hold a list of questions")
      const t = toast.loading(`Checking ${items.length} questions…`)
      const res = await adminBulk(items)
      toast.dismiss(t)
      toast.success(`${res.created} added, ${res.updated} updated${res.errors.length ? `, ${res.errors.length} with problems` : ""}`)
      res.errors.slice(0, 5).forEach((e) => toast.error(`${e.item}: ${e.error}`))
      load()
    } catch (e) {
      toast.error(e instanceof SyntaxError ? "That is not a valid JSON file" : errorText(e, (e as Error).message))
    } finally { if (fileRef.current) fileRef.current.value = "" }
  }

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "application/json" }))
    Object.assign(document.createElement("a"), { href: url, download: "sql_questions_template.json" }).click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <AdminHero icon={Database} title="SQL Practice" subtitle="Questions students answer with SELECT queries on the sample databases"
        right={<span className="text-sm font-semibold text-white bg-white/15 border border-white/25 px-3 py-1.5 rounded-xl">{rows?.length ?? "…"} questions</span>} />

      {!enabled && (
        <div className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm">
          The SQL runner is not set up on this server (SQL_RUNNER_URL). Questions can&apos;t be saved until it is, because each solution is run to get the expected result.
        </div>
      )}

      <Tabs defaultValue="questions">
        <TabsList>
          <TabsTrigger value="questions">Questions</TabsTrigger>
          <TabsTrigger value="databases">Databases</TabsTrigger>
        </TabsList>

        <TabsContent value="questions" className="space-y-4 mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[12rem] max-w-sm">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title or slug" className="pl-8 h-9" />
            </div>
            <Select value={db} onValueChange={setDb}>
              <SelectTrigger className="h-9 w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All databases</SelectItem>
                {(Object.keys(DATABASE_LABELS) as SqlDatabase[]).map((d) => <SelectItem key={d} value={d}>{DATABASE_LABELS[d]}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="ml-auto flex gap-2">
              <Button variant="ghost" size="sm" onClick={downloadTemplate}>JSON template</Button>
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" /> Upload JSON</Button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
              <Button size="sm" className="gap-1.5" onClick={() => setEditing({ ...EMPTY })}><Plus className="h-4 w-4" /> New question</Button>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 text-xs text-soft-foreground">
                <tr>
                  <th className="text-left px-4 py-2 font-semibold">Question</th>
                  <th className="text-left px-3 py-2 font-semibold">Database</th>
                  <th className="text-left px-3 py-2 font-semibold">Level</th>
                  <th className="text-right px-3 py-2 font-semibold">Solved / tried</th>
                  <th className="text-left px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {!rows ? (
                  <tr><td colSpan={6} className="p-8 text-center"><Loader2 className="h-5 w-5 animate-spin text-primary inline" /></td></tr>
                ) : shown.length === 0 ? (
                  <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No questions</td></tr>
                ) : shown.map((r) => (
                  <tr key={r.id} className="hover:bg-secondary/30">
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-foreground">{r.title}</p>
                      <p className="text-xs text-muted-foreground font-mono">{r.slug}</p>
                    </td>
                    <td className="px-3 py-2.5 text-soft-foreground">{DATABASE_LABELS[r.database]}</td>
                    <td className="px-3 py-2.5"><span className={DIFF_CLS[r.difficulty]}>{r.difficulty}</span></td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-soft-foreground">{r.students_solved} / {r.students_tried}</td>
                    <td className="px-3 py-2.5"><span className={cn("chip", r.is_active ? "chip-success" : "chip-neutral")}>{r.is_active ? "Shown" : "Hidden"}</span></td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Edit" onClick={() => setEditing({ ...r })}><Pencil className="h-4 w-4" /></Button>
                      {can(user, CONTENT_DELETE) && (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-danger" aria-label="Delete" onClick={() => setDeleting(r)}><Trash2 className="h-4 w-4" /></Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="databases" className="space-y-4 mt-4">
          <p className="text-sm text-soft-foreground">
            The sample data students query. It lives in its own database server and is loaded fresh every time that server starts
            (backend <code className="font-mono text-xs">sql_practice/mysql</code>); nothing here changes it.
          </p>
          <div className="flex gap-2">
            {(Object.keys(DATABASE_LABELS) as SqlDatabase[]).map((d) => (
              <Button key={d} size="sm" variant={diagramDb === d ? "default" : "outline"} onClick={() => setDiagramDb(d)}>{DATABASE_LABELS[d]}</Button>
            ))}
          </div>
          {schemas.find((s) => s.name === diagramDb)
            ? <SchemaDiagram schema={schemas.find((s) => s.name === diagramDb)!} />
            : <p className="text-sm text-muted-foreground">The databases can&apos;t be read right now.</p>}
        </TabsContent>
      </Tabs>

      {editing && (
        <QuestionForm initial={editing} topics={topics} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load() }} />
      )}
      <ConfirmDialog
        confirm={deleting ? {
          title: "Delete this question?",
          text: `"${deleting.title}" and every student's tries on it are removed. Points already given stay.`,
          label: "Delete",
          tone: "danger",
          run: async () => {
            try { await adminDelete(deleting.id); toast.success("Deleted"); setDeleting(null); load() }
            catch (e) { toast.error(errorText(e, "Could not delete")) }
          },
        } : null}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}

function QuestionForm({ initial, topics, onClose, onSaved }: {
  initial: AdminSqlInput & { id?: number }; topics: string[]; onClose: () => void; onSaved: () => void
}) {
  const [f, setF] = useState<AdminSqlInput & { id?: number }>(initial)
  const [saving, setSaving] = useState(false)
  const [trying, setTrying] = useState(false)
  const [preview, setPreview] = useState<SqlResult | string | null>(null)
  const set = <K extends keyof AdminSqlInput>(k: K, v: AdminSqlInput[K]) => setF((x) => ({ ...x, [k]: v }))

  const tryIt = async () => {
    setTrying(true)
    try { setPreview(await adminCheck(f.database as SqlDatabase, f.solution ?? "")) }
    catch (e) { setPreview(errorText(e, "The query failed")) }
    finally { setTrying(false) }
  }
  const save = async () => {
    setSaving(true)
    const body: AdminSqlInput = {
      slug: f.slug, title: f.title, database: f.database, difficulty: f.difficulty, topics: f.topics, question: f.question,
      hint: f.hint || null, solution: f.solution, order_matters: f.order_matters, points: f.points ?? null,
      sort_order: f.sort_order ?? 0, is_active: f.is_active,
    }
    try {
      if (f.id) await adminUpdate(f.id, body); else await adminCreate(body)
      toast.success("Saved"); onSaved()
    } catch (e) { toast.error(errorText(e, "Could not save")) }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-3xl bg-popover border border-border rounded-2xl shadow-2xl my-auto flex flex-col max-h-[calc(100vh-1.5rem)] sm:max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-3 border-b border-border flex-shrink-0">
          <h2 className="font-bold text-foreground">{f.id ? "Edit question" : "New question"}</h2>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose} aria-label="Close"><X className="h-4 w-4" /></Button>
        </div>
        <div className="overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Title"><Input value={f.title ?? ""} onChange={(e) => set("title", e.target.value)} /></Field>
            <Field label="Slug (lowercase, dashes)"><Input value={f.slug ?? ""} onChange={(e) => set("slug", e.target.value)} className="font-mono" /></Field>
            <Field label="Database">
              <Select value={f.database} onValueChange={(v) => set("database", v as SqlDatabase)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{(Object.keys(DATABASE_LABELS) as SqlDatabase[]).map((d) => <SelectItem key={d} value={d}>{DATABASE_LABELS[d]}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Difficulty">
              <Select value={f.difficulty} onValueChange={(v) => set("difficulty", v as AdminSqlInput["difficulty"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["Easy", "Medium", "Hard"].map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Topics">
            <div className="flex flex-wrap gap-1.5">
              {topics.map((t) => {
                const on = f.topics?.includes(t)
                return (
                  <button key={t} type="button" onClick={() => set("topics", on ? f.topics!.filter((x) => x !== t) : [...(f.topics ?? []), t])}
                    className={cn("chip", on ? "chip-primary" : "chip-neutral")}>{t}</button>
                )
              })}
            </div>
          </Field>
          <Field label="Question (say which columns, and the order and tie-break when order matters)">
            <Textarea rows={3} value={f.question ?? ""} onChange={(e) => set("question", e.target.value)} />
          </Field>
          <Field label="Hint (optional)"><Textarea rows={2} value={f.hint ?? ""} onChange={(e) => set("hint", e.target.value)} /></Field>
          <Field label="Solution (run to get the expected result students see)">
            <Textarea rows={5} value={f.solution ?? ""} onChange={(e) => set("solution", e.target.value)} className="font-mono text-xs" />
          </Field>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm"><Switch checked={!!f.order_matters} onCheckedChange={(v) => set("order_matters", v)} /> Row order is checked</label>
            <label className="flex items-center gap-2 text-sm"><Switch checked={f.is_active !== false} onCheckedChange={(v) => set("is_active", v)} /> Shown to students</label>
            <Field label="Points (empty = by level)" inline>
              <Input type="number" min={1} max={100} className="w-24 h-8" value={f.points ?? ""}
                onChange={(e) => set("points", e.target.value === "" ? null : Number(e.target.value))} />
            </Field>
          </div>
          <div className="space-y-2">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={tryIt} disabled={trying || !f.solution}>
              {trying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />} Run the solution
            </Button>
            {typeof preview === "string" ? <p className="text-sm text-danger font-mono">{preview}</p>
              : preview && <ResultTable columns={preview.columns} rows={preview.rows.slice(0, 50)} className="max-h-64" />}
          </div>
        </div>
        <div className="flex justify-end gap-2 px-5 py-3 border-t border-border flex-shrink-0">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}Save</Button>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children, inline }: { label: string; children: React.ReactNode; inline?: boolean }) {
  return (
    <label className={cn("block", inline && "flex items-center gap-2")}>
      <span className={cn("text-xs font-semibold text-soft-foreground", !inline && "block mb-1")}>{label}</span>
      {children}
    </label>
  )
}
