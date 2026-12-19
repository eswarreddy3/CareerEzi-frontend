"use client"

import { useState, type ReactNode } from "react"
import { ArrowDown, ArrowUp, Code2, FileText, ListChecks, Mic, PenLine, Plus, Trash2 } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { QuestionDialog } from "@/components/exams/question-dialog"
import { QuestionPicker } from "@/components/exams/question-picker"
import { SectionEditor } from "@/components/exams/section-editor"
import { WrittenQuestionDialog } from "@/components/exams/written-question-dialog"
import { isWritten, paperTotals, useExamBase, type ExamMeta, type ExamQuestion, type PaperSection, type QuestionFields } from "@/lib/exams"
import { cn } from "@/lib/utils"

const SECTION_NAME: Partial<Record<PaperSection["type"], string>> = { coding: "Coding", essay: "Essay", speaking: "Spoken English" }
const KINDS: { type: PaperSection["type"]; label: string; hint: string; Icon: typeof Mic }[] = [
  { type: "mcq", label: "Multiple choice", hint: "Aptitude, technical, verbal...", Icon: ListChecks },
  { type: "coding", label: "Coding", hint: "Problems marked by their tests", Icon: Code2 },
  { type: "essay", label: "Essay", hint: "Marked by AI after the exam", Icon: PenLine },
  { type: "speaking", label: "Spoken English", hint: "Marked by AI after the exam", Icon: Mic },
]
const newSection = (n: number, type: PaperSection["type"]): PaperSection => ({
  name: SECTION_NAME[type] ?? `Section ${n}`, type, duration_mins: null, marks: type === "mcq" ? 1 : 10, negative_marks: 0,
  shuffle_questions: true, shuffle_options: true, pick_count: null, questions: [],
})

const DETAILS = -1

/** What one student gets from a section. */
function sectionLine(s: PaperSection, ownTimer: boolean): string {
  const { questions, marks } = paperTotals({ timer_mode: "whole", duration_mins: null, sections: [s] })
  return [`${questions} ${questions === 1 ? "question" : "questions"}`, `${marks} marks`, ownTimer && (s.duration_mins ? `${s.duration_mins} min` : "no time set")].filter(Boolean).join(" · ")
}

/**
 * The sections of a paper or of an exam's copy, and the questions in them.
 * On wide screens: the list of sections, the open one, and `aside` next to each other.
 * `ownCopy`: questions are changed only here, not in the bank.
 * `details`: the paper's own fields, as the first entry of the list.
 */
export function SectionsPanel({ sections, ownTimer, editable, ownCopy = false, canAdd = true, meta, onChange, onQuestionSaved, details, aside }: {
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
  details?: { body: ReactNode; openFirst: boolean }
  aside?: ReactNode
}) {
  const base = useExamBase()
  const [open, setOpen] = useState(details && (details.openFirst || !sections.length) ? DETAILS : 0)                    // index of the section being edited
  const [dialog, setDialog] = useState<"picker" | ExamQuestion | null>(null)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)
  const current = open === DETAILS && details ? DETAILS : Math.min(Math.max(open, 0), sections.length - 1)
  const section = current === DETAILS ? undefined : sections[current]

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
    const moving = section!.questions.filter((q) => ids.has(q.question.id))
    onChange(sections.map((s, i) =>
      i === current ? { ...s, questions: s.questions.filter((q) => !ids.has(q.question.id)) }
        : i === target ? { ...s, questions: [...s.questions, ...moving] } : s))
  }

  const item = (index: number, title: string, line: string, Icon: typeof Mic) => (
    // Not a form control, so a paper that can't be edited can still be read section by section
    <a key={index} role="button" tabIndex={0} aria-pressed={index === current} onClick={() => setOpen(index)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(index) } }}
      className={cn("flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 transition-colors",
        index === current ? "border-primary bg-primary/10" : "border-border bg-card hover:border-primary/40")}>
      <Icon className={cn("mt-0.5 h-4 w-4 flex-shrink-0", index === current ? "text-primary" : "text-muted-foreground")} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-foreground">{title}</span>
        <span className="block text-xs text-muted-foreground">{line}</span>
      </span>
    </a>
  )

  return (
    <div className={cn("grid grid-cols-1 gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start", aside && "2xl:grid-cols-[15rem_minmax(0,1fr)_17rem]")}>
      <nav aria-label="Sections" className="flex flex-col gap-2 lg:sticky lg:top-4">
        {details && item(DETAILS, "Paper details", "Title, time and instructions", FileText)}
        {sections.map((s, i) => item(i, s.name || "Unnamed section", sectionLine(s, ownTimer), KINDS.find((k) => k.type === s.type)!.Icon))}
        {editable && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" className="justify-start border-dashed border-border"><Plus className="mr-2 h-4 w-4" />Add section</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              {KINDS.map(({ type, label, hint, Icon }) => (
                <DropdownMenuItem key={type} onSelect={() => { setOpen(sections.length); onChange([...sections, newSection(sections.length + 1, type)]) }}>
                  <Icon className="h-4 w-4" />
                  <span><span className="block text-sm">{label}</span><span className="block text-xs text-muted-foreground">{hint}</span></span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {aside && <div className="mt-2 hidden lg:block 2xl:hidden">{aside}</div>}
      </nav>

      <div className="min-w-0 space-y-4">
      {section && editable && (
        <div className="flex items-center justify-between gap-2">
          <h2 className="min-w-0 truncate text-lg font-semibold text-foreground">{section.name || "Unnamed section"}</h2>
          <div className="flex gap-1">
            <Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label="Move section earlier" title="Move section earlier"
              disabled={current === 0} onClick={() => moveSection(-1)}><ArrowUp className="h-4 w-4" /></Button>
            <Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label="Move section later" title="Move section later"
              disabled={current === sections.length - 1} onClick={() => moveSection(1)}><ArrowDown className="h-4 w-4" /></Button>
            <Button type="button" size="icon" variant="ghost" className="h-8 w-8 hover:text-danger" aria-label="Remove section" title="Remove section"
              onClick={() => (section.questions.length ? setConfirm({
                title: "Remove section?", text: `"${section.name}" and its ${section.questions.length} questions leave this paper. The questions are kept.`,
                label: "Remove", tone: "danger", run: removeSection,
              }) : removeSection())}><Trash2 className="h-4 w-4" /></Button>
          </div>
        </div>
      )}
      {current === DETAILS && details && details.body}
      {section ? (
        <SectionEditor key={current} section={section} ownTimer={ownTimer} editable={editable}
          otherSections={sections.map((s, index) => ({ index, name: s.name, type: s.type })).filter((s) => s.index !== current && s.type === section.type)}
          onChange={(patch) => setSection(current, patch)} onMoveTo={moveQuestions}
          onAddQuestions={canAdd ? () => setDialog("picker") : undefined} onEditQuestion={(q) => {
            if (q.kind !== "coding") setDialog(q)
            // Its own page. In a new tab: this one may have unsaved changes
            else window.open(`${base}/coding/${q.id}`, "_blank")
          }} canOpenProblems={canAdd} />
      ) : !(current === DETAILS && details) && (      // no sections: current is -1 too
        <GlassCard className="py-12 text-center text-sm text-muted-foreground">Add a section such as Aptitude or Technical to start.</GlassCard>
      )}
      {aside && <div className="lg:hidden">{aside}</div>}
      </div>
      {aside && <div className="hidden 2xl:sticky 2xl:top-4 2xl:block">{aside}</div>}

      {dialog === "picker" && section && (
        <QuestionPicker sectionName={section.name} type={section.type} meta={meta} onClose={() => setDialog(null)}
          inPaper={new Set(sections.flatMap((s) => s.questions.map((q) => q.question.id)))}
          onAdd={(questions) => setSection(current, {
            questions: [...section.questions, ...questions.map((question) => ({ question, marks: null, negative_marks: null, is_fixed: false }))],
          })} />
      )}
      {dialog && dialog !== "picker" && (() => {
        const keep = ownCopy ? (edit: QuestionFields) => setSection(current, {
          questions: section!.questions.map((i) => (i.question.id === dialog.id ? { ...i, edit, question: { ...i.question, ...edit } } : i)),
        }) : undefined
        return isWritten(dialog.kind)
          ? <WrittenQuestionDialog question={dialog} meta={meta} onClose={() => setDialog(null)} onSaved={onQuestionSaved} onKeep={keep} />
          : <QuestionDialog question={dialog} meta={meta} onClose={() => setDialog(null)} onSaved={onQuestionSaved} onKeep={keep} />
      })()}
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
    </div>
  )
}
