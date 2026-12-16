"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Loader2, Play, Plus, Trash2, Wand2 } from "lucide-react"
import { toast } from "sonner"
import { EditorLoadError, EditorLoading, SaveBar, useLeaveGuard } from "@/components/admin/editor-page"
import { TextField } from "@/components/admin/text-field"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { CodeEditor } from "@/components/exams/code-editor"
import { TestedBadge } from "@/components/exams/coding-tab"
import { ImageField } from "@/components/exams/image-field"
import { NumberInput } from "@/components/exams/number-input"
import { fillExpected, newTest, ProblemTests, toDraft, toTest, type DraftTest } from "@/components/exams/problem-tests"
import { CODING } from "@/components/exams/question-filters"
import { DIFFICULTIES, errorText, useExamBase, useExamMeta, useSettled, type Difficulty } from "@/lib/exams"
import { LANGUAGE_NAMES, LANGUAGES, VALUE_TYPES, type Language, type ProblemCode, type Signature, type TestResult } from "@/lib/exam-code"
import api from "@/lib/api"

interface Draft {
  title: string; topic: string; sub_topic: string; difficulty: Difficulty; question: string; image_url: string | null; explanation: string
  code: Omit<ProblemCode, "tests">
  tests: DraftTest[]
}

const FIRST: Signature = { name: "", params: [{ name: "", type: "int[]" }], returns: "int" }
const empty = (): Draft => ({
  title: "", topic: "", sub_topic: "", difficulty: "Medium", question: "", image_url: null, explanation: "",
  code: {
    signature: FIRST, order: "exact", tolerance: 0, marking: "per_test", time_ms: 2000, memory_mb: 256, languages: LANGUAGES,
    constraints: "", solution: { language: "python", code: "" }, overrides: {},
  },
  tests: [newTest(1, false), newTest(1, true)],
})

const fromServer = (q: any): Draft => {
  const { tests, tested: _, ...code } = q.code
  return {
    title: q.title, topic: q.topic, sub_topic: q.sub_topic ?? "", difficulty: q.difficulty, question: q.question, image_url: q.image_url,
    explanation: q.explanation ?? "", code, tests: tests.map((t: any) => toDraft(t, code.signature)),
  }
}

/** Throws with a message when a value in a test can't be read. */
const codeBody = (d: Draft, partly = false): ProblemCode => ({ ...d.code, tests: d.tests.map((t, n) => toTest(t, n, d.code.signature, partly)) })
const withoutKeys = (d: Draft) => JSON.stringify({ ...d, tests: d.tests.map(({ key: _, ...t }) => t) })

interface Report { passed: boolean; compile_error: string | null; results: TestResult[]; languages?: { key: Language; name: string; error: string | null }[] }

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <GlassCard className="space-y-4">
      <div>
        <h2 className="font-semibold text-foreground">{title}</h2>
        {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </GlassCard>
  )
}

function Choice({ id, label, value, options, onChange, hint }: {
  id: string; label: string; value: string; options: [string, string][]; onChange: (v: string) => void; hint?: string
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent>{options.map(([v, text]) => <SelectItem key={v} value={v}>{text}</SelectItem>)}</SelectContent>
      </Select>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function SignatureForm({ value, onChange }: {
  value: Signature
  /** `removed`: the place of an input that was taken away */
  onChange: (s: Signature, removed?: number) => void
}) {
  const [line, setLine] = useState("")
  const [reading, setReading] = useState(false)
  const readLine = async () => {
    setReading(true)
    try {
      onChange((await api.post("/exam-bank/coding/signature", { line })).data)
      setLine("")
    } catch (err) {
      toast.error(errorText(err, "Could not read that line"))
    } finally {
      setReading(false)
    }
  }
  const setParam = (n: number, patch: Partial<Signature["params"][number]>) =>
    onChange({ ...value, params: value.params.map((p, i) => (i === n ? { ...p, ...patch } : p)) })
  const type = (id: string, label: string, current: string, set: (t: string) => void) => (
    <Select value={current} onValueChange={set}>
      <SelectTrigger id={id} aria-label={label} className="w-full sm:w-56"><SelectValue /></SelectTrigger>
      <SelectContent>{VALUE_TYPES.map(([v, text]) => <SelectItem key={v} value={v}>{text}</SelectItem>)}</SelectContent>
    </Select>
  )
  return (
    <div className="space-y-4">
      <div className="space-y-1.5 rounded-lg bg-secondary/40 p-4">
        <Label htmlFor="sig-line">Quick way: paste a Python line</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input id="sig-line" className="bg-background font-mono" placeholder="def two_sum(nums: list[int], target: int) -> list[int]" value={line} onChange={(e) => setLine(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && line.trim()) { e.preventDefault(); readLine() } }} />
          <Button type="button" variant="outline" className="border-border" disabled={!line.trim() || reading} onClick={readLine}><Wand2 className="h-4 w-4 mr-2" />Fill in</Button>
        </div>
      </div>
      <TextField id="sig-name" label="Function name" className="font-mono" placeholder="two_sum" value={value.name} maxLength={50} onChange={(e) => onChange({ ...value, name: e.target.value })}
        hint="Python uses this name. The others use it as twoSum" />
      <div className="space-y-2">
        <p className="text-sm font-medium text-foreground">Inputs</p>
        {value.params.map((p, n) => (
          <div key={n} className="flex flex-col gap-2 sm:flex-row">
            <Input aria-label={`Name of input ${n + 1}`} className="bg-secondary/50 font-mono sm:flex-1" placeholder="nums" value={p.name} maxLength={50} onChange={(e) => setParam(n, { name: e.target.value })} />
            <div className="flex gap-2">
              {type(`sig-type-${n}`, `Type of input ${n + 1}`, p.type, (t) => setParam(n, { type: t }))}
              <Button type="button" size="icon" variant="ghost" className="hover:text-danger" aria-label={`Remove input ${n + 1}`}
                onClick={() => onChange({ ...value, params: value.params.filter((_, i) => i !== n) }, n)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        ))}
        {value.params.length < 8 && (
          <Button type="button" variant="outline" size="sm" className="border-border" onClick={() => onChange({ ...value, params: [...value.params, { name: "", type: "int" }] })}>
            <Plus className="h-4 w-4 mr-1" />Add input
          </Button>
        )}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="sig-returns">Answer it returns</Label>
        {type("sig-returns", "Type of the answer", value.returns, (returns) => onChange({ ...value, returns }))}
      </div>
    </div>
  )
}

type Generated = Partial<Record<Language, { starter: string; driver: string | null }>>

/** Starter and driver code, made by the system for every language, and changed by hand only where needed. */
function GeneratedCode({ code, onChange }: { code: Draft["code"]; onChange: (o: ProblemCode["overrides"]) => void }) {
  const [made, setMade] = useState<Generated | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [language, setLanguage] = useState<Language>(code.languages[0] ?? "python")
  const shown = code.languages.includes(language) ? language : code.languages[0]
  const signature = useSettled(JSON.stringify(code.signature), 500)
  useEffect(() => {
    let stale = false
    api.post("/exam-bank/coding/starter", { signature: JSON.parse(signature) })
      .then((r) => { if (!stale) { setMade(r.data); setProblem(null) } })
      .catch((err) => { if (!stale) { setMade(null); setProblem(errorText(err, "Could not make the code")) } })
    return () => { stale = true }
  }, [signature])
  if (!shown) return null
  const own = code.overrides[shown] ?? {}
  const set = (part: "starter" | "driver", text: string | undefined) => {
    const { [part]: _, ...rest } = own
    const { [shown]: __, ...others } = code.overrides
    const next = text === undefined ? rest : { ...rest, [part]: text }
    onChange(Object.keys(next).length ? { ...others, [shown]: next } : others)
  }
  const box = (part: "starter" | "driver", title: string, hint: string) => {
    const automatic = made?.[shown]?.[part]
    const changed = own[part] !== undefined
    if (!changed && automatic === null) return null
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium text-foreground">{title}</p>
          <Badge variant="outline" className={changed ? "chip chip-warning" : "chip chip-neutral"}>{changed ? "Changed by hand" : "Automatic"}</Badge>
          <Button type="button" size="sm" variant="ghost" className="ml-auto" disabled={!changed && !automatic}
            onClick={() => set(part, changed ? undefined : automatic!)}>{changed ? "Use the automatic one" : "Change by hand"}</Button>
        </div>
        <p className="text-xs text-muted-foreground">{changed ? "It no longer follows changes to the function. Keep the names and types the same." : hint}</p>
        <CodeEditor key={`${shown}-${part}-${changed}`} label={`${title}, ${LANGUAGE_NAMES[shown]}`} language={shown} height={part === "starter" ? 220 : 300} readOnly={!changed}
          value={own[part] ?? automatic ?? ""} onChange={(text) => changed && set(part, text)} />
      </div>
    )
  }
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Language">
        {code.languages.map((l) => (
          <Button key={l} type="button" size="sm" variant={l === shown ? "default" : "outline"} className={l === shown ? "" : "border-border"} aria-pressed={l === shown} onClick={() => setLanguage(l)}>
            {LANGUAGE_NAMES[l]}{code.overrides[l] && " *"}
          </Button>
        ))}
      </div>
      {problem && <p className="text-sm text-muted-foreground">Complete the function above to see the code. {problem}.</p>}
      {box("starter", "Starter code", "What students see when they open the problem.")}
      {box("driver", "Driver code", "Runs the student's function on each test. Students never see it.")}
    </div>
  )
}

/** Write a coding problem, test it, and fix it. `id` "new" = not saved yet. */
export function ProblemEditor() {
  // State, not the address: after the first save the address gets the new id, and the page must stay as it is
  const [id, setId] = useState(useParams<{ id: string }>().id)
  const router = useRouter()
  const base = useExamBase()
  const list = `${base}?tab=coding`
  const { meta } = useExamMeta()
  const [saved, setSaved] = useState<Draft | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [tested, setTested] = useState(false)
  const [papers, setPapers] = useState<string[]>([])
  const [failed, setFailed] = useState<string | null>(null)
  const [busy, setBusy] = useState<"run" | "save" | null>(null)
  const [uploading, setUploading] = useState(false)
  const [report, setReport] = useState<(Report & { keys: number[] }) | null>(null)

  const created = useRef(false)          // just saved for the first time: nothing to load
  const load = useCallback(() => {
    if (created.current) { created.current = false; return }
    setFailed(null)
    if (id === "new") { const d = empty(); setSaved(d); setDraft(d); return }
    api.get(`/exam-bank/questions/${id}`).then((r) => {
      const d = fromServer(r.data)
      setSaved(d); setDraft(d); setTested(!!r.data.code.tested); setPapers(r.data.ready_papers)
    }).catch((err) => setFailed(err?.response?.status === 404 ? "This problem no longer exists." : "Could not load the problem."))
  }, [id])
  useEffect(load, [load])

  const dirty = useMemo(() => !!draft && !!saved && withoutKeys(draft) !== withoutKeys(saved), [draft, saved])
  const guard = useLeaveGuard(dirty, () => router.push(list))
  const results = useMemo(() => new Map((report?.results ?? []).map((r, n) => [report!.keys[n], r])), [report])

  if (failed) return <EditorLoadError message={failed} onBack={() => router.push(list)} onRetry={load} />
  if (!draft || !saved) return <EditorLoading />

  const { code } = draft
  const set = (patch: Partial<Draft>) => setDraft((d) => d && { ...d, ...patch })
  const setCode = (patch: Partial<Draft["code"]>) => setDraft((d) => d && { ...d, code: { ...d.code, ...patch } })
  const ready = meta?.compiler_ready ?? true
  const visible = draft.tests.filter((t) => !t.hidden).length

  /** Anything typed in a test that can't be read is said before it is sent. */
  const body = (partly = false) => {
    try { return codeBody(draft, partly) } catch (e) { toast.error((e as Error).message); return null }
  }

  const runSolution = async () => {
    const full = body(true)
    if (!full) return
    setBusy("run")
    try {
      const { data } = await api.post<Report>("/exam-bank/coding/run", { code: full }, { timeout: 110_000 })
      const keys = draft.tests.map((t) => t.key)
      const next = { ...data, passed: !data.compile_error && data.results.every((r) => r.state === "ok"), keys }
      setReport(next)
      setDraft((d) => d && { ...d, tests: fillExpected(d.tests, new Map(data.results.map((r, n) => [keys[n], r])), d.code.signature) })
      if (next.passed) toast.success("Your solution passes every test")
      else toast.error(data.compile_error ? "Your solution has an error" : "Your solution doesn't pass every test")
    } catch (err) {
      toast.error(errorText(err, "Could not run the solution"))
    } finally {
      setBusy(null)
    }
  }

  const save = async () => {
    const full = body()
    if (!full) return
    setBusy("save")
    try {
      const { tests: _, code: __, ...fields } = draft
      const payload = { ...fields, kind: "coding", code: full }
      const { data } = id === "new" ? await api.post("/exam-bank/questions", payload) : await api.patch(`/exam-bank/questions/${id}`, payload)
      setSaved(draft)
      setTested(!!data.code.tested)
      if (id === "new") { created.current = true; window.history.replaceState(null, "", `${base}/coding/${data.id}`) }
      if (!ready) {
        toast.success("Saved. It still has to be tested when the compiler server is connected")
      } else if (!data.code.tested) {
        try {
          const test = (await api.post(`/exam-bank/questions/${data.id}/test`, null, { timeout: 170_000 })).data
          setReport({ ...test, keys: draft.tests.map((t) => t.key) })
          setTested(test.passed)
          if (test.passed) toast.success("Saved and tested. It can be used in papers")
          else toast.error("Saved, but it doesn't pass its own tests yet", { description: "See the check at the top of the page." })
        } catch (err) {
          toast.error(`Saved, but not tested: ${errorText(err, "try again in a minute")}`)
        }
      } else toast.success("Saved")
      if (id === "new") setId(String(data.id))
    } catch (err) {
      toast.error(errorText(err, "Could not save the problem"))
    } finally {
      setBusy(null)
    }
  }

  const testAgain = async () => {
    setBusy("save")
    try {
      const test = (await api.post(`/exam-bank/questions/${id}/test`, null, { timeout: 170_000 })).data
      setReport({ ...test, keys: draft.tests.map((t) => t.key) })
      setTested(test.passed)
      if (test.passed) toast.success("It passes every test")
    } catch (err) {
      toast.error(errorText(err, "Could not test the problem"))
    } finally {
      setBusy(null)
    }
  }

  const broken = report?.languages?.filter((l) => l.error) ?? []
  const wrong = report?.results.filter((r) => r.state !== "ok").length ?? 0

  return (
    <div className="space-y-6">
      <div>
        {guard.leave("Coding problems")}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold font-serif text-foreground">{id === "new" ? "New coding problem" : saved.title}</h1>
          {id !== "new" && <TestedBadge tested={tested && !dirty} />}
          {id !== "new" && !tested && !dirty && ready && (
            <Button size="sm" variant="outline" className="border-border" disabled={!!busy} onClick={testAgain}>
              {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Test it
            </Button>
          )}
        </div>
        {papers.length > 0 && (
          <p className="mt-2 text-sm text-warning">Used in ready papers: {papers.join(", ")}. They all get your change. Exams already created keep their own copy.</p>
        )}
      </div>

      {report && !report.passed && (
        <GlassCard role="alert" className="space-y-3 border-danger/40">
          <h2 className="font-semibold text-foreground">{report.compile_error ? "The correct solution doesn't compile" : wrong ? `The correct solution fails ${wrong} of ${report.results.length} tests` : "Starter code doesn't compile"}</h2>
          {report.compile_error && <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-danger">{report.compile_error}</pre>}
          {wrong > 0 && <p className="text-sm text-muted-foreground">See each test below.</p>}
          {broken.map((l) => (
            <div key={l.key}>
              <p className="text-sm font-medium text-foreground">{l.name}</p>
              <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-danger">{l.error}</pre>
            </div>
          ))}
        </GlassCard>
      )}

      <fieldset disabled={!!busy} className="min-w-0 space-y-6">
        <Card title="1. The problem">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField id="p-title" label="Title" maxLength={200} placeholder="Two sum" value={draft.title} onChange={(e) => set({ title: e.target.value })} />
            <Choice id="p-level" label="Level" value={draft.difficulty} options={DIFFICULTIES.map((d) => [d, d])} onChange={(v) => set({ difficulty: v as Difficulty })} />
            <TextField id="p-topic" label="Topic" maxLength={100} placeholder="Arrays" list="p-topics" autoComplete="off" value={draft.topic} onChange={(e) => set({ topic: e.target.value })} />
            <datalist id="p-topics">{(meta?.topics ?? []).filter((t) => t.category === CODING).map((t) => <option key={t.topic} value={t.topic} />)}</datalist>
            <TextField id="p-sub" label="Sub-topic (optional)" maxLength={100} value={draft.sub_topic} onChange={(e) => set({ sub_topic: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-text">What the student has to do</Label>
            <Textarea id="p-text" rows={8} maxLength={15000} className="bg-secondary/50" value={draft.question} onChange={(e) => set({ question: e.target.value })} />
            <p className="text-xs text-muted-foreground">**bold**, `code`, lists and tables work. Examples are added from the tests students can see.</p>
          </div>
          <ImageField value={draft.image_url} onChange={(image_url) => set({ image_url })} onBusy={setUploading} />
          <div className="space-y-1.5">
            <Label htmlFor="p-limits">Limits of the inputs (optional)</Label>
            <Textarea id="p-limits" rows={2} maxLength={3000} className="bg-secondary/50" placeholder="- 2 to 10,000 numbers" value={code.constraints} onChange={(e) => setCode({ constraints: e.target.value })} />
          </div>
        </Card>

        <Card title={code.signature ? "2. The function" : "2. The program"} hint={code.signature ? "Write it once. Starter code for every language is made from it." : "Each test gives it an input and checks what it prints."}>
          <Choice id="p-mode" label="Students write" value={code.signature ? "function" : "io"} options={[["function", "A function"], ["io", "A whole program that reads input and prints output"]]}
            onChange={(v) => { setDraft({ ...draft, code: { ...code, signature: v === "io" ? null : FIRST, overrides: {} }, tests: [newTest(1, false), newTest(1, true)] }); setReport(null) }}
            hint={draft.tests.some((t) => t.input || t.args.some(Boolean)) ? "Changing this clears the tests" : undefined} />
          {code.signature && <SignatureForm value={code.signature} onChange={(signature, removed) => setDraft((d) => d && {
            ...d, code: { ...d.code, signature },
            // A test's values are in the order of the inputs: the removed input takes its values along
            tests: removed === undefined ? d.tests : d.tests.map((t) => ({ ...t, args: t.args.filter((_, i) => i !== removed) })),
          })} />}
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Languages students may use</p>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {LANGUAGES.map((l) => (
                <label key={l} htmlFor={`lang-${l}`} className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                  <Checkbox id={`lang-${l}`} checked={code.languages.includes(l)} disabled={code.languages.length === 1 && code.languages[0] === l}
                    onCheckedChange={(on) => {
                      const languages = LANGUAGES.filter((x) => (x === l ? on === true : code.languages.includes(x)))
                      setCode({ languages, ...(!languages.includes(code.solution.language) && { solution: { ...code.solution, language: languages[0] } }) })
                    }} />
                  {LANGUAGE_NAMES[l]}
                </label>
              ))}
            </div>
          </div>
        </Card>

        <Card title="3. The correct solution" hint="In one language only. It proves the tests are right, and students see it when the exam shows answers.">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-full sm:w-48">
              <Choice id="p-language" label="Language" value={code.solution.language} options={code.languages.map((l) => [l, LANGUAGE_NAMES[l]])}
                onChange={(v) => setCode({ solution: { ...code.solution, language: v as Language } })} />
            </div>
            <StarterButton code={code} onUse={(text) => setCode({ solution: { ...code.solution, code: text } })} />
          </div>
          <CodeEditor label="The correct solution" language={code.solution.language} height={320} value={code.solution.code} onChange={(text) => setCode({ solution: { ...code.solution, code: text } })} />
        </Card>

        <Card title="4. Tests" hint={`Shown to students: ${visible}. Hidden: ${draft.tests.length - visible}. Leave an expected answer empty and run the solution to fill it in.`}>
          <ProblemTests tests={draft.tests} signature={code.signature} results={results} onChange={(tests) => set({ tests })} />
          {visible === 0 && <p className="text-sm text-warning">Students see no example. Let them see at least one test.</p>}
          {visible === draft.tests.length && <p className="text-sm text-warning">No test is hidden, so a student can write the answers straight into the code.</p>}
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <Button type="button" variant="outline" className="border-border" disabled={!ready || !code.solution.code.trim()} onClick={runSolution}>
              {busy === "run" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}Run the solution
            </Button>
            {!ready && <p className="text-xs text-muted-foreground">The compiler server is not connected yet</p>}
          </div>
        </Card>

        <Card title="5. Marks and limits">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Choice id="p-marking" label="Marks" value={code.marking} options={[["per_test", "For each test passed, by its points"], ["all", "All or nothing"]]} onChange={(v) => setCode({ marking: v as ProblemCode["marking"] })} />
            {code.signature && <Choice id="p-order" label="Order of a list answer" value={code.order} options={[["exact", "Must be the same"], ["any", "Any order"], ["deep", "Any order, also in the lists inside it"]]}
              onChange={(v) => setCode({ order: v as ProblemCode["order"] })} />}
            <Choice id="p-tolerance" label="Decimal numbers may differ by" value={String(code.tolerance)} options={[["0", "Nothing (only rounding)"], ["0.000001", "0.000001"], ["0.0001", "0.0001"], ["0.01", "0.01"], ["0.1", "0.1"]]}
              onChange={(v) => setCode({ tolerance: Number(v) })} />
            <div className="space-y-1.5">
              <Label htmlFor="p-time">Time for one test (seconds)</Label>
              <NumberInput id="p-time" decimals className="bg-secondary/50" value={code.time_ms === null ? null : code.time_ms / 1000} onChange={(s) => setCode({ time_ms: s === null ? null : Math.round(s * 1000) })} />
              <p className="text-xs text-muted-foreground">For C++. Java and JavaScript get 2 times, Python 3 times as long</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-memory">Memory (MB)</Label>
              <NumberInput id="p-memory" className="bg-secondary/50" value={code.memory_mb} onChange={(memory_mb) => setCode({ memory_mb })} />
            </div>
          </div>
        </Card>

        <Card title="6. Starter and driver code" hint="Made by the system. Most problems need no change here.">
          <GeneratedCode code={code} onChange={(overrides) => setCode({ overrides })} />
        </Card>

        <Card title="7. Explanation (optional)" hint="Shown with the solution when the exam shows answers.">
          <Textarea aria-label="Explanation" rows={4} maxLength={5000} className="bg-secondary/50" value={draft.explanation} onChange={(e) => set({ explanation: e.target.value })} />
        </Card>
      </fieldset>

      <SaveBar summary={busy === "save" ? "Saving and testing. This can take a minute" : `${draft.tests.length} tests, ${code.languages.length} language${code.languages.length === 1 ? "" : "s"}`}
        dirty={dirty} saving={!!busy || uploading} saveLabel={ready ? "Save and test" : "Save"} onDiscard={() => { setDraft(saved); setReport(null) }} onSave={save} />
      {guard.dialog}
    </div>
  )
}

/** Puts the empty function in the solution box, so the author can begin like a student. */
function StarterButton({ code, onUse }: { code: Draft["code"]; onUse: (text: string) => void }) {
  if (code.solution.code.trim()) return null
  const use = () => api.post("/exam-bank/coding/starter", { signature: code.signature })
    .then((r) => onUse(r.data[code.solution.language].starter))
    .catch((err) => toast.error(errorText(err, "Complete the function first")))
  return <Button type="button" variant="outline" className="border-border" onClick={use}>Begin with the starter code</Button>
}
