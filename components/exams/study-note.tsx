"use client"

import { useCallback, useEffect, useState } from "react"
import { Loader2, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { errorText } from "@/lib/exams"
import api from "@/lib/api"

export interface Note {
  status: "ready" | "writing" | "error" | "changed" | "done"
  result?: { summary: string[]; steps: { topic: string; why: string; do: string }[]; by: "ai" | "test" }
}
const ASK_MS = 4000

/** The student's own study note, written by AI when they ask for it. Only they can see it. */
export function StudyNote({ examId, first }: { examId: string; first: Note }) {
  const [note, setNote] = useState(first)
  const [asking, setAsking] = useState(false)
  const writing = asking || note.status === "writing"

  const look = useCallback(() => api.get(`/exams/${examId}/note`).then((r) => { if (r.data.note) setNote(r.data.note) }).catch(() => {}), [examId])
  useEffect(() => {
    if (note.status !== "writing") return
    const timer = setInterval(() => { if (!document.hidden) look() }, ASK_MS)
    return () => clearInterval(timer)
  }, [note.status, look])

  const ask = async () => {
    setAsking(true)
    try {
      const { data } = await api.post(`/exams/${examId}/note`)
      setNote(data.note ?? { status: "writing" })
    } catch (err) {
      toast.error(errorText(err, "Could not start. Please try again."))
    } finally {
      setAsking(false)
    }
  }

  const { result } = note
  if (!result || writing) {
    return (
      <GlassCard className="flex flex-col gap-4 border-primary/30 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-foreground">Your study note</h2>
            <p role="status" className="text-sm text-soft-foreground">
              {writing ? "Looking at your marks and writing. This takes about a minute; you can leave this page."
                : note.status === "error" ? "The note could not be written now. Please try again in a few minutes."
                : note.status === "changed" ? "Your marks changed after the note was written. Have it written again."
                : "AI looks at where you lost marks and writes what to do in the next week. Only you see it, and your name is not sent to the AI."}
            </p>
          </div>
        </div>
        <Button onClick={ask} disabled={writing} className="shrink-0">
          {writing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
          {writing ? "Writing…" : note.status === "error" ? "Try again" : note.status === "changed" ? "Write again" : "Write my study note"}
        </Button>
      </GlassCard>
    )
  }
  return (
    <GlassCard className="space-y-5 border-primary/30">
      <div className="flex flex-wrap items-center gap-2">
        <Sparkles className="h-5 w-5 text-primary" aria-hidden />
        <h2 className="text-lg font-semibold text-foreground">Your study note</h2>
        <Badge variant="outline" className="chip chip-primary">Written by AI, it can be wrong</Badge>
        {result.by === "test" && <Badge variant="outline" className="chip chip-warning">Test mode: example text</Badge>}
      </div>
      <div className="max-w-prose space-y-2 text-sm leading-relaxed text-foreground">{result.summary.map((t) => <p key={t}>{t}</p>)}</div>
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-foreground">For the next week</h3>
        <ol className="space-y-3">
          {result.steps.map((s, i) => (
            <li key={s.topic} className="flex gap-3 rounded-lg border border-border bg-secondary/30 p-4 text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary" aria-hidden>{i + 1}</span>
              <div className="space-y-1"><p className="font-medium text-foreground">{s.topic}</p><p className="text-soft-foreground">{s.why}</p><p className="text-foreground">{s.do}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </GlassCard>
  )
}
