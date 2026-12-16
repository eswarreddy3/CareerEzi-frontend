"use client"

import { useCallback, useEffect, useState } from "react"
import { Loader2, Users } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { errorText } from "@/lib/exams"
import { isWaiting, LANGUAGE_NAMES, TEST_STATE, type CodeRun, type Language, type TestState } from "@/lib/exam-code"
import api from "@/lib/api"

/** A program to read. */
export function CodeBlock({ code, language }: { code: string; language: Language }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-border">
      <p className="border-b border-border bg-secondary/60 px-3 py-1 text-xs text-muted-foreground">{LANGUAGE_NAMES[language]}</p>
      <pre className="max-h-[28rem] overflow-auto bg-secondary/30 p-3 font-mono text-xs text-foreground">{code}</pre>
    </div>
  )
}

interface Submit {
  language: Language; code: string; status: CodeRun["status"]; passed: number; total: number; compile_error?: string | null; message?: string
  tests?: { hidden: boolean; state: TestState; ms: number; value: string | null; printed: string; error: string }[]
}
interface Problem {
  question_id: number; title: string; marks: number; earned: number; submits: number
  submit: Submit | null
  draft: { language: Language; code: string } | null
  tests: { input: string; expected: string; weight: number }[]
}

/** What one student wrote for the coding problems of an exam, with every test. For staff. */
export function StudentCodeDialog({ examId, userId, canManage, onClose, onChanged }: {
  examId: string; userId: number; canManage: boolean; onClose: () => void; onChanged: () => void
}) {
  const url = `/exam-results/exams/${examId}/students/${userId}/code`
  const [data, setData] = useState<{ name: string; problems: Problem[] } | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(() => { api.get(url).then((r) => { setData(r.data); setFailed(false) }).catch(() => setFailed(true)) }, [url])
  useEffect(load, [load])
  const checkAgain = async (p: Problem) => {
    try {
      toast.success((await api.post(`${url}/${p.question_id}/check`)).data.message)
      load()
      onChanged()
    } catch (err) {
      toast.error(errorText(err, "Could not do this. Please try again."))
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border bg-popover sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-foreground">{data ? `Code by ${data.name}` : "Code"}</DialogTitle>
          <DialogDescription>The last submitted program of each problem, and how it did on every test.</DialogDescription>
        </DialogHeader>
        {failed ? <p className="py-8 text-center text-sm text-muted-foreground">Could not load the code. Please try again.</p>
          : !data ? <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" /></div>
          : data.problems.map((p) => (
            <section key={p.question_id} className="min-w-0 space-y-3 border-t border-border pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-medium text-foreground">{p.title}</h3>
                <span className="text-sm text-muted-foreground">{p.earned} of {p.marks} marks{p.submits > 0 && ` · submitted ${p.submits} time${p.submits === 1 ? "" : "s"}`}</span>
                {p.submit && isWaiting(p.submit as unknown as CodeRun) && <Badge variant="outline" className="chip chip-primary">Waiting to be checked</Badge>}
                {p.submit?.status === "error" && (
                  <>
                    <Badge variant="outline" className="chip chip-danger">Could not be checked</Badge>
                    {canManage && <Button size="sm" variant="outline" className="border-border" onClick={() => checkAgain(p)}>Check again</Button>}
                  </>
                )}
              </div>
              {!p.submit && <p className="text-sm text-muted-foreground">{p.draft ? "Not submitted yet. This is what is in the editor:" : "Nothing written."}</p>}
              {(p.submit ?? p.draft) && <CodeBlock {...(p.submit ?? p.draft)!} />}
              {p.submit?.compile_error && <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-danger">{p.submit.compile_error}</pre>}
              {!!p.submit?.tests?.length && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-foreground">
                    <thead className="text-muted-foreground"><tr>{["Test", "Result", "Points", "Input", "Correct", "Their answer"].map((h) => <th key={h} className="py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
                    <tbody>
                      {p.submit.tests.map((t, n) => (
                        <tr key={n} className="border-t border-border align-top">
                          <td className="py-2 pr-4">{n + 1}{!t.hidden && " (example)"}</td>
                          <td className="py-2 pr-4"><Badge variant="outline" className={TEST_STATE[t.state].className}>{TEST_STATE[t.state].label}</Badge></td>
                          <td className="py-2 pr-4 tabular-nums">{p.tests[n]?.weight}</td>
                          {[p.tests[n]?.input, p.tests[n]?.expected, t.error || t.value].map((text, i) => (
                            <td key={i} className="max-w-56 py-2 pr-4"><span className="line-clamp-3 whitespace-pre-wrap break-words font-mono" title={text ?? undefined}>{text}</span></td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
      </DialogContent>
    </Dialog>
  )
}

interface Person { user_id: number; name: string; roll_number: string | null; branch: string | null; code: string }
interface Alike { question_id: number; title: string; programs: number; pairs: { alike: number; students: [Person, Person] }[] }

/** Programs that look like copies of each other. Worked out when asked for. */
export function SimilarCode({ examId }: { examId: string }) {
  const [found, setFound] = useState<Alike[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState<{ title: string; alike: number; students: [Person, Person] } | null>(null)
  const look = async () => {
    setLoading(true)
    try {
      setFound((await api.get(`/exam-results/exams/${examId}/similar`, { timeout: 60_000 })).data)
    } catch (err) {
      toast.error(errorText(err, "Could not compare the programs"))
    } finally {
      setLoading(false)
    }
  }
  const pairs = found?.flatMap((p) => p.pairs.map((x) => ({ ...x, title: p.title }))) ?? []
  return (
    <GlassCard className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold text-foreground">Programs that look alike</h2>
          <p className="text-sm text-muted-foreground">Finds copies, also when names and comments were changed. Short problems have few ways to solve them, so read both before you decide.</p>
        </div>
        <Button variant="outline" className="flex-shrink-0 border-border" disabled={loading} onClick={look}>
          {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Users className="h-4 w-4 mr-2" />}{found ? "Compare again" : "Compare"}
        </Button>
      </div>
      {found && (pairs.length === 0 ? <p className="text-sm text-muted-foreground">No two finished students have programs that look alike.</p> : (
        <ul className="divide-y divide-border">
          {pairs.map((p, n) => (
            <li key={n} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-sm">
              <Badge variant="outline" className="chip chip-warning tabular-nums">{p.alike}% alike</Badge>
              <span className="text-foreground">{p.students.map((s) => `${s.name}${s.roll_number ? ` (${s.roll_number})` : ""}`).join(" and ")}</span>
              <span className="text-muted-foreground">{p.title}</span>
              <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setOpen(p)}>Read both</Button>
            </li>
          ))}
        </ul>
      ))}
      {open && (
        <Dialog open onOpenChange={(o) => !o && setOpen(null)}>
          <DialogContent className="max-h-[92vh] overflow-y-auto border-border bg-popover sm:max-w-6xl">
            <DialogHeader>
              <DialogTitle className="font-serif text-foreground">{open.title}</DialogTitle>
              <DialogDescription>{open.alike}% alike. A reason to ask, not proof.</DialogDescription>
            </DialogHeader>
            <div className="grid min-w-0 gap-4 md:grid-cols-2">
              {open.students.map((s) => (
                <div key={s.user_id} className="min-w-0 space-y-2">
                  <p className="text-sm font-medium text-foreground">{s.name} <span className="font-normal text-muted-foreground">{[s.roll_number, s.branch].filter(Boolean).join(" · ")}</span></p>
                  <pre className="max-h-[60vh] overflow-auto rounded-lg border border-border bg-secondary/30 p-3 font-mono text-xs text-foreground">{s.code}</pre>
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </GlassCard>
  )
}
