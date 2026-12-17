"use client"

import { useState } from "react"
import { ArrowLeft as Left, ArrowRight as Right, Plus, Trash2 } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { Button } from "@/components/ui/button"
import { QuestionDialog } from "@/components/exams/question-dialog"
import { QuestionPicker } from "@/components/exams/question-picker"
import { SectionEditor } from "@/components/exams/section-editor"
import { WrittenQuestionDialog } from "@/components/exams/written-question-dialog"
import { isWritten, useExamBase, type ExamMeta, type ExamQuestion, type PaperSection, type QuestionFields } from "@/lib/exams"
import { cn } from "@/lib/utils"

const SECTION_NAME: Partial<Record<PaperSection["type"], string>> = { coding: "Coding", essay: "Essay", speaking: "Spoken English" }
const ADD_LABEL: Record<PaperSection["type"], string> = {
  mcq: "Add section", coding: "Add coding section", essay: "Add essay section", speaking: "Add speaking section",
}
const newSection = (n: number, type: PaperSection["type"]): PaperSection => ({
  name: SECTION_NAME[type] ?? `Section ${n}`, type, duration_mins: null, marks: type === "mcq" ? 1 : 10, negative_marks: 0,
  shuffle_questions: true, shuffle_options: true, pick_count: null, questions: [],
})

/**
 * The sections of a paper or of an exam's copy, and the questions in them.
 * `ownCopy`: questions are changed only here, not in the bank.
 */
export function SectionsPanel({ sections, ownTimer, editable, ownCopy = false, canAdd = true, meta, onChange, onQuestionSaved }: {
  sections: PaperSection[]
  ownTimer: boolean
  editable: boolean
  ownCopy?: boolean
  /** May add questions from their own list (bank questions, for the CareerEzi team) */
  canAdd?: boolean
  meta: ExamMeta | null
  onChange: (sections: PaperSection[]) => void
  /** A question was saved to the bank (not with `ownCopy`). */
  onQuestionSaved?: (q: ExamQuestion) => void
}) {
  const base = useExamBase()
  const [open, setOpen] = useState(0)                    // index of the section being edited
  const [dialog, setDialog] = useState<"picker" | ExamQuestion | null>(null)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)
  const current = Math.min(open, sections.length - 1)
  const section = sections[current]

  const setSection = (index: number, patch: Partial<PaperSection>) =>
    onChange(sections.map((s, i) => (i === index ? { ...s, ...patch } : s)))
  const moveSection = (by: 1 | -1) => {
    const next = [...sections]
    ;[next[current], next[current + by]] = [next[current + by], next[current]]
    onChange(next)
    setOpen(current + by)
  }
  const removeSection = () => {
    setConfirm(null)
    onChange(sections.filter((_, i) => i !== current))
    setOpen(Math.max(0, current - 1))
  }
  const moveQuestions = (ids: Set<number>, target: number) => {
    const moving = section.questions.filter((q) => ids.has(q.question.id))
    onChange(sections.map((s, i) =>
      i === current ? { ...s, questions: s.questions.filter((q) => !ids.has(q.question.id)) }
        : i === target ? { ...s, questions: [...s.questions, ...moving] } : s))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {sections.map((s, i) => (
          // Not a form control, so a paper that can't be edited can still be read section by section
          <a key={i} role="button" tabIndex={0} aria-pressed={i === current} onClick={() => setOpen(i)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(i) } }}
            className={cn("cursor-pointer rounded-lg border px-3 py-1.5 text-sm transition-colors",
              i === current ? "border-primary bg-primary/10 text-primary font-medium" : "border-border text-muted-foreground hover:text-foreground")}>
            {s.name || "Unnamed section"} ({s.questions.length})
          </a>
        ))}
        {editable && (
          <>
            {(["mcq", "coding", "essay", "speaking"] as const).map((type) => (
              <Button key={type} type="button" variant="outline" size="sm" className="border-border"
                onClick={() => { setOpen(sections.length); onChange([...sections, newSection(sections.length + 1, type)]) }}>
                <Plus className="h-4 w-4 mr-1" />{ADD_LABEL[type]}
              </Button>
            ))}
            {section && (
              <div className="ml-auto flex gap-1">
                <Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label="Move section earlier" title="Move section earlier"
                  disabled={current === 0} onClick={() => moveSection(-1)}><Left className="h-4 w-4" /></Button>
                <Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label="Move section later" title="Move section later"
                  disabled={current === sections.length - 1} onClick={() => moveSection(1)}><Right className="h-4 w-4" /></Button>
                <Button type="button" size="icon" variant="ghost" className="h-8 w-8 hover:text-danger" aria-label="Remove section" title="Remove section"
                  onClick={() => (section.questions.length ? setConfirm({
                    title: "Remove section?", text: `"${section.name}" and its ${section.questions.length} questions leave this paper. The questions are kept.`,
                    label: "Remove", tone: "danger", run: removeSection,
                  }) : removeSection())}><Trash2 className="h-4 w-4" /></Button>
              </div>
            )}
          </>
        )}
      </div>

      {section ? (
        <SectionEditor key={current} section={section} ownTimer={ownTimer} editable={editable}
          otherSections={sections.map((s, index) => ({ index, name: s.name, type: s.type })).filter((s) => s.index !== current && s.type === section.type)}
          onChange={(patch) => setSection(current, patch)} onMoveTo={moveQuestions}
          onAddQuestions={canAdd ? () => setDialog("picker") : undefined} onEditQuestion={(q) => {
            if (q.kind !== "coding") setDialog(q)
            // Its own page. In a new tab: this one may have unsaved changes
            else window.open(`${base}/coding/${q.id}`, "_blank")
          }} canOpenProblems={canAdd} />
      ) : (
        <GlassCard className="py-12 text-center text-sm text-muted-foreground">Add a section such as Aptitude or Technical to start.</GlassCard>
      )}

      {dialog === "picker" && section && (
        <QuestionPicker sectionName={section.name} type={section.type} meta={meta} onClose={() => setDialog(null)}
          inPaper={new Set(sections.flatMap((s) => s.questions.map((q) => q.question.id)))}
          onAdd={(questions) => setSection(current, {
            questions: [...section.questions, ...questions.map((question) => ({ question, marks: null, negative_marks: null, is_fixed: false }))],
          })} />
      )}
      {dialog && dialog !== "picker" && (() => {
        const keep = ownCopy ? (edit: QuestionFields) => setSection(current, {
          questions: section.questions.map((i) => (i.question.id === dialog.id ? { ...i, edit, question: { ...i.question, ...edit } } : i)),
        }) : undefined
        return isWritten(dialog.kind)
          ? <WrittenQuestionDialog question={dialog} meta={meta} onClose={() => setDialog(null)} onSaved={onQuestionSaved} onKeep={keep} />
          : <QuestionDialog question={dialog} meta={meta} onClose={() => setDialog(null)} onSaved={onQuestionSaved} onKeep={keep} />
      })()}
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
    </div>
  )
}
