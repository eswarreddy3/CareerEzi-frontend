"use client"

import { useState } from "react"
import { Clock, Lock, Megaphone } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { TextField } from "@/components/admin/text-field"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { NumberInput } from "@/components/exams/number-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatWhen, fromLocalInput, questionName, toLocalInput, type ExamDetail } from "@/lib/exams"
import api from "@/lib/api"

const NORMAL = "normal"

/** What can still be done once a student has started: closing time, extra time, announcements, single questions, opening results. */
export function StartedPanel({ exam, busy, run }: {
  exam: ExamDetail
  busy: boolean
  run: (request: Promise<{ data: ExamDetail }>, done: string) => Promise<boolean>
}) {
  const [closes, setCloses] = useState(toLocalInput(exam.ends_at))
  const [question, setQuestion] = useState("")
  const [text, setText] = useState("")
  const [minutes, setMinutes] = useState<number | null>(10)
  const [pass, setPass] = useState<number | null>(exam.settings.pass_percent ?? null)
  const writing = exam.started > exam.finished || exam.phase === "live"
  const url = `/exam-manage/exams/${exam.id}`
  const all = exam.sections.flatMap((s) => s.questions.map((q, n) => ({ id: String(q.question.id), name: `${s.name}, question ${n + 1}`, text: questionName(q.question), pick: !!s.pick_count })))
  const chosen = all.find((q) => q.id === question)
  const changed = all.filter((q) => exam.adjustments[q.id])
  const waiting = exam.settings.results_open === "manual" && !exam.results_released

  return (
    <GlassCard className="space-y-5">
      <p className="flex items-center gap-2 text-sm text-foreground">
        <Lock className="h-4 w-4 text-muted-foreground" />The paper and settings are locked because a student has started. You can still do this:
      </p>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-end gap-2">
            <div className="flex-1"><TextField id="live-closes" label="Closing time" type="datetime-local" value={closes} onChange={(e) => setCloses(e.target.value)} /></div>
            <Button variant="outline" className="border-border" disabled={busy || !closes || closes === toLocalInput(exam.ends_at)}
              onClick={() => run(api.patch(`${url}/window`, { ends_at: fromLocalInput(closes) }), "Closing time changed")}>Change</Button>
          </div>
          <div className="flex items-end gap-2 pt-2">
            <div className="space-y-2">
              <Label htmlFor="live-pass">Pass mark (%)</Label>
              <NumberInput id="live-pass" className="w-24 bg-secondary/50" placeholder="None" value={pass} onChange={(n) => setPass(n === null || n === 0 ? null : Math.min(n, 100))} />
            </div>
            <Button variant="outline" className="border-border" disabled={busy || pass === (exam.settings.pass_percent ?? null)}
              onClick={() => run(api.post(`${url}/pass-mark`, { pass_percent: pass }), pass ? `Pass mark set to ${pass}%` : "Pass mark removed")}>Save</Button>
          </div>
          <p className="text-xs text-muted-foreground">Only reports use it. It can change at any time.</p>
          {exam.settings.results_open === "manual" && (
            <div className="flex items-center gap-3 pt-2">
              <Button disabled={busy || !waiting || exam.phase !== "ended"} onClick={() => run(api.post(`${url}/release`), "Students can see their results now")}>
                {waiting ? "Open results to students" : "Results are open"}
              </Button>
              {waiting && exam.phase !== "ended" && <p className="text-xs text-muted-foreground">After the exam has closed</p>}
            </div>
          )}
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">Fix a wrong question</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select value={question} onValueChange={setQuestion}>
              <SelectTrigger className="w-full min-w-0 sm:flex-1" aria-label="Question"><SelectValue placeholder="Choose a question" /></SelectTrigger>
              <SelectContent className="max-w-[90vw]">{all.map((q) => <SelectItem key={q.id} value={q.id}>{q.name}: {q.text.slice(0, 60)}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={chosen ? exam.adjustments[chosen.id] ?? NORMAL : NORMAL} disabled={busy || !chosen}
              onValueChange={(v) => chosen && run(api.post(`${url}/questions/${chosen.id}/adjust`, { change: v === NORMAL ? null : v }), "Question changed")}>
              <SelectTrigger className="w-full sm:w-56" aria-label="What to do"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NORMAL}>Mark normally</SelectItem>
                <SelectItem value="full">Full marks for everyone</SelectItem>
                <SelectItem value="cancel" disabled={chosen?.pick}>Cancel the question</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {chosen?.pick && <p className="text-xs text-muted-foreground">This section uses random pick, so a question can&apos;t be cancelled: totals would differ between students.</p>}
          {exam.left_to_mark > 0 && (
            <p role="status" className="text-sm text-warning">{exam.left_to_mark} {exam.left_to_mark === 1 ? "paper is" : "papers are"} still being marked. This finishes by itself in a few minutes.</p>
          )}
          {exam.unchecked > 0 && (
            <p role="status" className="text-sm text-danger">The code of {exam.unchecked} {exam.unchecked === 1 ? "student" : "students"} could not be checked, so it has 0 marks for now. The exam&apos;s results page shows who.</p>
          )}
          {changed.length > 0 && (
            <ul className="space-y-1 text-sm text-foreground">
              {changed.map((q) => (
                <li key={q.id}>{q.name} <Badge variant="outline" className="chip chip-warning">{exam.adjustments[q.id] === "cancel" ? "Cancelled" : "Full marks for everyone"}</Badge></li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {writing && (
        <div className="grid grid-cols-1 gap-6 border-t border-border pt-5 lg:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="announcement">Tell everyone who is writing</Label>
            <Textarea id="announcement" rows={2} maxLength={500} className="bg-secondary/50" placeholder="Question 4 of Aptitude: read 250 instead of 25." value={text} onChange={(e) => setText(e.target.value)} />
            <Button size="sm" variant="outline" className="border-border" disabled={busy || !text.trim()}
              onClick={async () => { if (await run(api.post(`${url}/announcements`, { text }), "Sent. Students see it within half a minute")) setText("") }}>
              <Megaphone className="h-4 w-4 mr-2" />Send
            </Button>
            {exam.announcements.length > 0 && (
              <ul className="space-y-1 text-sm text-muted-foreground">
                {exam.announcements.map((a, i) => <li key={i}>{formatWhen(a.at)}: <span className="text-foreground">{a.text}</span></li>)}
              </ul>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="all-minutes">Extra minutes for everyone writing now</Label>
            <div className="flex gap-2">
              <NumberInput id="all-minutes" className="w-24 bg-secondary/50" value={minutes} onChange={setMinutes} />
              <Button variant="outline" className="border-border" disabled={busy || !minutes || minutes > 120}
                onClick={() => run(api.post(`${url}/extra-time`, { minutes }), `${minutes} extra minutes given`)}><Clock className="h-4 w-4 mr-2" />Give</Button>
            </div>
            <p className="text-xs text-muted-foreground">
              For example after a power cut. Students who start later don&apos;t get it.{exam.can.see_results && " For one student, use Live and results."}
            </p>
          </div>
        </div>
      )}
      {exam.log.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">Changes since it started ({exam.log.length})</summary>
          <ul className="mt-2 space-y-1 text-muted-foreground">
            {[...exam.log].reverse().map((l, i) => <li key={i}>{formatWhen(l.at)} · {l.by}: {l.text}</li>)}
          </ul>
        </details>
      )}
    </GlassCard>
  )
}
