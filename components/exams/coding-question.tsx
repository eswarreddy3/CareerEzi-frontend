"use client"

import { Loader2, Play, Send, Undo2 } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { RichText } from "@/components/rich-text"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CodeEditor } from "@/components/exams/code-editor"
import { QuestionText } from "@/components/exams/question-text"
import type { ExamSettings, StudentQuestion } from "@/lib/exams"
import { isWaiting, LANGUAGE_NAMES, TEST_STATE, type CodeRun, type Language, type StudentProblem } from "@/lib/exam-code"

type Sample = StudentProblem["samples"][number]

function SampleInput({ problem, sample }: { problem: StudentProblem; sample: Sample }) {
  return <>{problem.function ? problem.function.inputs.map((name, n) => `${name} = ${sample.input[n]}`).join("\n") : sample.input}</>
}

const Box = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="min-w-0">
    <p className="text-xs font-medium text-muted-foreground">{label}</p>
    <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-md bg-secondary/60 px-3 py-2 font-mono text-xs text-foreground">{children}</pre>
  </div>
)

/** The text, examples and limits of a problem. */
export function ProblemText({ q }: { q: StudentQuestion }) {
  const p = q.coding!
  return (
    <div className="space-y-5">
      <h2 className="text-lg font-semibold text-foreground">{q.title}</h2>
      <QuestionText text={q.question} image={q.image_url} />
      {p.samples.map((s, n) => (
        <div key={n} className="space-y-2">
          <p className="text-sm font-medium text-foreground">Example {n + 1}</p>
          <Box label="Input"><SampleInput problem={p} sample={s} /></Box>
          <Box label={p.function ? "Answer" : "Output"}>{s.expected}</Box>
        </div>
      ))}
      {p.constraints && (
        <div className="text-sm text-foreground">
          <p className="mb-1 font-medium">Limits</p>
          <RichText text={p.constraints} />
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        {p.marking === "all" ? "Marks are given only when every test passes." : "Marks are given for each test that passes."}
        {p.order !== "exact" && " The list can be in any order."} Anything you print for yourself {p.function ? "doesn't change your marks." : "counts as output."}
      </p>
    </div>
  )
}

/** How a run on the examples went. */
function RunResult({ run, problem }: { run: CodeRun; problem: StudentProblem }) {
  if (run.tests?.length === 0) return <p className="text-sm text-muted-foreground">This problem has no examples to run. Submit your code to check it.</p>
  return (
    <ul className="space-y-4">
      {run.tests?.map((t, n) => (
        <li key={n} className="space-y-2">
          <p className="flex items-center gap-2 text-sm font-medium text-foreground">
            Example {n + 1}<Badge variant="outline" className={TEST_STATE[t.state].className}>{TEST_STATE[t.state].label}</Badge>
            <span className="text-xs font-normal text-muted-foreground">{t.ms} ms</span>
          </p>
          {t.state === "wrong" && problem.samples[n] && (
            <div className="grid gap-2 sm:grid-cols-3">
              <Box label="Input"><SampleInput problem={problem} sample={problem.samples[n]} /></Box>
              <Box label={problem.function ? "Your answer" : "Your output"}>{t.value}</Box>
              <Box label={problem.function ? "Correct answer" : "Correct output"}>{problem.samples[n].expected}</Box>
            </div>
          )}
          {t.error && <Box label="Error">{t.error}</Box>}
          {t.printed && <Box label="Printed">{t.printed}</Box>}
        </li>
      ))}
    </ul>
  )
}

export interface CodeState {
  /** Newest run on the examples, and newest submit */
  run?: CodeRun
  submit?: CodeRun
  /** The code was changed after the last submit */
  changed?: boolean
  error?: string | null
}

/** Editor, run and submit. Without `onRun` (the preview) programs can't be run. */
export function CodingEditor({ q, language, code, settings, state, onLanguage, onCode, onRun, onPasteBlocked }: {
  q: StudentQuestion
  language: Language
  code: string
  settings: Pick<ExamSettings, "paste" | "suggestions">
  state?: CodeState
  onLanguage: (l: Language) => void
  onCode: (code: string) => void
  onRun?: (action: "run" | "submit") => void
  onPasteBlocked?: () => void
}) {
  const p = q.coding!
  const mine = p.languages.find((l) => l.key === language) ?? p.languages[0]
  const { run, submit, changed, error } = state ?? {}
  const running = isWaiting(run), submitting = isWaiting(submit)
  const newest = run && (!submit || run.id > submit.id) ? run : submit
  return (
    <div className="space-y-4">
      <GlassCard className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Select value={mine.key} onValueChange={(v) => onLanguage(v as Language)}>
            <SelectTrigger className="w-36" aria-label="Language"><SelectValue /></SelectTrigger>
            <SelectContent>{p.languages.map((l) => <SelectItem key={l.key} value={l.key}>{LANGUAGE_NAMES[l.key]}</SelectItem>)}</SelectContent>
          </Select>
          <span className="text-xs text-muted-foreground">{mine.time_ms / 1000} s, {p.memory_mb} MB for each test</span>
          {code !== mine.starter && (
            <Button size="sm" variant="ghost" className="ml-auto text-muted-foreground" onClick={() => { if (window.confirm("Replace your code with the starter code?")) onCode(mine.starter) }}>
              <Undo2 className="h-4 w-4 mr-1.5" />Start again
            </Button>
          )}
        </div>
        {/* A new editor for each problem and language: undo must not bring back another problem's code */}
        <CodeEditor key={`${q.id}-${mine.key}`} label={`Your ${LANGUAGE_NAMES[mine.key]} code`} language={mine.key} height="min(60vh, 560px)" value={code}
          suggestions={settings.suggestions} paste={settings.paste} onBlocked={onPasteBlocked} onChange={onCode} />
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" className="border-border" disabled={!onRun || running || submitting} onClick={() => onRun?.("run")}>
            {running ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}Run examples
          </Button>
          <Button disabled={!onRun} onClick={() => onRun?.("submit")}>
            {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}Submit code
          </Button>
          <p className="text-xs text-muted-foreground">
            {!onRun ? "Programs run only in the real exam." : changed ? <span className="text-warning">Changed since your last submit. Only submitted code counts.</span>
              : submit ? "Your last submitted code counts." : "You can submit as often as you like. The last one counts."}
          </p>
        </div>
      </GlassCard>

      <div aria-live="polite">
        {error ? <GlassCard className="p-4 text-sm text-danger">{error}</GlassCard> : newest && (
          <GlassCard className="space-y-3 p-4">
            {isWaiting(newest) ? (
              <p className="flex items-center gap-2 text-sm text-foreground"><Loader2 className="h-4 w-4 animate-spin" />
                {newest.kind === "run" ? "Running your code..." : "Submitted. Checking it now; you can go on with another question."}</p>
            ) : newest.status === "error" ? (
              <p className="text-sm text-foreground">{newest.kind === "submit" ? "Your code is submitted, but it couldn't be checked. Submit it again. If that doesn't help, go on: your teachers can have it checked later, and your result waits for that." : newest.message}</p>
            ) : newest.compile_error ? (
              <>
                <p className="text-sm font-medium text-danger">{newest.kind === "submit" ? "Submitted, but your code has an error, so no test can pass" : "Your code has an error"}</p>
                <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-foreground">{newest.compile_error}</pre>
              </>
            ) : newest.kind === "run" ? <RunResult run={newest} problem={p} />
              : newest.count === null ? <p className="text-sm text-foreground">Your code is submitted.</p>
              : (
                <p className="text-sm text-foreground">
                  Submitted. It passes <span className={newest.passed === newest.count ? "font-semibold text-success" : "font-semibold text-warning"}>{newest.passed} of {newest.count}</span> tests.
                </p>
              )}
          </GlassCard>
        )}
      </div>
    </div>
  )
}
