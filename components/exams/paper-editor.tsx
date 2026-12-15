"use client"

import { useCallback, useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Eye } from "lucide-react"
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
import { CheckList } from "@/components/exams/check-list"
import { NumberInput } from "@/components/exams/number-input"
import { SectionsPanel } from "@/components/exams/sections-panel"
import {
  errorText, paperTotals, STATUS_CHIP, useExamBase, useExamMeta,
  type ExamQuestion, type PaperDetail, type PaperStatus,
} from "@/lib/exams"
import { DELETE_PAPER_TEXT } from "@/components/exams/papers-tab"
import { can, CONTENT_DELETE, EXAMS_PUBLISH, isExamOwner } from "@/lib/permissions"
import { useAuthStore } from "@/store/authStore"
import api from "@/lib/api"

const NO_COMPANY = "none"

/** What PUT /papers/<id> takes; also what "unsaved changes" compares. */
const toBody = (p: PaperDetail) => ({
  title: p.title, company_id: p.company_id, instructions: p.instructions ?? "", timer_mode: p.timer_mode,
  duration_mins: p.duration_mins, version: p.version,
  sections: p.sections.map((s) => ({
    ...s,
    questions: s.questions.map(({ question, ...item }) => ({ question_id: question.id, ...item })),
  })),
})

/** A bank paper, or a vendor's or college's own. */
export function PaperEditor() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const LIST = useExamBase()
  const { meta, reload: reloadMeta } = useExamMeta()

  const [saved, setSaved] = useState<PaperDetail | null>(null)
  const [paper, setPaper] = useState<PaperDetail | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)

  const show = (p: PaperDetail) => { setSaved(p); setPaper(p) }
  const load = useCallback(() => {
    setLoadError(null)
    api.get(`/exam-bank/papers/${id}`)
      .then((r) => show(r.data))
      .catch((err) => setLoadError(err?.response?.status === 404 ? "This paper no longer exists." : "Could not load the paper."))
  }, [id])
  useEffect(load, [load])

  const dirty = !!paper && !!saved && JSON.stringify(toBody(paper)) !== JSON.stringify(toBody(saved))
  const guard = useLeaveGuard(dirty, () => router.push(LIST))

  if (loadError) return <EditorLoadError message={loadError} onBack={() => router.push(LIST)} onRetry={load} />
  if (!paper || !saved) return <EditorLoading />

  const othersPaper = !!saved.owner_name          // the super admin may look at it, not change it
  const canPublish = !othersPaper && (isExamOwner(user) || can(user, EXAMS_PUBLISH))
  const editable = paper.status === "draft" && !othersPaper
  const totals = paperTotals(paper)
  const set = (patch: Partial<PaperDetail>) => setPaper((p) => p && { ...p, ...patch })

  const failed = (err: any, fallback: string) => {
    if (err?.response?.data?.code === "stale") {
      setConfirm({
        title: "Someone else changed this paper", text: "Load the latest version? Your unsaved changes will be lost.",
        label: "Load latest", tone: "warning", run: () => { setConfirm(null); load() },
      })
    } else toast.error(errorText(err, fallback), { description: err?.response?.data?.problems?.join(" · ") })
  }

  const save = async () => {
    setBusy(true)
    try {
      show((await api.put(`/exam-bank/papers/${id}`, toBody(paper))).data)
      toast.success("Paper saved")
    } catch (err) {
      failed(err, "Could not save the paper")
    } finally {
      setBusy(false)
    }
  }

  const setStatus = async (status: PaperStatus, done: string) => {
    setConfirm(null)
    setBusy(true)
    try {
      show((await api.post(`/exam-bank/papers/${id}/status`, { status, version: paper.version })).data)
      toast.success(done)
    } catch (err) {
      failed(err, "Could not change the paper")
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setConfirm(null)
    try {
      await api.delete(`/exam-bank/papers/${id}`)
      toast.success("Paper deleted")
      router.push(LIST)
    } catch (err) {
      toast.error(errorText(err, "Could not delete the paper"))
    }
  }

  // A question is saved straight to the bank: refresh it in both copies, so it isn't an unsaved change
  const questionSaved = (q: ExamQuestion) => {
    const refresh = (p: PaperDetail | null) => p && {
      ...p,
      sections: p.sections.map((s) => ({ ...s, questions: s.questions.map((i) => (i.question.id === q.id ? { ...i, question: q } : i)) })),
    }
    setPaper(refresh)
    setSaved(refresh)
    reloadMeta()
  }

  return (
    <div className="space-y-6">
      <div>
        {guard.leave(isExamOwner(user) ? "Exams" : "Exam papers")}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-2xl font-bold font-serif text-foreground truncate">{saved.title}</h1>
            <Badge variant="outline" className={STATUS_CHIP[saved.status].className}>{STATUS_CHIP[saved.status].label}</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            {(canPublish || (editable && can(user, CONTENT_DELETE))) && (
              <Button variant="ghost" className="text-danger" disabled={busy} onClick={() => setConfirm({
                title: `Delete "${saved.title}"?`, text: DELETE_PAPER_TEXT, label: "Delete", tone: "danger", run: remove,
              })}>Delete</Button>
            )}
            {canPublish && saved.status !== "archived" && (
              <Button variant="outline" className="border-border" disabled={busy || dirty} onClick={() => setConfirm({
                title: "Archive paper?", text: "It can't be used for new exams until you restore it.", label: "Archive", tone: "warning",
                run: () => setStatus("archived", "Paper archived"),
              })}>Archive</Button>
            )}
            <Button variant="outline" className="border-border" disabled={dirty} title={dirty ? "Save first" : undefined}
              onClick={() => router.push(`${LIST}/papers/${id}/preview`)}>
              <Eye className="h-4 w-4 mr-2" />Preview
            </Button>
            {canPublish && saved.status === "draft" && (
              <Button disabled={busy || dirty || saved.check.errors.length > 0} title={dirty ? "Save first" : undefined}
                onClick={() => setStatus("ready", "Paper is ready for exams")}>Make ready</Button>
            )}
            {canPublish && saved.status === "ready" && (
              <Button disabled={busy} onClick={() => setConfirm({
                title: "Reopen paper?", text: "It becomes a draft, and can't be used for new exams until you make it ready again.", label: "Reopen", tone: "warning",
                run: () => setStatus("draft", "Paper is a draft again"),
              })}>Reopen to edit</Button>
            )}
            {canPublish && saved.status === "archived" && (
              <Button disabled={busy} onClick={() => setStatus("draft", "Paper restored as a draft")}>Restore</Button>
            )}
          </div>
        </div>
        {!editable && (
          <p className="mt-2 text-sm text-muted-foreground">
            {othersPaper ? `This paper belongs to ${saved.owner_name}. Only they can change it. It is `
              : canPublish ? "This paper can't be changed while it is " : "Only an exam manager or the super admin can change a paper that is "}{saved.status}.
          </p>
        )}
      </div>

      {/* Disables every control inside when the paper isn't a draft */}
      <fieldset disabled={!editable || busy} className="min-w-0 space-y-6">
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <GlassCard className="xl:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextField id="paper-title" label="Title" maxLength={200} value={paper.title} onChange={(e) => set({ title: e.target.value })} />
            {!isExamOwner(user) && <div className="space-y-1.5">
              <Label htmlFor="paper-company">Company pattern</Label>
              <Select value={paper.company_id === null ? NO_COMPANY : String(paper.company_id)}
                onValueChange={(v) => set({ company_id: v === NO_COMPANY ? null : Number(v) })}>
                <SelectTrigger id="paper-company" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_COMPANY}>None</SelectItem>
                  {(meta?.companies ?? (paper.company ? [paper.company] : [])).map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>}
            <div className="space-y-1.5">
              <Label htmlFor="paper-timer">Timer</Label>
              <Select value={paper.timer_mode} onValueChange={(v) => set({ timer_mode: v as PaperDetail["timer_mode"] })}>
                <SelectTrigger id="paper-timer" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="whole">One for the whole exam</SelectItem>
                  <SelectItem value="section">One for each section</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {paper.timer_mode === "whole" && (
              <div className="space-y-1.5">
                <Label htmlFor="paper-time">Time (minutes)</Label>
                <NumberInput id="paper-time" className="bg-secondary/50" value={paper.duration_mins} onChange={(duration_mins) => set({ duration_mins })} />
              </div>
            )}
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="paper-instructions">Instructions for students (optional)</Label>
              <Textarea id="paper-instructions" rows={3} maxLength={5000} className="bg-secondary/50"
                value={paper.instructions ?? ""} onChange={(e) => set({ instructions: e.target.value })} />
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
              <CheckList check={saved.check} />
            </div>
          </GlassCard>
        </div>

        <SectionsPanel sections={paper.sections} ownTimer={paper.timer_mode === "section"} editable={editable} meta={meta}
          onChange={(sections) => set({ sections })} onQuestionSaved={questionSaved} />
      </fieldset>

      {editable && (
        <SaveBar summary={`${totals.questions} questions, ${totals.marks} marks`} dirty={dirty} saving={busy} saveLabel="Save paper"
          onDiscard={() => setPaper(saved)} onSave={save} />
      )}

      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
      {guard.dialog}
    </div>
  )
}
