"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { Download, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { ModalForm } from "@/components/modal-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Notes, type RowNote } from "@/components/exams/upload-questions-dialog"
import { errorText } from "@/lib/exams"
import api from "@/lib/api"

/** Every name a problem can have is in one of the two, except sub_topic, image_url and memory_mb. */
const TEMPLATE = `[
  {
    "title": "Add two numbers",
    "topic": "Basic logic",
    "difficulty": "Easy",
    "question": "Return the **sum** of two numbers.",
    "constraints": "- Both numbers are from -1,000 to 1,000",
    "function": "def add(a: int, b: int) -> int",
    "languages": ["python", "javascript", "java", "cpp", "c"],
    "solution": {
      "language": "python",
      "code": [
        "def add(a, b):",
        "    return a + b"
      ]
    },
    "tests": [
      {"args": [2, 3], "expected": 5, "hidden": false, "weight": 0},
      {"args": [-4, 4], "expected": 0, "hidden": true, "weight": 1},
      {"args": [1000, 1000], "expected": 2000, "hidden": true, "weight": 2}
    ],
    "order": "exact",
    "tolerance": 0,
    "marking": "per_test",
    "time_ms": 2000,
    "explanation": "Add them with +."
  },
  {
    "title": "Sum of a list (whole program)",
    "topic": "Input and output",
    "difficulty": "Easy",
    "question": "The first line has how many numbers there are. The second line has the numbers. Print their sum.",
    "solution": {
      "language": "python",
      "code": ["n = int(input())", "print(sum(int(x) for x in input().split()))"]
    },
    "tests": [
      {"input": ["3", "1 2 3"], "expected": "6", "hidden": false},
      {"input": ["2", "10 -4"], "expected": "6", "hidden": true}
    ]
  }
]
`

interface Result { added: number; to_test: { id: number; title: string }[]; skipped: RowNote[]; errors: RowNote[]; compiler_ready: boolean }
interface Tested { done: number; failed: { id: number; title: string; reason: string }[] }

/** Mounted only while open. Uploads, then tests the problems one after another. */
export function UploadCodingDialog({ onClose, onChanged }: { onClose: () => void; onChanged: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [tested, setTested] = useState<Tested>({ done: 0, failed: [] })
  const open = useRef(true)
  useEffect(() => { open.current = true; return () => { open.current = false } }, [])

  const total = result?.compiler_ready ? result.to_test.length : 0
  const testing = tested.done < total

  const testAll = async (problems: Result["to_test"]) => {
    for (const p of problems) {
      if (!open.current) break                 // closed: the rest stay "Not tested"
      let reason: string | null = null
      try {
        const { data } = await api.post(`/exam-bank/questions/${p.id}/test`, null, { timeout: 170_000 })
        const wrong = data.results.filter((r: { state: string }) => r.state !== "ok").length
        if (!data.passed) reason = data.compile_error ? "The solution doesn't compile" : wrong ? `The solution fails ${wrong} of ${data.results.length} tests` : "Starter code doesn't compile"
      } catch (err) {
        reason = errorText(err, "Could not be tested. Open it and test it again.")
      }
      setTested((t) => ({ done: t.done + 1, failed: reason ? [...t.failed, { ...p, reason }] : t.failed }))
    }
    onChanged()
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (result) return onClose()
    if (!file) { toast.error("Choose a JSON file"); return }
    const body = new FormData()
    body.append("file", file)
    setUploading(true)
    try {
      const { data } = await api.post<Result>("/exam-bank/coding/upload", body)
      setResult(data)
      onChanged()
      if (data.compiler_ready && data.to_test.length) testAll(data.to_test)
    } catch (err) {
      toast.error(errorText(err, "Could not upload the file"))
    } finally {
      setUploading(false)
    }
  }

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "application/json" }))
    const a = document.createElement("a")
    a.href = url
    a.download = "coding_problems_template.json"
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <ModalForm title="Upload coding problems" isOpen onClose={() => !uploading && onClose()} onSubmit={submit}
      isLoading={uploading} submitLabel={result ? (testing ? "Close" : "Done") : "Upload"}>
      {result ? (
        <div className="space-y-4">
          <p className="text-sm text-foreground"><span className="font-semibold">{result.added}</span> problem{result.added === 1 ? "" : "s"} added.</p>
          {total > 0 && (
            <div role="status" className="space-y-2">
              <p className="flex items-center gap-2 text-sm text-foreground">
                {testing && <Loader2 className="h-4 w-4 animate-spin" />}
                {testing ? `Testing ${tested.done + 1} of ${total}: ${result.to_test[tested.done].title}` : `${total - tested.failed.length} of ${total} passed their tests and can be used in papers.`}
              </p>
              <span className="block h-2 overflow-hidden rounded-full bg-secondary"><span className="block h-full rounded-full bg-primary" style={{ width: `${(100 * tested.done) / total}%` }} /></span>
              {testing && <p className="text-xs text-muted-foreground">If you close this, the rest stay &quot;Not tested&quot;. Upload the same file again to test them.</p>}
            </div>
          )}
          {!result.compiler_ready && result.to_test.length > 0 && (
            <p className="text-sm text-warning">They are not tested yet: the compiler server is not connected. Upload the same file again when it is.</p>
          )}
          {tested.failed.length > 0 && (
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">Added, but they can&apos;t be used yet ({tested.failed.length})</p>
              <ul className="max-h-40 overflow-y-auto rounded-lg border border-border divide-y divide-border text-xs">
                {tested.failed.map((p) => <li key={p.id} className="px-3 py-2 text-foreground">{p.title}<span className="block text-muted-foreground">{p.reason}</span></li>)}
              </ul>
            </div>
          )}
          <Notes title="Not added: fix and upload again" rows={result.errors} unit="Problem" />
          <Notes title="Skipped" rows={result.skipped} unit="Problem" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="coding-file">JSON file</Label>
            <Input id="coding-file" type="file" accept=".json" className="bg-secondary/50" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <Button type="button" variant="outline" size="sm" className="border-border" onClick={downloadTemplate}>
            <Download className="h-4 w-4 mr-2" />Download template
          </Button>
          <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
            <li><code>function</code> is one Python line with types. Starter code for every language is made from it. Without it, students write a whole program.</li>
            <li>Give one correct solution. It can be a list of lines.</li>
            <li>A test is hidden from students unless you write <code>&quot;hidden&quot;: false</code>.</li>
            <li>Up to 100 problems per file. Problems you already have are skipped.</li>
            <li>After the upload each problem is tested. Keep this window open until it is done.</li>
          </ul>
        </div>
      )}
    </ModalForm>
  )
}
