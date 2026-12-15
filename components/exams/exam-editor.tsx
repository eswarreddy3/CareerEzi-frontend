"use client"

import { useCallback, useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { BarChart3, Eye } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { EditorLoadError, EditorLoading, SaveBar, useLeaveGuard } from "@/components/admin/editor-page"
import { TextField } from "@/components/admin/text-field"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { AudiencePicker } from "@/components/exams/audience-picker"
import { CheckList } from "@/components/exams/check-list"
import { ExamSettingsForm } from "@/components/exams/exam-settings"
import { TypeSelect } from "@/components/exams/exam-types"
import { NumberInput } from "@/components/exams/number-input"
import { SectionsPanel } from "@/components/exams/sections-panel"
import { StartedPanel } from "@/components/exams/started-panel"
import {
  errorText, formatWhen, fromLocalInput, paperTotals, PHASE_CHIP, toLocalInput, useConductMeta, useExamBase, useExamMeta, type ExamDetail,
} from "@/lib/exams"
import api from "@/lib/api"

/** What PUT /exams/<id> takes; also what "unsaved changes" compares. */
const toBody = (e: ExamDetail) => ({
  version: e.version, title: e.title, type_id: e.type?.id ?? null, instructions: e.instructions ?? "", timer_mode: e.timer_mode,
  duration_mins: e.duration_mins, starts_at: e.starts_at, ends_at: e.ends_at, targets: e.targets, settings: e.settings,
  sections: e.sections.map((s) => ({
    ...s,
    questions: s.questions.map(({ question, ...item }) => ({ question_id: question.id, ...item })),
  })),
})

/** An exam: its copy of the paper, students, time and settings. */
export function ExamEditor() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const LIST = useExamBase()
  const { meta } = useConductMeta()

  const [saved, setSaved] = useState<ExamDetail | null>(null)
  const [exam, setExam] = useState<ExamDetail | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)

  const { meta: bankMeta } = useExamMeta(!!saved?.can.add_questions)

  const show = (e: ExamDetail) => { setSaved(e); setExam(e) }
  const load = useCallback(() => {
    setLoadError(null)
    api.get(`/exam-manage/exams/${id}`)
      .then((r) => show(r.data))
      .catch((err) => setLoadError(err?.response?.status === 404 ? "This exam no longer exists." : "Could not load the exam."))
  }, [id])
  useEffect(load, [load])

  const dirty = !!exam && !!saved && JSON.stringify(toBody(exam)) !== JSON.stringify(toBody(saved))
  const guard = useLeaveGuard(dirty, () => router.push(LIST))

  if (loadError) return <EditorLoadError message={loadError} onBack={() => router.push(LIST)} onRetry={load} />
  if (!exam || !saved) return <EditorLoading />

  const started = saved.started > 0
  const may = saved.can
  const editable = may.conduct && !started && saved.phase !== "cancelled"
  const editPaper = editable && may.edit_paper
  const totals = paperTotals(exam)
  const set = (patch: Partial<ExamDetail>) => setExam((e) => e && { ...e, ...patch })

  /** Any request that answers with the whole exam. True when it worked. */
  const run = async (request: Promise<{ data: ExamDetail }>, done: string) => {
    setConfirm(null)
    setBusy(true)
    try {
      show((await request).data)
      toast.success(done)
      return true
    } catch (err: any) {
      const code = err?.response?.data?.code
      if (code === "stale" || code === "started") {
        setConfirm({
          title: code === "stale" ? "Someone else changed this exam" : "A student has already started",
          text: "Load the latest version? Your unsaved changes will be lost.", label: "Load latest", tone: "warning",
          run: () => { setConfirm(null); load() },
        })
      } else toast.error(errorText(err, "Could not save the exam"), { description: err?.response?.data?.problems?.join(" · ") })
      return false
    } finally {
      setBusy(false)
    }
  }
  const setStatus = (status: "draft" | "scheduled" | "cancelled", done: string) =>
    run(api.post(`/exam-manage/exams/${id}/status`, { status, version: saved.version }), done)
  const remove = async () => {
    setConfirm(null)
    try {
      await api.delete(`/exam-manage/exams/${id}`)
      toast.success("Exam deleted")
      router.push(LIST)
    } catch (err) {
      toast.error(errorText(err, "Could not delete the exam"))
    }
  }
  const scheduled = saved.phase !== "draft" && saved.phase !== "cancelled"
  const missing = [
    ...saved.check.errors,
    ...(!saved.starts_at || !saved.ends_at ? ["Set when the exam opens and closes"] : []),
    ...(!saved.invited ? ["No student matches the chosen branches, sections and years"] : []),
  ]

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
              {started && ` · ${saved.started} of ${saved.invited} started, ${saved.finished} finished`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {may.control && !scheduled && !started && (
              <Button variant="ghost" className="text-danger" disabled={busy} onClick={() => setConfirm({
                title: "Delete exam?", text: `"${saved.title}" will be deleted. The paper it came from stays.`, label: "Delete", tone: "danger", run: remove,
              })}>Delete</Button>
            )}
            <Button variant="outline" className="border-border" disabled={dirty} title={dirty ? "Save first" : undefined}
              onClick={() => router.push(`${LIST}/conduct/${id}/preview`)}><Eye className="h-4 w-4 mr-2" />Preview</Button>
            {may.control && scheduled && !started && (
              <>
                <Button variant="outline" className="border-border" disabled={busy || dirty} onClick={() => setConfirm({
                  title: "Cancel exam?", text: "Students no longer see it. You can restore it as a draft.", label: "Cancel exam", tone: "danger",
                  run: () => setStatus("cancelled", "Exam cancelled"),
                })}>Cancel exam</Button>
                <Button variant="outline" className="border-border" disabled={busy || dirty} title="Hide it from students while you work on it"
                  onClick={() => setStatus("draft", "Exam is a draft again")}>Back to draft</Button>
              </>
            )}
            {may.conduct && saved.phase === "draft" && (
              <Button disabled={busy || dirty || missing.length > 0} title={dirty ? "Save first" : undefined} onClick={() => setConfirm({
                title: "Schedule exam?", label: "Schedule", tone: "success",
                text: `${saved.invited} students of ${saved.college.name} will see it now, and can start from ${formatWhen(saved.starts_at)} to ${formatWhen(saved.ends_at)}.`,
                run: () => setStatus("scheduled", "Exam scheduled"),
              })}>Schedule</Button>
            )}
            {may.control && saved.phase === "cancelled" && <Button disabled={busy} onClick={() => setStatus("draft", "Exam restored as a draft")}>Restore</Button>}
            {may.see_results && scheduled && (
              <Button onClick={() => router.push(`${LIST}/conduct/${id}/results`)}><BarChart3 className="h-4 w-4 mr-2" />Live and results</Button>
            )}
          </div>
        </div>
      </div>

      {!may.control ? (
        <GlassCard className="p-4 text-sm text-muted-foreground">Conducted by {saved.owner_name}. You can look at it, but only they can change it.</GlassCard>
      ) : !may.conduct && (
        <GlassCard className="p-4 text-sm text-muted-foreground">You can no longer conduct exams here, so this exam can&apos;t be edited. If it is scheduled, it still runs.</GlassCard>
      )}

      {started && may.control && <StartedPanel exam={saved} busy={busy} run={run} />}

      <Tabs defaultValue="details">
        <TabsList className="bg-secondary/50 mb-4">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="students">Students</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
          <TabsTrigger value="questions">Questions</TabsTrigger>
        </TabsList>

        {/* Disables every control inside once the exam is locked */}
        <fieldset disabled={!editable || busy} className="min-w-0">
          <TabsContent value="details" className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <GlassCard className="xl:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextField id="exam-title" label="Title" maxLength={200} value={exam.title} onChange={(e) => set({ title: e.target.value })} />
              <TypeSelect id="exam-type" types={meta?.types ?? []} value={exam.type} onChange={(type) => set({ type })} />
              <TextField id="exam-opens" label="Opens" type="datetime-local" value={toLocalInput(exam.starts_at)} onChange={(e) => set({ starts_at: fromLocalInput(e.target.value) })} />
              <div>
                <TextField id="exam-closes" label="Closes" type="datetime-local" value={toLocalInput(exam.ends_at)} onChange={(e) => set({ ends_at: fromLocalInput(e.target.value) })} />
                <p className="mt-1 text-xs text-muted-foreground">Last moment to start. Everyone who started still gets the full time.</p>
              </div>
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
                  <NumberInput id="exam-time" disabled={!editPaper} className="bg-secondary/50" value={exam.duration_mins} onChange={(duration_mins) => set({ duration_mins })} />
                </div>
              )}
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="exam-instructions">Instructions for students (optional)</Label>
                <Textarea id="exam-instructions" rows={4} maxLength={5000} className="bg-secondary/50"
                  value={exam.instructions ?? ""} onChange={(e) => set({ instructions: e.target.value })} />
              </div>
            </GlassCard>
            <GlassCard className="space-y-4">
              <dl className="grid grid-cols-3 gap-2 text-center">
                {[["Questions", totals.questions], ["Marks", totals.marks], ["Minutes", totals.minutes ?? "–"]].map(([label, value]) => (
                  <div key={label}>
                    <dd className="text-2xl font-bold tabular-nums text-foreground">{value}</dd>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                  </div>
                ))}
              </dl>
              <div className="border-t border-border pt-4 space-y-2">
                <h2 className="text-sm font-semibold text-foreground">Check{dirty && <span className="font-normal text-muted-foreground"> (last saved version)</span>}</h2>
                <CheckList check={{ errors: missing, warnings: saved.check.warnings }} />
              </div>
              <p className="border-t border-border pt-4 text-xs text-muted-foreground">
                {saved.paper ? `From the paper "${saved.paper.title}".` : "The paper it was made from is no longer there."}{" "}
                {saved.is_modified ? "The questions, marks or time were changed for this exam only." : "Nothing in it was changed."}
              </p>
              {editPaper && may.update_paper && saved.is_modified && saved.paper && saved.paper.status !== "archived" && (
                <Button type="button" variant="outline" size="sm" className="border-border" disabled={dirty || saved.check.errors.length > 0} title={dirty ? "Save first" : undefined}
                  onClick={() => setConfirm({
                    title: "Update the paper too?", label: "Update paper", tone: "warning",
                    text: "Future exams from this paper will get these questions, marks and time. Reworded questions also change in your question list, for every paper that uses them. Exams already created stay the same.",
                    run: () => run(api.post(`/exam-manage/exams/${id}/update-paper`), "Paper updated"),
                  })}>Update the paper too</Button>
              )}
            </GlassCard>
          </TabsContent>

          <TabsContent value="students">
            <AudiencePicker collegeId={saved.college.id} value={exam.targets} onChange={(targets) => set({ targets })} />
          </TabsContent>
          <TabsContent value="settings">
            <ExamSettingsForm value={exam.settings} presets={meta?.presets ?? []} onChange={(settings) => set({ settings })} />
          </TabsContent>
          <TabsContent value="questions">
            {editable && !may.edit_paper && <p className="mb-4 text-sm text-muted-foreground">You can use this paper as it is. Changing its questions, marks or time isn&apos;t turned on for you, so its answers aren&apos;t shown.</p>}
            <fieldset disabled={!editPaper} className="min-w-0"><SectionsPanel sections={exam.sections} ownTimer={exam.timer_mode === "section"} editable={editPaper} ownCopy canAdd={may.add_questions} meta={bankMeta}
              onChange={(sections) => set({ sections })} /></fieldset>
          </TabsContent>
        </fieldset>
      </Tabs>

      {editable && (
        <SaveBar summary={`${totals.questions} questions, ${totals.marks} marks`} dirty={dirty} saving={busy} saveLabel="Save exam"
          onDiscard={() => setExam(saved)} onSave={() => run(api.put(`/exam-manage/exams/${id}`, toBody(exam)), "Exam saved")} />
      )}
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
      {guard.dialog}
    </div>
  )
}
