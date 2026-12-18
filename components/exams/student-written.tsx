"use client"

import { useCallback, useEffect, useState } from "react"
import { Loader2, Pencil, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { NumberInput } from "@/components/exams/number-input"
import { errorText, formatWhen, type WrittenTask } from "@/lib/exams"
import api from "@/lib/api"

interface CriterionRow { key: string; label: string; weight: number; score?: number; note?: string; guide?: string }
interface MarkResult {
  percent: number; criteria: CriterionRow[]; feedback: string | null; flags: string[]; by: "ai" | "rules" | "test"
  measured: { words: number; wpm?: number | null; long_pauses?: number | null; fluency?: number | null; accuracy?: number }
}
interface Mark {
  status: "queued" | "running" | "done" | "error"
  tries: number
  percent: number; earned: number
  changed_percent: number | null; changed_note: string | null; changed_at: string | null
  /** Only why, when the answer could not be marked */
  result: MarkResult | { reason: string } | null
}
interface Answer {
  question_id: number; kind: "essay" | "speaking"; question: string; task: WrittenTask
  criteria: CriterionRow[]; marks: number; text: string | null; words: number; mark: Mark | null
}

const FLAG: Record<string, string> = {
  too_short: "Too short to mark", off_topic: "Off the topic", asks_for_marks: "The answer tried to talk to the marker",
}
const STATUS: Record<Mark["status"], { label: string; className: string }> = {
  queued: { label: "Waiting to be marked", className: "chip chip-warning" },
  running: { label: "Being marked", className: "chip chip-warning" },
  done: { label: "Marked", className: "chip chip-success" },
  error: { label: "Could not be marked", className: "chip chip-danger" },
}

/** One student's essays and spoken answers, how the AI marked them, and the conductor's own mark. For staff. */
export function StudentWrittenDialog({ examId, userId, onClose, onChanged }: {
  examId: string; userId: number; onClose: () => void; onChanged: () => void
}) {
  const url = `/exam-results/exams/${examId}/students/${userId}/written`
  const [data, setData] = useState<{ name: string; answers: Answer[]; can_change: boolean } | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(() => { api.get(url).then((r) => { setData(r.data); setFailed(false) }).catch(() => setFailed(true)) }, [url])
  useEffect(load, [load])
  // Marking takes a few seconds: look again while something waits
  const waiting = data?.answers.some((a) => a.mark && (a.mark.status === "queued" || a.mark.status === "running"))
  useEffect(() => {
    if (!waiting) return
    const timer = setInterval(load, 5000)
    return () => clearInterval(timer)
  }, [waiting, load])

  const post = async (path: string, body?: object) => {
    try {
      const { data: reply } = await api.post(`${url}/${path}`, body)
      toast.success(reply.message ?? "Saved")
      load()
      onChanged()
      return true
    } catch (err) {
      toast.error(errorText(err, "Could not do this. Please try again."))
      return false
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border bg-popover sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-foreground">{data ? `Written answers by ${data.name}` : "Written answers"}</DialogTitle>
          <DialogDescription>
            Marked by AI. {data?.can_change ? "You can change any mark; the student sees your note." : "Whoever conducted the exam can change a mark."}
          </DialogDescription>
        </DialogHeader>
        {failed ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Could not load the answers. <button type="button" className="underline" onClick={load}>Try again</button></p>
        ) : !data ? (
          <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" /></div>
        ) : data.answers.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">This student had no essay or spoken questions.</p>
        ) : (
          <ol className="space-y-6">
            {data.answers.map((a, n) => (
              <WrittenAnswer key={a.question_id} number={n + 1} answer={a} canChange={data.can_change}
                onChange={(body) => post(String(a.question_id), body)} onAgain={() => post(`${a.question_id}/again`)} />
            ))}
          </ol>
        )}
      </DialogContent>
    </Dialog>
  )
}

function WrittenAnswer({ number, answer: a, canChange, onChange, onAgain }: {
  number: number; answer: Answer; canChange: boolean
  onChange: (body: { percent: number | null; note: string | null }) => Promise<boolean>
  onAgain: () => void
}) {
  const m = a.mark, r = m?.result && "criteria" in m.result ? m.result : null
  const [editing, setEditing] = useState(false)
  const [percent, setPercent] = useState<number | null>(m?.changed_percent ?? m?.percent ?? null)
  const [note, setNote] = useState(m?.changed_note ?? "")
  const [saving, setSaving] = useState(false)
  const save = async (body: { percent: number | null; note: string | null }) => {
    setSaving(true)
    if (await onChange(body)) setEditing(false)
    setSaving(false)
  }

  return (
    <li className="space-y-3 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">Question {number} · {a.kind === "essay" ? "Essay" : a.task.mode === "read" ? "Read aloud" : "Spoken answer"}</p>
          <p className="text-sm font-medium text-foreground">{a.question}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold tabular-nums text-foreground">{m ? m.earned : 0} <span className="text-sm font-normal text-muted-foreground">/ {a.marks}</span></p>
          {m ? <Badge variant="outline" className={STATUS[m.status].className}>{m.changed_percent !== null ? "Changed by hand" : STATUS[m.status].label}</Badge>
            : <Badge variant="outline" className="chip chip-neutral">No answer</Badge>}
        </div>
      </div>

      {a.task.passage && <p className="rounded-lg bg-secondary/40 p-3 text-xs leading-relaxed text-muted-foreground"><span className="font-medium text-foreground">Passage: </span>{a.task.passage}</p>}
      {a.task.points && <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">A good answer covers: </span>{a.task.points}</p>}

      <div>
        <p className="mb-1 text-xs text-muted-foreground">
          {a.kind === "speaking" ? "What the browser heard" : "The answer"} · {a.words} words
          {r?.measured.wpm != null && ` · about ${r.measured.wpm} words a minute`}
          {r?.measured.long_pauses != null && ` · ${r.measured.long_pauses} long pauses`}
        </p>
        <p className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg border border-border bg-secondary/30 p-3 text-sm text-foreground">
          {a.text?.trim() || <span className="text-muted-foreground">Nothing was written or heard.</span>}
        </p>
      </div>

      {r && (
        <div className="space-y-2">
          {r.flags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">{r.flags.map((f) => <Badge key={f} variant="outline" className="chip chip-warning">{FLAG[f] ?? f}</Badge>)}</div>
          )}
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 font-normal">Part</th><th className="py-1 font-normal">Share</th><th className="py-1 font-normal">Score</th><th className="py-1 font-normal">Why</th></tr></thead>
            <tbody>
              {r.criteria.map((c) => (
                <tr key={c.key} className="border-t border-border align-top">
                  <td className="py-1.5 pr-2 text-foreground">{c.label}</td>
                  <td className="py-1.5 pr-2 tabular-nums text-muted-foreground">{c.weight}%</td>
                  <td className="py-1.5 pr-2 tabular-nums text-foreground">{c.score}</td>
                  <td className="py-1.5 text-muted-foreground">{c.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {r.feedback && <p className="text-sm text-foreground"><span className="font-medium">Feedback: </span>{r.feedback}</p>}
          <p className="text-xs text-muted-foreground">
            {r.by === "rules" ? "Marked by rules, without AI." : r.by === "test" ? "AI test mode: this mark is a sample, not a real one." : `The AI gave ${r.percent}%.`}
          </p>
        </div>
      )}

      {m?.changed_percent != null && (
        <p className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm text-foreground">
          Changed by hand to {m.changed_percent}%{m.changed_at && ` on ${formatWhen(m.changed_at)}`}.{m.changed_note && <> Note to the student: “{m.changed_note}”</>}
        </p>
      )}

      {canChange && m && (
        <div className="flex flex-wrap gap-2">
          {m.status === "error" && <Button size="sm" variant="outline" className="border-border" onClick={onAgain}><RotateCcw className="h-4 w-4 mr-1.5" />Mark again</Button>}
          {!editing && <Button size="sm" variant="outline" className="border-border" onClick={() => setEditing(true)}><Pencil className="h-4 w-4 mr-1.5" />Change the mark</Button>}
          {!editing && m.changed_percent != null && (
            <Button size="sm" variant="ghost" disabled={saving} onClick={() => save({ percent: null, note: null })}>Give back the AI&apos;s mark</Button>
          )}
        </div>
      )}
      {editing && (
        <div className="space-y-3 rounded-lg border border-border bg-secondary/30 p-3">
          <div className="flex items-end gap-3">
            <div className="space-y-1">
              <Label htmlFor={`pc-${a.question_id}`} className="text-xs">Mark in percent</Label>
              <NumberInput id={`pc-${a.question_id}`} decimals value={percent} onChange={setPercent} className="h-9 w-24 bg-background" />
            </div>
            <p className="pb-2 text-sm text-muted-foreground">
              = {percent == null ? "–" : Math.round(a.marks * percent) / 100} of {a.marks} marks
            </p>
          </div>
          <div className="space-y-1">
            <Label htmlFor={`note-${a.question_id}`} className="text-xs">Note to the student (optional)</Label>
            <Textarea id={`note-${a.question_id}`} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className="bg-background" />
          </div>
          <div className="flex gap-2">
            <Button size="sm" disabled={saving || percent == null || percent < 0 || percent > 100}
              onClick={() => save({ percent: Math.round((percent ?? 0) * 100) / 100, note: note.trim() || null })}>Save mark</Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </li>
  )
}
