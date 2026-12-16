"use client"

import { Plus, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { NumberInput } from "@/components/exams/number-input"
import { TEST_STATE, type CodeTest, type Signature, type TestResult } from "@/lib/exam-code"

/** A test while it is being written: every value is the text in its box. */
export interface DraftTest { key: number; args: string[]; input: string; expected: string; hidden: boolean; weight: number | null }

let keys = 0
export const newTest = (inputs: number, hidden: boolean): DraftTest =>
  ({ key: ++keys, args: Array(inputs).fill(""), input: "", expected: "", hidden, weight: hidden ? 1 : 0 })

const show = (value: unknown, type: string) =>
  value === null || value === undefined ? "" : JSON.stringify(value).length > 5000 ? JSON.stringify(value) : type === "str" && typeof value === "string" ? JSON.stringify(value) : JSON.stringify(value).replace(/,(?=\S)/g, (m, at, s) => inText(s, at) ? m : ", ")
/** Is this place of a JSON text inside quotes? */
function inText(json: string, at: number) {
  let open = false
  for (let i = 0; i < at; i++) {
    if (json[i] === "\\") i++
    else if (json[i] === '"') open = !open
  }
  return open
}

export const toDraft = (t: CodeTest, signature: Signature | null): DraftTest => ({
  key: ++keys, hidden: t.hidden, weight: t.weight, input: t.input ?? "",
  args: signature ? signature.params.map((p, n) => show(t.args?.[n], p.type)) : [],
  expected: signature ? show(t.expected, signature.returns) : String(t.expected ?? ""),
})

/** What was typed, as a value. A text may be typed without quotes. Throws with a message. */
function read(text: string, type: string, label: string): unknown {
  const typed = text.trim()
  try {
    const value = JSON.parse(typed)
    if (type !== "str" || typeof value === "string") return value
  } catch {
    if (type !== "str") {
      throw new Error(typed ? `${label}: "${typed.slice(0, 40)}" can't be read. Write it like ${EXAMPLE(type)}` : `${label} is empty`)
    }
  }
  return text
}

const EXAMPLE = (type: string): string => {
  const one = { int: "5", long: "5", float: "2.5", bool: "true", str: '"abc"' }[type.replace(/\[\]/g, "")] ?? "5"
  return type.endsWith("[][]") ? `[[${one}, ${one}], [${one}]]` : type.endsWith("[]") ? `[${one}, ${one}]` : one
}

/** For the server. `partly`: an empty expected answer is allowed, for filling it in from the solution. */
export const toTest = (t: DraftTest, n: number, signature: Signature | null, partly = false): CodeTest => ({
  hidden: t.hidden, weight: t.weight ?? 0,
  ...(signature ? { args: signature.params.map((p, i) => read(t.args[i] ?? "", p.type, `Test ${n + 1}, ${p.name}`)) } : { input: t.input }),
  expected: partly && !t.expected.trim() ? null : signature ? read(t.expected, signature.returns, `Test ${n + 1}, expected answer`) : t.expected,
})

export function ProblemTests({ tests, signature, results, onChange }: {
  tests: DraftTest[]
  signature: Signature | null
  /** Of the last run of the solution, by test key */
  results: Map<number, TestResult>
  onChange: (tests: DraftTest[]) => void
}) {
  const set = (key: number, patch: Partial<DraftTest>) => onChange(tests.map((t) => (t.key === key ? { ...t, ...patch } : t)))
  return (
    <div className="space-y-3">
      <ol className="space-y-3">
        {tests.map((t, n) => {
          const result = results.get(t.key)
          return (
            <li key={t.key} className="space-y-3 rounded-lg border border-border p-4">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <span className="text-sm font-medium text-foreground">Test {n + 1}</span>
                <div className="flex items-center gap-2">
                  <Switch id={`hidden-${t.key}`} checked={!t.hidden} onCheckedChange={(on) => set(t.key, { hidden: !on })} />
                  <Label htmlFor={`hidden-${t.key}`}>Students can see it</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor={`weight-${t.key}`}>Points</Label>
                  <NumberInput id={`weight-${t.key}`} className="h-8 w-16 bg-secondary/50" value={t.weight} onChange={(weight) => set(t.key, { weight })} />
                </div>
                {result && <Badge variant="outline" className={TEST_STATE[result.state].className}>{TEST_STATE[result.state].label} · {result.ms} ms</Badge>}
                <Button type="button" size="icon" variant="ghost" className="ml-auto h-8 w-8 hover:text-danger" disabled={tests.length === 1}
                  aria-label={`Remove test ${n + 1}`} onClick={() => onChange(tests.filter((x) => x.key !== t.key))}><Trash2 className="h-4 w-4" /></Button>
              </div>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                <div className="space-y-3">
                  {signature ? signature.params.map((p, i) => (
                    <div key={i} className="space-y-1.5">
                      <Label htmlFor={`arg-${t.key}-${i}`} className="font-mono text-xs">{p.name || `input ${i + 1}`}</Label>
                      <Input id={`arg-${t.key}-${i}`} className="bg-secondary/50 font-mono" placeholder={EXAMPLE(p.type)} value={t.args[i] ?? ""}
                        onChange={(e) => set(t.key, { args: signature.params.map((_, k) => (k === i ? e.target.value : t.args[k] ?? "")) })} />
                    </div>
                  )) : (
                    <div className="space-y-1.5">
                      <Label htmlFor={`input-${t.key}`}>Input</Label>
                      <Textarea id={`input-${t.key}`} rows={3} className="bg-secondary/50 font-mono" value={t.input} onChange={(e) => set(t.key, { input: e.target.value })} />
                    </div>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`expected-${t.key}`}>{signature ? "Expected answer" : "Expected output"}</Label>
                  {signature
                    ? <Input id={`expected-${t.key}`} className="bg-secondary/50 font-mono" placeholder={EXAMPLE(signature.returns)} value={t.expected} onChange={(e) => set(t.key, { expected: e.target.value })} />
                    : <Textarea id={`expected-${t.key}`} rows={3} className="bg-secondary/50 font-mono" value={t.expected} onChange={(e) => set(t.key, { expected: e.target.value })} />}
                  {result?.state === "wrong" && (
                    <p className="break-words text-xs text-danger">
                      Your solution gave <code className="font-mono">{signature ? show(result.value, signature.returns) : String(result.value)}</code>{" "}
                      <button type="button" className="underline" onClick={() => set(t.key, { expected: signature ? show(result.value, signature.returns) : String(result.value) })}>Use it</button>
                    </p>
                  )}
                  {result?.error && <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-danger">{result.error}</pre>}
                  {result?.printed && signature && <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-muted-foreground">Printed: {result.printed}</pre>}
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      <Button type="button" variant="outline" size="sm" className="border-border" onClick={() => onChange([...tests, newTest(signature?.params.length ?? 0, true)])}>
        <Plus className="h-4 w-4 mr-1" />Add test
      </Button>
    </div>
  )
}

/** Values the solution returned, put where an expected answer is still empty. */
export const fillExpected = (tests: DraftTest[], results: Map<number, TestResult>, signature: Signature | null) =>
  tests.map((t) => {
    const r = results.get(t.key)
    return t.expected.trim() || r?.state !== "ok" ? t : { ...t, expected: signature ? show(r.value, signature.returns) : String(r.value) }
  })
