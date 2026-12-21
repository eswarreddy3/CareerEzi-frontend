"use client"

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, BarChart3, Bell, CheckCircle2, Eye, ListChecks } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { EditorLoadError, EditorLoading, SaveBar, useLeaveGuard } from "@/components/admin/editor-page"
import { TextField } from "@/components/admin/text-field"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { AudiencePicker } from "@/components/exams/audience-picker"
import { CheckList } from "@/components/exams/check-list"
import { ExamSettingsForm } from "@/components/exams/exam-settings"
import { TypeSelect } from "@/components/exams/exam-types"
import { NumberInput } from "@/components/exams/number-input"
import { SectionsPanel } from "@/components/exams/sections-panel"
import { CloseExamDialog } from "@/components/exams/close-exam-dialog"
import { StartedPanel } from "@/components/exams/started-panel"
import {
  errorText, formatWhen, fromLocalInput, paperTotals, PHASE_CHIP, toLocalInput, useConductMeta, useExamBase, useExamMeta, type ExamDetail,
} from "@/lib/exams"
import { useAuthStore } from "@/store/authStore"
import api from "@/lib/api"
import { cn } from "@/lib/utils"

/** What PUT /exams/<id> takes; also what "unsaved changes" compares. */
const toBody = (e: ExamDetail) => ({
  version: e.version, title: e.title, type_id: e.type?.id ?? null, instructions: e.instructions ?? "", timer_mode: e.timer_mode,
  duration_mins: e.duration_mins, starts_at: e.starts_at, ends_at: e.ends_at, targets: e.targets, settings: e.settings,
  sections: e.sections.map((s) => ({
    ...s,
    questions: s.questions.map(({ question, ...item }) => ({ question_id: question.id, ...item })),
  })),
})

/** One step of setting up an exam. `missing`: what still has to be done in it; null = not known yet. */
interface Step { id: string; title: string; line: string; missing: string | null | undefined; body: ReactNode }

const StepMark = ({ n, done }: { n: number; done: boolean }) => done
  ? <CheckCircle2 aria-label="Done" className="h-6 w-6 flex-shrink-0 text-success" />
  : <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-xs font-semibold text-foreground">{n}</span>

const HOUR = 3_600_000
const OPEN_FOR = [{ label: "1 hour", hours: 1 }, { label: "3 hours", hours: 3 }, { label: "1 day", hours: 24 }]

/** An exam on one page: paper, students, time, rules, then schedule. Its questions open in a view of their own. */
export function ExamEditor() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const base = useExamBase()
  const role = useAuthStore((s) => s.user?.role)
  const LIST = `${base}?tab=exams`
  const { meta } = useConductMeta()

  const [saved, setSaved] = useState<ExamDetail | null>(null)
  const [exam, setExam] = useState<ExamDetail | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)
  const [questionsOpen, setQuestionsOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [notify, setNotify] = useState(false)                      // email the students when it is scheduled
  const [counted, setCounted] = useState<number | null>()          // matching the choice on the page, saved or not; null = could not be loaded

  const { meta: bankMeta } = useExamMeta(!!saved?.can.add_questions)

  const show = (e: ExamDetail) => { setSaved(e); setExam(e) }
  const load = useCallback(() => {
    setLoadError(null)
    api.get(`/exam-manage/exams/${id}`)
      .then((r) => { show(r.data); setNotify(r.data.email_on) })
      .catch((err) => setLoadError(err?.response?.status === 404 ? "This exam no longer exists." : "Could not load the exam."))
  }, [id])
  useEffect(load, [load])

  const dirty = !!exam && !!saved && JSON.stringify(toBody(exam)) !== JSON.stringify(toBody(saved))
  const guard = useLeaveGuard(dirty, () => router.push(LIST))

  // Opening, closing and students starting change what can be done here: look again by itself, never over unsaved changes
  const page = useRef({ quiet: false, version: 0 })
  page.current = { quiet: !dirty && !busy, version: saved?.version ?? 0 }
  const onStage = saved?.phase === "upcoming" || saved?.phase === "live" || (!!saved && saved.started > saved.finished)
  const nextChange = saved?.phase === "upcoming" ? saved.starts_at : saved?.phase === "live" ? saved.ends_at : null
  useEffect(() => {
    if (!onStage) return
    const look = () => {
      if (!page.current.quiet || document.hidden) return
      api.get<ExamDetail>(`/exam-manage/exams/${id}`).then(({ data }) => {
        if (page.current.quiet && data.version >= page.current.version) { setSaved(data); setExam(data) }
      }).catch(() => { /* the next look */ })
    }
    const wait = nextChange ? Date.parse(nextChange) - Date.now() + 1500 : 0
    const change = wait > 0 && wait < 86_400_000 ? setTimeout(look, wait) : undefined
    const timer = setInterval(look, 30_000)
    return () => { clearTimeout(change); clearInterval(timer) }
  }, [id, onStage, nextChange])

  if (loadError) return <EditorLoadError message={loadError} onBack={() => router.push(LIST)} onRetry={load} />
  if (!exam || !saved) return <EditorLoading />

  const students = counted === undefined ? null : counted ?? saved.invited
  const started = saved.started > 0
  const may = saved.can
  const opened = saved.phase === "live" || saved.phase === "ended"
  const editable = may.conduct && !started && (saved.phase === "draft" || saved.phase === "upcoming")
  const editPaper = editable && may.edit_paper
  const totals = paperTotals(exam)
  const set = (patch: Partial<ExamDetail>) => setExam((e) => e && { ...e, ...patch })

  /** `emailing`: whether students are being emailed about it; undefined when they don't have to be. */
  const said = (done: string, emailing?: boolean) => emailing === false
    ? toast.warning(done, { description: "But the emails to the students could not be sent. Please tell them yourself." })
    : toast.success(done, { description: emailing ? "Emails are being sent to the students" : undefined })

  /** Any request that answers with the whole exam. The new version, or null when it failed. */
  const send = async (request: Promise<{ data: ExamDetail }>) => {
    setConfirm(null)
    setBusy(true)
    try {
      const { data } = await request
      show(data)
      return data
    } catch (err: any) {
      const code = err?.response?.data?.code
      if (code === "stale" || code === "started" || code === "opened") {
        setConfirm({
          title: code === "stale" ? "Someone else changed this exam" : code === "opened" ? "This exam has already opened" : "A student has already started",
          text: "Load the latest version? Your unsaved changes will be lost.", label: "Load latest", tone: "warning",
          run: () => { setConfirm(null); load() },
        })
      } else toast.error(errorText(err, "Could not save the exam"), { description: err?.response?.data?.problems?.join(" · ") })
      return null
    } finally {
      setBusy(false)
    }
  }
  const run = async (request: Promise<{ data: ExamDetail }>, done: string) => {
    const data = await send(request)
    if (data) said(done, data.emailing)
    return !!data
  }
  const put = () => api.put(`/exam-manage/exams/${id}`, toBody(exam))
  const setStatus = (status: "draft" | "cancelled", done: string) =>
    run(api.post(`/exam-manage/exams/${id}/status`, { status, version: saved.version }), done)
  const remove = async () => {
    setConfirm(null)
    try {
      const { data } = await api.delete<{ emailing?: boolean }>(`/exam-manage/exams/${id}`)
      said("Exam deleted", data.emailing)
      router.push(LIST)
    } catch (err) {
      toast.error(errorText(err, "Could not delete the exam"))
    }
  }
  const scheduled = saved.phase !== "draft" && saved.phase !== "cancelled"
  const samePaper = JSON.stringify([exam.sections, exam.timer_mode, exam.duration_mins]) === JSON.stringify([saved.sections, saved.timer_mode, saved.duration_mins])
  const opens = exam.starts_at ? Date.parse(exam.starts_at) : null
  const closes = exam.ends_at ? Date.parse(exam.ends_at) : null
  const timeMissing = !opens || !closes ? "Set when the exam opens and closes"
    : closes <= opens ? "The closing time must be after the opening time"
    : saved.phase === "draft" && closes < Date.now() ? "The closing time has already passed" : undefined

  /** Saves first when needed, so what is confirmed is what students get. */
  const schedule = async () => {
    const e = dirty ? await send(put()) : saved
    if (!e) return
    setConfirm({
      title: "Schedule exam?", label: "Schedule", tone: "success",
      text: `${e.invited} ${e.invited === 1 ? "student" : "students"} of ${e.college.name} will see it now, and can start from ${opens && opens <= Date.now() ? "now" : formatWhen(e.starts_at)} to ${formatWhen(e.ends_at)}. Once it opens, it can't be edited. ${notify ? "They get an email now, a reminder an hour before it opens, and another email if the time changes or it is cancelled." : "No email will be sent."}`,
      run: () => run(api.post(`/exam-manage/exams/${id}/status`, { status: "scheduled", version: e.version, notify_students: notify }), "Exam scheduled"),
    })
  }

  const steps: Step[] = [
    {
      id: "paper", title: "Paper", line: `${totals.questions} questions, ${totals.marks} marks, ${totals.minutes ?? "–"} minutes`,
      missing: !exam.title.trim() ? "The exam needs a title" : samePaper && saved.check.errors.length ? "The paper is not complete" : samePaper ? saved.blocked[0] : undefined,
      body: (
        <div className="space-y-4">
          <fieldset disabled={!editable || busy} className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField id="exam-title" label="Title students see" maxLength={200} value={exam.title} onChange={(e) => set({ title: e.target.value })} />
            <TypeSelect id="exam-type" types={meta?.types ?? []} value={exam.type} onChange={(type) => set({ type })} />
          </fieldset>
          <ul className="divide-y divide-border rounded-lg border border-border">
            {exam.sections.map((s, i) => {
              const t = paperTotals({ timer_mode: "whole", duration_mins: null, sections: [s] })
              return (
                <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 px-3 py-2 text-sm">
                  <span className="text-foreground">{s.name}</span>
                  <span className="text-xs tabular-nums text-soft-foreground">{t.questions} questions · {t.marks} marks{exam.timer_mode === "section" && s.duration_mins && ` · ${s.duration_mins} min`}</span>
                </li>
              )
            })}
          </ul>
          {(!samePaper || saved.check.errors.length + saved.check.warnings.length > 0) && (samePaper
            ? <CheckList check={saved.check} /> : <p className="text-sm text-muted-foreground">You changed the paper. It is checked when you save.</p>)}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" className="border-border" onClick={() => setQuestionsOpen(true)}>
              <ListChecks className="mr-2 h-4 w-4" />{editPaper ? "See or change questions, marks and time" : "See the questions"}
            </Button>
            <span className="text-xs text-muted-foreground">
              {saved.paper ? `From "${saved.paper.title}"${saved.is_modified ? ", changed for this exam only" : ""}` : "The paper it was made from is no longer there"}
            </span>
          </div>
          <fieldset disabled={!editable || busy} className="min-w-0 space-y-1.5">
            <Label htmlFor="exam-instructions">Instructions for students (optional)</Label>
            <Textarea id="exam-instructions" rows={3} maxLength={5000} className="max-h-60 bg-secondary/50"
              value={exam.instructions ?? ""} onChange={(e) => set({ instructions: e.target.value })} />
          </fieldset>
        </div>
      ),
    },
    {
      id: "students", title: "Students", line: students === null ? "Counting..." : `${students} ${students === 1 ? "student" : "students"}`,
      missing: students === null ? null : students === 0 ? "No student matches this choice" : undefined,
      body: (
        <fieldset disabled={!editable || busy} className="min-w-0">
          <AudiencePicker collegeId={saved.college.id} value={exam.targets} onChange={(targets) => set({ targets })} onCount={setCounted}
            ownBranch={role === "branch_admin"} />
        </fieldset>
      ),
    },
    {
      id: "time", title: "Date and time", line: opens && closes ? `${formatWhen(exam.starts_at)} to ${formatWhen(exam.ends_at)}` : "Not set", missing: timeMissing,
      body: (
        <fieldset disabled={!editable || busy} className="min-w-0 space-y-3">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField id="exam-opens" label="Opens" type="datetime-local" value={toLocalInput(exam.starts_at)} onChange={(e) => set({ starts_at: fromLocalInput(e.target.value) })} />
            <TextField id="exam-closes" label="Closes" type="datetime-local" value={toLocalInput(exam.ends_at)} onChange={(e) => set({ ends_at: fromLocalInput(e.target.value) })} />
          </div>
          {editable && <div className="flex flex-wrap items-center gap-2 text-sm text-soft-foreground">
            Keep it open for
            {OPEN_FOR.map((o) => (
              <Button key={o.hours} type="button" size="sm" variant="outline" className="h-8 border-border" disabled={!opens} title={opens ? undefined : "Set when it opens first"}
                aria-pressed={!!opens && closes === opens + o.hours * HOUR}
                onClick={() => set({ ends_at: fromLocalInput(toLocalInput(new Date(opens! + o.hours * HOUR).toISOString())) })}>{o.label}</Button>
            ))}
          </div>}
          {editable && opens && opens <= Date.now() && <p className="text-sm text-warning">The opening time has passed, so the exam opens as soon as you {scheduled ? "save" : "schedule it"}. It can&apos;t be edited after that.</p>}
          {scheduled && editable && saved.email_on && <p className="text-sm text-soft-foreground">Students get an email when you save a new time.</p>}
          <p className="text-xs text-muted-foreground">The closing time is the last moment to start. Everyone who started by then still gets the full {totals.minutes ?? ""} minutes.</p>
        </fieldset>
      ),
    },
    {
      id: "rules", title: "Rules", line: (meta?.presets ?? []).find((p) => JSON.stringify({ ...p.settings, pass_percent: null }) === JSON.stringify({ ...exam.settings, pass_percent: null }))?.name ?? "Your own choice",
      missing: undefined,
      body: <fieldset disabled={!editable || busy} className="min-w-0"><ExamSettingsForm value={exam.settings} presets={meta?.presets ?? []} onChange={(settings) => set({ settings })} /></fieldset>,
    },
  ]
  const missing = steps.flatMap((s) => (s.missing ? [{ id: s.id, text: s.missing }] : []))
  const isDraft = saved.phase === "draft"

  return (
    <div className="space-y-6">
      <div>
        {guard.leave("Exams")}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold font-serif text-foreground truncate">{saved.title}</h1>
              <Badge variant="outline" className={PHASE_CHIP[saved.phase].className}>{PHASE_CHIP[saved.phase].label}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {[saved.type?.name, saved.college.name].filter(Boolean).join(" · ")}
              {scheduled && saved.phase !== "ended" && saved.email_on && " · email updates on"}
              {started && ` · ${saved.started} of ${saved.invited} started, ${saved.finished} finished`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {may.control && !scheduled && !started && (
              <Button variant="ghost" className="text-danger" disabled={busy} onClick={() => setConfirm({
                title: "Delete exam?", text: `"${saved.title}" will be deleted. The paper it came from stays.${saved.email_on && closes && closes > Date.now() ? " Students got an email about this exam, so they will get one that it is cancelled." : ""}`, label: "Delete", tone: "danger", run: remove,
              })}>Delete</Button>
            )}
            <Button variant="outline" className="border-border" disabled={dirty} title={dirty ? "Save first" : undefined}
              onClick={() => router.push(`${base}/conduct/${id}/preview`)}><Eye className="h-4 w-4 mr-2" />Preview</Button>
            {may.control && scheduled && !started && (
              <>
                <Button variant="outline" className="border-border" disabled={busy || dirty} onClick={() => setConfirm({
                  title: "Cancel exam?", text: `Students no longer see it${saved.email_on && saved.phase !== "ended" ? " and get an email that it is cancelled" : ""}. You can restore it as a draft.`, label: "Cancel exam", tone: "danger",
                  run: () => setStatus("cancelled", "Exam cancelled"),
                })}>Cancel exam</Button>
                {saved.phase !== "ended" && <Button variant="outline" className="border-border" disabled={busy || dirty} title="Hide it from students while you work on it"
                  onClick={() => (opened ? setConfirm({
                    title: "Take the exam back?", label: "Back to draft", tone: "warning",
                    text: "The exam is open now. Nobody has started, so it can be hidden from students while you change it. No email is sent about this. Schedule it again when it is ready.",
                    run: () => setStatus("draft", "Exam is a draft again"),
                  }) : setStatus("draft", "Exam is a draft again"))}>Back to draft</Button>}
              </>
            )}
            {may.conduct && saved.phase === "draft" && (
              <Button disabled={busy || missing.length > 0 || students === null} title={missing[0]?.text} onClick={schedule}>Schedule</Button>
            )}
            {may.control && saved.phase === "cancelled" && <Button disabled={busy} onClick={() => setStatus("draft", "Exam restored as a draft")}>Restore</Button>}
            {may.control && (saved.phase === "live" || (saved.phase === "ended" && saved.started > saved.finished)) && (
              <Button variant="outline" className="border-danger/40 text-danger hover:text-danger" disabled={busy} onClick={() => setClosing(true)}>
                {saved.phase === "live" ? "Close exam" : "End for everyone"}
              </Button>
            )}
            {may.see_results && scheduled && (
              <Button onClick={() => router.push(`${base}/conduct/${id}/results`)}><BarChart3 className="h-4 w-4 mr-2" />Live and results</Button>
            )}
          </div>
        </div>
      </div>

      {!may.control ? (
        <GlassCard className="p-4 text-sm text-muted-foreground">Conducted by {saved.owner_name}. You can look at it, but only they can change it.</GlassCard>
      ) : !may.conduct && (
        <GlassCard className="p-4 text-sm text-muted-foreground">You can no longer conduct exams here, so this exam can&apos;t be edited. If it is scheduled, it still runs.</GlassCard>
      )}

      {(started || opened) && may.control && <StartedPanel exam={saved} busy={busy} run={run} ask={setConfirm} />}

      {questionsOpen ? (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <Button variant="outline" className="border-border" onClick={() => setQuestionsOpen(false)}><ArrowLeft className="mr-2 h-4 w-4" />Back to the steps</Button>
            {editPaper && may.update_paper && saved.is_modified && saved.paper && saved.paper.status !== "archived" && (
              <Button type="button" variant="outline" className="border-border" disabled={busy || dirty || saved.check.errors.length > 0} title={dirty ? "Save first" : undefined}
                onClick={() => setConfirm({
                  title: "Update the paper too?", label: "Update paper", tone: "warning",
                  text: "Future exams from this paper will get these questions, marks and time. Reworded questions also change in your question list, for every paper that uses them. Exams already created stay the same.",
                  run: () => run(api.post(`/exam-manage/exams/${id}/update-paper`), "Paper updated"),
                })}>Update the paper too</Button>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {editPaper ? "Changes here are for this exam only. The paper stays as it is."
              : editable ? "You can use this paper as it is. Changing its questions, marks or time isn't turned on for you, so its answers aren't shown."
              : "The questions can't be changed now."}
          </p>
          <fieldset disabled={!editPaper || busy} className="min-w-0 space-y-4">
            <GlassCard className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="exam-timer">Timer</Label>
                <Select disabled={!editPaper} value={exam.timer_mode} onValueChange={(v) => set({ timer_mode: v as ExamDetail["timer_mode"] })}>
                  <SelectTrigger id="exam-timer" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="whole">One for the whole exam</SelectItem>
                    <SelectItem value="section">One for each section</SelectItem>
                  </SelectContent>
                </Select>
                {exam.timer_mode === "section" && <p className="text-xs text-muted-foreground">Sections are taken in order. A student can&apos;t go back to an earlier one.</p>}
              </div>
              {exam.timer_mode === "whole" && (
                <div className="space-y-1.5">
                  <Label htmlFor="exam-time">Time (minutes)</Label>
                  <NumberInput id="exam-time" className="bg-secondary/50" value={exam.duration_mins} onChange={(duration_mins) => set({ duration_mins })} />
                </div>
              )}
            </GlassCard>
            <SectionsPanel sections={exam.sections} ownTimer={exam.timer_mode === "section"} editable={editPaper} ownCopy canAdd={may.add_questions} meta={bankMeta}
              onChange={(sections) => set({ sections })} />
          </fieldset>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[15rem_minmax(0,1fr)] xl:items-start">
          <nav aria-label="Steps" className="hidden xl:sticky xl:top-4 xl:block">
            <ol className="space-y-1">
              {steps.map((s, i) => (
                <li key={s.id}>
                  <a href={`#step-${s.id}`} className="flex items-start gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-secondary/60">
                    <StepMark n={i + 1} done={s.missing === undefined} />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-foreground">{s.title}</span>
                      <span className={cn("block text-xs", s.missing ? "text-warning" : "text-muted-foreground")}>{s.missing ?? s.line}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="min-w-0 space-y-4">
            {steps.map((s, i) => (
              <GlassCard key={s.id} id={`step-${s.id}`} className="scroll-mt-4 space-y-5 p-4 sm:p-6">
                <div className="flex items-start gap-3">
                  <StepMark n={i + 1} done={s.missing === undefined} />
                  <div className="min-w-0">
                    <h2 className="font-semibold text-foreground">{s.title}</h2>
                    <p className={cn("text-sm", s.missing ? "text-warning" : "text-muted-foreground")}>{s.missing ?? s.line}</p>
                  </div>
                </div>
                {s.body}
              </GlassCard>
            ))}
            {isDraft && may.conduct && (
              <GlassCard className="space-y-4 p-4 sm:p-6">
                <div className="min-w-0">
                  <h2 className="font-semibold text-foreground">{missing.length ? "Still to do" : "Ready to schedule"}</h2>
                  {missing.length ? (
                    <ul className="mt-1 space-y-0.5 text-sm">
                      {missing.map((m) => <li key={m.id}><a href={`#step-${m.id}`} className="text-warning hover:underline">{m.text}</a></li>)}
                    </ul>
                  ) : <p className="text-sm text-muted-foreground">{steps[1].line} of {saved.college.name}, {steps[2].line}. Students see the exam once you schedule it.</p>}
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <button type="button" role="switch" aria-checked={notify} disabled={busy} onClick={() => setNotify((v) => !v)}
                    className={cn("flex min-h-10 min-w-0 flex-1 items-center gap-2.5 rounded-xl border px-3 py-2 text-sm font-medium transition-all",
                      notify ? "border-warning/40 bg-warning/15 text-warning" : "border-border text-muted-foreground hover:bg-secondary/60 hover:text-foreground")}>
                    <Bell className={cn("h-4 w-4 flex-shrink-0", notify && "fill-warning")} />
                    <span className="flex-1 text-left">{notify
                      ? `Email notification ON — ${students === null ? "invited students" : `${students} ${students === 1 ? "student" : "students"}`} will be notified`
                      : "Notify students via email"}</span>
                    <span className={cn("flex h-5 w-9 flex-shrink-0 items-center rounded-full border-2 px-0.5 transition-colors", notify ? "border-warning bg-warning" : "border-border")}>
                      <span className={cn("h-3 w-3 rounded-full transition-transform duration-200", notify ? "translate-x-4 bg-background" : "bg-muted-foreground")} />
                    </span>
                  </button>
                  <Button size="lg" disabled={busy || missing.length > 0 || students === null} onClick={schedule}>Schedule exam</Button>
                </div>
                {notify && <p className="text-xs text-muted-foreground">An email now, a reminder an hour before it opens, and one if the time changes or the exam is cancelled.</p>}
              </GlassCard>
            )}
          </div>
        </div>
      )}

      {editable && (
        <SaveBar summary={`${totals.questions} questions, ${totals.marks} marks`} dirty={dirty} saving={busy} saveLabel="Save exam"
          onDiscard={() => setExam(saved)} onSave={() => run(put(), "Exam saved")} />
      )}
      {closing && <CloseExamDialog exam={saved} busy={busy} run={run} onClose={() => setClosing(false)} />}
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
      {guard.dialog}
    </div>
  )
}
