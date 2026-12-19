"use client"

import { useCallback, useEffect, useState } from "react"
import {
  AlertTriangle, ArrowLeft, Brain, CheckCircle2, ChevronDown, Loader2, Pencil, Search, Trash2, Upload, X,
} from "lucide-react"
import { motion } from "framer-motion"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import api from "@/lib/api"
import { can, CONTENT_DELETE } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/authStore"

/** What the panel shows: a lesson's practice MCQs or a level's assignment. */
export interface QuestionSource {
  kind: "mcq" | "assignment"
  /** Lesson id for MCQs, level id for assignments */
  id: number
  title: string
}

interface CourseQuestion {
  id: number
  question: string
  option_a: string
  option_b: string
  option_c: string
  option_d: string
  option_e?: string | null
  correct_option: string
  explanation?: string | null
  difficulty: "Easy" | "Medium" | "Hard"
  points: number
  topic?: string
  subtopic?: string
}

const LETTERS = ["a", "b", "c", "d", "e"] as const
type OptionKey = `option_${(typeof LETTERS)[number]}`

const difficultyChip: Record<string, string> = {
  Easy: "chip chip-success",
  Medium: "chip chip-warning",
  Hard: "chip chip-danger",
}

const plural = (n: number) => `${n} question${n !== 1 ? "s" : ""}`

const errorText = (err: unknown, fallback: string) =>
  (err as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback

export function CourseQuestionsPanel({ source, onClose, onUploadClick, onChanged }: {
  source: QuestionSource
  onClose: () => void
  onUploadClick: () => void
  onChanged: () => void
}) {
  const isMcq = source.kind === "mcq"
  const listUrl = isMcq ? `/super-admin/lessons/${source.id}/mcq` : `/super-admin/levels/${source.id}/assignments`
  const itemUrl = (id: number) => (isMcq ? `/super-admin/mcq/${id}` : `${listUrl}/${id}`)

  const canClear = can(useAuthStore((s) => s.user), CONTENT_DELETE) && isMcq
  const [questions, setQuestions] = useState<CourseQuestion[]>([])
  const [state, setState] = useState<"loading" | "ready" | "error">("loading")
  const [search, setSearch] = useState("")
  const [openId, setOpenId] = useState<number | null>(null)
  const [editing, setEditing] = useState<CourseQuestion | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CourseQuestion | null>(null)
  const [clearConfirm, setClearConfirm] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setState("loading")
    try {
      const res = await api.get(listUrl)
      setQuestions(res.data)
      setState("ready")
    } catch {
      setState("error")
    }
  }, [listUrl])

  useEffect(() => { load() }, [load])

  const needle = search.trim().toLowerCase()
  const filtered = questions
    .map((q, i) => ({ q, number: i + 1 }))
    .filter(({ q }) => q.question.toLowerCase().includes(needle))

  const removeOne = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      await api.delete(itemUrl(deleteTarget.id))
      setQuestions((prev) => prev.filter((q) => q.id !== deleteTarget.id))
      setDeleteTarget(null)
      onChanged()
      toast.success("Question deleted")
    } catch (err) {
      toast.error(errorText(err, "Delete failed"))
    } finally {
      setBusy(false)
    }
  }

  const removeAll = async () => {
    setBusy(true)
    try {
      await api.delete(listUrl)
      setQuestions([])
      setClearConfirm(false)
      onChanged()
      toast.success("All questions deleted")
    } catch (err) {
      toast.error(errorText(err, "Delete failed"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 bg-black/60 overflow-y-auto">
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={isMcq ? "Lesson MCQs" : "Level assignment"}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="w-full max-w-3xl bg-popover border border-border rounded-2xl shadow-2xl flex flex-col h-[calc(100dvh-1.5rem)] sm:h-[85dvh] my-auto overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {editing && (
              <Button size="sm" variant="ghost" className="h-8 w-8 p-0 flex-shrink-0"
                aria-label="Back to questions" onClick={() => setEditing(null)}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-foreground">
                {editing ? "Edit question" : isMcq ? "MCQs" : "Assignment questions"}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5 truncate">{source.title}</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close"
            className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
            <X className="h-4 w-4" />
          </button>
        </div>

        {editing ? (
          <EditForm
            question={editing}
            isMcq={isMcq}
            url={itemUrl(editing.id)}
            onCancel={() => setEditing(null)}
            onSaved={(saved) => {
              setQuestions((prev) => prev.map((q) => (q.id === saved.id ? saved : q)))
              setOpenId(saved.id)
              setEditing(null)
            }}
          />
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 px-4 sm:px-6 py-3 border-b border-border flex-shrink-0">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input placeholder="Search questions…" aria-label="Search questions" value={search}
                  onChange={(e) => setSearch(e.target.value)} className="pl-9 h-9 bg-secondary/50" />
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="border-border h-9 text-xs gap-1.5 flex-1 sm:flex-none"
                  onClick={onUploadClick}>
                  <Upload className="h-3.5 w-3.5" />Upload CSV
                </Button>
                {canClear && questions.length > 0 && (
                  <Button size="sm" variant="outline"
                    className="border-danger/30 text-danger hover:bg-danger/10 h-9 text-xs gap-1.5 flex-1 sm:flex-none"
                    onClick={() => setClearConfirm(true)}>
                    <Trash2 className="h-3.5 w-3.5" />Delete all
                  </Button>
                )}
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
              {state === "loading" ? (
                <div className="space-y-2 p-6">
                  {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-14 rounded-lg bg-secondary animate-pulse" />)}
                </div>
              ) : state === "error" ? (
                <div className="flex flex-col items-center justify-center h-full py-12 text-center">
                  <p className="text-sm text-muted-foreground">The questions could not be loaded.</p>
                  <Button size="sm" variant="outline" className="mt-4" onClick={load}>Try again</Button>
                </div>
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full py-12 text-center">
                  <Brain className="h-10 w-10 text-muted-foreground mb-3" />
                  <p className="text-sm text-muted-foreground">
                    {needle ? "No questions match your search" : "No questions uploaded yet"}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border/50">
                  {filtered.map(({ q, number }) => {
                    const open = openId === q.id
                    return (
                      <div key={q.id} className="px-4 sm:px-6 py-3">
                        <div className="flex items-start gap-2">
                          <button type="button" aria-expanded={open}
                            className="flex items-start gap-3 flex-1 min-w-0 text-left"
                            onClick={() => setOpenId(open ? null : q.id)}>
                            <span className="text-xs text-muted-foreground w-6 text-right flex-shrink-0 mt-0.5 font-mono">{number}</span>
                            <span className="flex-1 min-w-0">
                              <span className={cn("text-sm text-foreground leading-snug whitespace-pre-wrap break-words", open ? "block" : "line-clamp-2")}>
                                {q.question}
                              </span>
                              <span className="flex flex-wrap items-center gap-2 mt-1.5">
                                <Badge variant="outline" className={cn("text-[10px] px-1.5 py-0", difficultyChip[q.difficulty])}>{q.difficulty}</Badge>
                                <span className="text-[11px] text-muted-foreground">{q.points} pt{q.points !== 1 ? "s" : ""}</span>
                                {!isMcq && q.topic && (
                                  <span className="text-[11px] text-muted-foreground">{q.topic} · {q.subtopic}</span>
                                )}
                              </span>
                            </span>
                            <ChevronDown className={cn("h-4 w-4 mt-0.5 text-muted-foreground transition-transform flex-shrink-0", open && "rotate-180")} />
                          </button>
                          <Button size="sm" variant="ghost" aria-label={`Edit question ${number}`} title="Edit"
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground flex-shrink-0"
                            onClick={() => setEditing(q)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" variant="ghost" aria-label={`Delete question ${number}`} title="Delete"
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-danger flex-shrink-0"
                            onClick={() => setDeleteTarget(q)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        {open && (
                          <div className="mt-3 ml-9 space-y-1.5">
                            {LETTERS.map((letter) => {
                              const text = q[`option_${letter}` as OptionKey]
                              if (!text) return null
                              const correct = q.correct_option === letter.toUpperCase()
                              return (
                                <div key={letter} className={cn(
                                  "flex items-start gap-2 text-xs px-2.5 py-1.5 rounded-lg border",
                                  correct ? "bg-success/10 border-success/20 text-success" : "border-border/50 text-muted-foreground"
                                )}>
                                  <span className="font-bold flex-shrink-0 w-4">{letter.toUpperCase()}.</span>
                                  <span className="min-w-0 break-words whitespace-pre-wrap">{text}</span>
                                  {correct && <CheckCircle2 aria-label="Correct" className="h-3.5 w-3.5 ml-auto flex-shrink-0 mt-0.5" />}
                                </div>
                              )
                            })}
                            {q.explanation && (
                              <p className="px-2.5 py-2 rounded-lg bg-primary/5 border border-primary/20 text-xs text-muted-foreground whitespace-pre-wrap">
                                <span className="text-primary font-medium">Explanation: </span>{q.explanation}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {state === "ready" && questions.length > 0 && (
              <p className="px-4 sm:px-6 py-3 border-t border-border flex-shrink-0 text-xs text-muted-foreground">
                {needle ? `${filtered.length} of ${plural(questions.length)}` : plural(questions.length)}
              </p>
            )}
          </>
        )}
      </motion.div>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-danger" />Delete question
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p className="line-clamp-3 text-foreground">{deleteTarget?.question}</p>
                <p>
                  {isMcq
                    ? "Students' answers to it are deleted too. To fix a mistake, edit it instead."
                    : "Scores students already have stay as they are. To fix a mistake, edit it instead."}
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); removeOne() }} disabled={busy} className="bg-danger hover:bg-danger/90 text-white">
              {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={clearConfirm} onOpenChange={setClearConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-danger" />Delete all questions
            </AlertDialogTitle>
            <AlertDialogDescription>
              Delete all <strong>{plural(questions.length)}</strong> of <strong>{source.title}</strong>?
              Students&apos; answers to them are deleted too. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); removeAll() }} disabled={busy} className="bg-danger hover:bg-danger/90 text-white">
              {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Delete all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function EditForm({ question, isMcq, url, onCancel, onSaved }: {
  question: CourseQuestion
  isMcq: boolean
  url: string
  onCancel: () => void
  onSaved: (q: CourseQuestion) => void
}) {
  const [form, setForm] = useState(question)
  const [points, setPoints] = useState(String(question.points))
  const [saving, setSaving] = useState(false)
  const set = (changes: Partial<CourseQuestion>) => setForm((f) => ({ ...f, ...changes }))

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const body = { ...form, points: Number(points) }
      await api.patch(url, body)
      toast.success("Question updated")
      onSaved(body)
    } catch (err) {
      toast.error(errorText(err, "Could not save the question"))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5 space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="q-text">Question</Label>
          <Textarea id="q-text" required value={form.question} onChange={(e) => set({ question: e.target.value })} />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium mb-2">Options (select the correct one)</legend>
          {LETTERS.slice(0, isMcq ? 5 : 4).map((letter) => {
            const key = `option_${letter}` as OptionKey
            const upper = letter.toUpperCase()
            return (
              <div key={letter} className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm font-medium cursor-pointer w-10 flex-shrink-0">
                  <input type="radio" name="correct" className="accent-primary" aria-label={`Option ${upper} is correct`}
                    checked={form.correct_option === upper} onChange={() => set({ correct_option: upper })} />
                  {upper}
                </label>
                <Input aria-label={`Option ${upper}`} required={letter !== "e"} maxLength={500}
                  placeholder={letter === "e" ? "Optional" : undefined}
                  value={form[key] ?? ""} onChange={(e) => set({ [key]: e.target.value })} />
              </div>
            )
          })}
        </fieldset>

        <div className="space-y-1.5">
          <Label htmlFor="q-explanation">Explanation</Label>
          <Textarea id="q-explanation" placeholder="Optional" value={form.explanation ?? ""}
            onChange={(e) => set({ explanation: e.target.value })} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          {!isMcq && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="q-topic">Topic</Label>
                <Input id="q-topic" required maxLength={100} value={form.topic ?? ""} onChange={(e) => set({ topic: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="q-subtopic">Subtopic</Label>
                <Input id="q-subtopic" required maxLength={100} value={form.subtopic ?? ""} onChange={(e) => set({ subtopic: e.target.value })} />
              </div>
            </>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="q-difficulty">Difficulty</Label>
            <Select value={form.difficulty} onValueChange={(v) => set({ difficulty: v as CourseQuestion["difficulty"] })}>
              <SelectTrigger id="q-difficulty" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["Easy", "Medium", "Hard"].map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="q-points">Points</Label>
            <Input id="q-points" type="number" required min={1} max={100} value={points} onChange={(e) => setPoints(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 sm:px-6 py-3 border-t border-border flex-shrink-0">
        <p className="text-xs text-muted-foreground flex-1">Points and scores students already have do not change.</p>
        <div className="flex gap-2">
          <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>Cancel</Button>
          <Button type="submit" className="flex-1" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Save
          </Button>
        </div>
      </div>
    </form>
  )
}
