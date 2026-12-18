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
import { reachText } from "@/components/exams/group-dialogs"
import { can, CONTENT_DELETE, EXAMS_PUBLISH, isExamOwner } from "@/lib/permissions"
import { useAuthStore } from "@/store/authStore"
import api from "@/lib/api"

/** What PUT /papers/<id> takes; also what "unsaved changes" compares. */
const toBody = (p: PaperDetail) => ({
  title: p.title, group_id: p.group_id, instructions: p.instructions ?? "", timer_mode: p.timer_mode,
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
  const base = useExamBase()
  const LIST = `${base}?tab=papers`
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
  const isBank = !isExamOwner(user) && !othersPaper
  const groups = meta?.groups ?? []
  const group = groups.find((g) => g.id === saved.group_id)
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
        {guard.leave("Papers")}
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
              onClick={() => router.push(`${base}/papers/${id}/preview`)}>
              <Eye className="h-4 w-4 mr-2" />Preview
            </Button>
            {canPublish && saved.status === "draft" && (
              <Button disabled={busy || dirty || saved.check.errors.length > 0} title={dirty ? "Save first" : undefined}
                onClick={() => (group ? setConfirm({
                  title: "Make the paper ready?", label: "Make ready", tone: "success", text: `${reachText(group)} It can't be changed while it is ready.`,
                  run: () => setStatus("ready", "Paper is ready for exams"),
                }) : setStatus("ready", "Paper is ready for exams"))}>Make ready</Button>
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
        <SectionsPanel sections={paper.sections} ownTimer={paper.timer_mode === "section"} editable={editable} meta={meta}
          onChange={(sections) => set({ sections })} onQuestionSaved={questionSaved}
          details={{ openFirst: isBank && !saved.group_id, body: (
            <GlassCard className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className={isBank ? "" : "sm:col-span-2"}>
                <TextField id="paper-title" label="Title" maxLength={200} value={paper.title} onChange={(e) => set({ title: e.target.value })} />
              </div>
              {isBank && <div className="space-y-1.5">
                <Label htmlFor="paper-group">Group</Label>
                <Select value={paper.group_id === null ? "" : String(paper.group_id)} onValueChange={(v) => v && set({ group_id: Number(v) })}>
                  <SelectTrigger id="paper-group" className="w-full"><SelectValue placeholder="Choose a group" /></SelectTrigger>
                  <SelectContent>
                    {(groups.length ? groups : paper.group ? [paper.group] : []).map((g) => <SelectItem key={g.id} value={String(g.id)}>{g.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Colleges that have the group can use this paper once it is ready.</p>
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
                {paper.timer_mode === "section" && <p className="text-xs text-muted-foreground">Set the time in each section. Students can&apos;t go back to an earlier section.</p>}
              </div>
              {paper.timer_mode === "whole" && (
                <div className="space-y-1.5">
                  <Label htmlFor="paper-time">Time (minutes)</Label>
                  <NumberInput id="paper-time" className="bg-secondary/50" value={paper.duration_mins} onChange={(duration_mins) => set({ duration_mins })} />
                </div>
              )}
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="paper-instructions">Instructions for students (optional)</Label>
                <Textarea id="paper-instructions" rows={6} maxLength={5000} className="bg-secondary/50"
                  value={paper.instructions ?? ""} onChange={(e) => set({ instructions: e.target.value })} />
              </div>
            </GlassCard>
          ) }}
          aside={(
            <GlassCard className="space-y-4 p-4">
              <dl className="grid grid-cols-3 gap-2 text-center">
                {[["Questions", totals.questions], ["Marks", totals.marks], ["Minutes", totals.minutes ?? "–"]].map(([label, value]) => (
                  <div key={label}>
                    <dd className="text-xl font-bold tabular-nums text-foreground">{value}</dd>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                  </div>
                ))}
              </dl>
              <div className="space-y-2 border-t border-border pt-4">
                <h2 className="text-sm font-semibold text-foreground">{saved.check.errors.length ? "Still to do" : "Check"}{dirty && <span className="font-normal text-muted-foreground"> (last saved version)</span>}</h2>
                <CheckList check={saved.check} />
              </div>
            </GlassCard>
          )} />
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
