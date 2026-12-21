"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { AlertTriangle, Check, CheckCircle2, Loader2, Pencil, Sparkles, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { QuestionDialog } from "@/components/exams/question-dialog"
import { QuestionText } from "@/components/exams/question-text"
import { errorText, type ExamMeta, type ExamQuestion } from "@/lib/exams"
import api from "@/lib/api"
import { cn } from "@/lib/utils"

interface Family {
  question: ExamQuestion
  variants: ExamQuestion[]
  job: { status: "running" | "done" | "error"; asked: number; made: number; reason: string | null; is_test: boolean } | null
  available: boolean
  can_vary: boolean
}
const ASK_MS = 4000
const letter = (i: number) => String.fromCharCode(65 + i)
/** AI's second look found the same answer, and nobody changed the text since. */
export const isConfirmed = (q: ExamQuestion) => !!q.ai_check?.agrees && !q.ai_check.edited

/** What the second look, made without seeing the answer, says about this draft. */
export function SecondLook({ q }: { q: ExamQuestion }) {
  const c = q.ai_check
  if (!c) return null
  if (isConfirmed(q)) return <p className="flex gap-1.5 text-xs text-success"><CheckCircle2 className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />Solved a second time without the key: same answer</p>
  return (
    <p className="flex gap-1.5 text-xs text-warning">
      <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
      {c.edited ? "Changed after the second look. Check the answer yourself."
        : c.missing ? "The second look could not be made. Check the answer yourself."
        : c.answer === null ? "The second look found no single correct option. Check it yourself."
        : `The second look got ${letter(c.answer)}, not ${letter(q.correct_index ?? 0)}. Check it yourself.`}
    </p>
  )
}

function Card({ q, first, children }: { q: ExamQuestion; first?: boolean; children?: React.ReactNode }) {
  return (
    <li className={cn("space-y-3 rounded-lg border p-4 text-sm", first ? "border-primary/30 bg-primary/5" : "border-border bg-secondary/30")}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className={cn("chip", first ? "chip-primary" : q.is_draft ? "chip-warning" : "chip-success")}>{first ? "The original" : q.is_draft ? "Draft" : q.is_active ? "Approved" : "Retired"}</Badge>
        {!first && q.is_draft && <SecondLook q={q} />}
      </div>
      <QuestionText text={q.question} image={q.image_url} />
      <ol className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {q.options.map((o, i) => (
          <li key={i} className={cn("flex gap-2 rounded-md border px-3 py-1.5", i === q.correct_index ? "border-success/40 bg-success/10 text-foreground" : "border-border text-soft-foreground")}>
            <span className="font-medium">{letter(i)}</span><span className="min-w-0 break-words">{o}</span>{i === q.correct_index && <Check className="ml-auto h-4 w-4 shrink-0 text-success" aria-label="Answer" />}
          </li>
        ))}
      </ol>
      {q.explanation && <p className="text-soft-foreground"><span className="font-medium text-foreground">Explanation: </span>{q.explanation}</p>}
      {!first && q.is_draft && !isConfirmed(q) && q.ai_check?.why && !q.ai_check.edited && (
        <details className="text-xs text-muted-foreground"><summary className="cursor-pointer">How the second look worked it out</summary><p className="mt-1 whitespace-pre-wrap">{q.ai_check.why}</p></details>
      )}
      {children}
    </li>
  )
}

/** Versions of one bank question written by AI, and the drafts still to approve. */
export function VariantsDialog({ question, meta, onClose, onChanged }: {
  question: ExamQuestion; meta: ExamMeta | null; onClose: () => void; onChanged: () => void
}) {
  // A draft opens with the question it came from
  const id = question.variant_of_id ?? question.id
  const [family, setFamily] = useState<Family | null>(null)
  const [failed, setFailed] = useState(false)
  const [count, setCount] = useState("5")
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState<ExamQuestion | null>(null)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)
  const changed = useRef(onChanged)
  changed.current = onChanged

  const load = useCallback(() => api.get(`/exam-bank/questions/${id}/variants`).then((r) => { setFamily(r.data); setFailed(false); return r.data as Family })
    .catch(() => { setFailed(true); return null }), [id])
  useEffect(() => { load() }, [load])
  const writing = family?.job?.status === "running"
  useEffect(() => {
    if (!writing) return
    const timer = setInterval(() => { if (!document.hidden) load().then((f) => { if (f && f.job?.status !== "running") changed.current() }) }, ASK_MS)
    return () => clearInterval(timer)
  }, [writing, load])

  const act = async (action: Promise<unknown>, done: string) => {
    setConfirm(null)
    setBusy(true)
    try {
      await action
      toast.success(done)
      await load()
      onChanged()
    } catch (err) {
      toast.error(errorText(err, "Something went wrong. Please try again."))
    } finally {
      setBusy(false)
    }
  }
  const make = async () => {
    setBusy(true)
    try {
      setFamily((await api.post(`/exam-bank/questions/${id}/variants`, { count: Number(count) })).data)
    } catch (err) {
      toast.error(errorText(err, "Could not start. Please try again."))
    } finally {
      setBusy(false)
    }
  }
  const approve = (q: ExamQuestion, sure = false) => act(api.post(`/exam-bank/questions/${q.id}/approve`, { sure }), "Question approved")
  const job = family?.job

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-h-[92vh] overflow-y-auto border-border bg-popover sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-serif text-foreground"><Sparkles className="h-5 w-5 text-primary" aria-hidden />AI versions of a question</DialogTitle>
            <DialogDescription>AI writes the same question with other numbers and words. No paper can use a version until a person approves it.</DialogDescription>
          </DialogHeader>
          {failed && !family ? <p className="py-8 text-center text-sm text-muted-foreground">Could not load the question. <Button variant="link" className="px-1" onClick={load}>Try again</Button></p>
            : !family ? <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading" /></div>
            : (
              <div className="min-w-0 space-y-4">
                <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border p-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="v-count">How many</Label>
                    <Select value={count} onValueChange={setCount} disabled={writing}>
                      <SelectTrigger id="v-count" className="w-24"><SelectValue /></SelectTrigger>
                      <SelectContent>{Array.from({ length: 10 }, (_, i) => String(i + 1)).map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <Button onClick={make} disabled={busy || writing || !family.available || !family.can_vary}>
                    {writing || busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}{writing ? "Writing…" : "Write versions"}
                  </Button>
                  <p role="status" className="min-w-52 flex-1 text-xs text-muted-foreground">
                    {writing ? "Writing them, then solving each one again to check the answer. This takes a minute or two; you can close this."
                      : !family.can_vary ? "Versions can be made only from an approved question without a passage or a picture."
                      : !family.available ? "AI is switched off or not set up. The super admin can turn it on."
                      : job?.status === "error" ? "The last try did not work. Nothing was added; you can try again."
                      : job && job.made < job.asked ? `${job.made} of ${job.asked} were usable last time.`
                      : "Costs a little AI budget each time."}
                  </p>
                  {job?.is_test && <Badge variant="outline" className="chip chip-warning">AI test mode: example text</Badge>}
                </div>
                <ul className="space-y-3">
                  <Card q={family.question} first />
                  {family.variants.map((q) => (
                    <Card key={q.id} q={q}>
                      {q.is_draft && (
                        <div className="flex flex-wrap gap-2">
                          {meta?.can_publish && (
                            <Button size="sm" disabled={busy} onClick={() => (isConfirmed(q) ? approve(q) : setConfirm({
                              title: "Approve without a confirmed answer?", label: "I checked it, approve", tone: "warning", run: () => approve(q, true),
                              text: "The second look did not confirm this answer. Approve it only when you have worked it out yourself.",
                            }))}><Check className="mr-1.5 h-4 w-4" />Approve</Button>
                          )}
                          <Button size="sm" variant="outline" className="border-border" disabled={busy} onClick={() => setEditing(q)}><Pencil className="mr-1.5 h-3.5 w-3.5" />Edit</Button>
                          <Button size="sm" variant="ghost" className="text-danger hover:text-danger" disabled={busy} onClick={() => act(api.delete(`/exam-bank/questions/${q.id}`), "Draft deleted")}><Trash2 className="mr-1.5 h-3.5 w-3.5" />Delete</Button>
                        </div>
                      )}
                    </Card>
                  ))}
                </ul>
              </div>
            )}
        </DialogContent>
      </Dialog>
      {editing && <QuestionDialog question={editing} meta={meta} onClose={() => setEditing(null)} onSaved={() => { load(); onChanged() }} />}
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
    </>
  )
}
