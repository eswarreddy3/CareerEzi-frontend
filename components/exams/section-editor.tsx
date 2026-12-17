"use client"

import { useState } from "react"
import { Reorder, useDragControls } from "framer-motion"
import { ArrowDown, ArrowUp, ExternalLink, GripVertical, Pencil, Pin, Plus, Trash2 } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { TextField } from "@/components/admin/text-field"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { NumberInput } from "@/components/exams/number-input"
import { TestedBadge } from "@/components/exams/coding-tab"
import { DIFFICULTY_CHIP, questionName, type ExamQuestion, type PaperItem, type PaperSection } from "@/lib/exams"
import { cn } from "@/lib/utils"

function Toggle({ id, label, hint, checked, onChange }: {
  id: string; label: string; hint?: string; checked: boolean; onChange: (on: boolean) => void
}) {
  return (
    <div className="flex items-start gap-3">
      <Switch id={id} checked={checked} onCheckedChange={onChange} className="mt-0.5" />
      <Label htmlFor={id} className="block cursor-pointer">
        {label}
        {hint && <span className="block text-xs font-normal text-muted-foreground mt-0.5">{hint}</span>}
      </Label>
    </div>
  )
}

function NumberField({ id, label, hint, ...input }: { id: string; label: string; hint?: string } & React.ComponentProps<typeof NumberInput>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <NumberInput id={id} className="bg-secondary/50" {...input} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function QuestionRow({ item, number, count, section, editable, selected, onSelect, onChange, onMove, onEdit, onRemove }: {
  item: PaperItem
  number: number
  count: number
  section: PaperSection
  editable: boolean
  selected: boolean
  onSelect: (on: boolean) => void
  onChange: (patch: Partial<PaperItem>) => void
  onMove: (by: 1 | -1) => void
  onEdit?: () => void
  onRemove: () => void
}) {
  const drag = useDragControls()
  const q = item.question
  const icon = (label: string, node: React.ReactNode, onClick: () => void, disabled = false, pressed?: boolean) => (
    <Button type="button" size="icon" variant="ghost" title={label} aria-label={`${label}: question ${number}`} aria-pressed={pressed}
      disabled={disabled} onClick={onClick} className={cn("h-7 w-7", pressed ? "text-primary" : "text-muted-foreground")}>{node}</Button>
  )
  return (
    <Reorder.Item as="li" value={item.question.id} dragListener={false} dragControls={drag}
      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-border bg-card px-3 py-2">
      {editable && (
        <>
          <span aria-hidden title="Drag to move" className="cursor-grab touch-none text-muted-foreground" onPointerDown={(e) => { e.preventDefault(); drag.start(e) }}>
            <GripVertical className="h-4 w-4" />
          </span>
          <Checkbox checked={selected} onCheckedChange={(v) => onSelect(v === true)} aria-label={`Select question ${number}`} />
        </>
      )}
      <span className="w-6 text-sm tabular-nums text-muted-foreground">{number}</span>
      <div className="min-w-48 flex-1">
        <p className="text-sm text-foreground line-clamp-2">{questionName(q)}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {q.topic}
          <Badge variant="outline" className={DIFFICULTY_CHIP[q.difficulty]}>{q.difficulty}</Badge>
          {q.code && <TestedBadge tested={q.code.tested} />}
          {q.set && <Badge variant="outline" className="chip chip-primary max-w-48 truncate">{q.set.title}</Badge>}
          {!q.is_active && <Badge variant="outline" className="chip chip-danger">Retired</Badge>}
        </p>
      </div>
      <div className="flex items-center gap-1 text-sm text-muted-foreground">
        <span aria-hidden>+</span>
        <NumberInput decimals value={item.marks} placeholder={String(section.marks ?? "")} aria-label={`Marks for question ${number}`}
          onChange={(marks) => onChange({ marks })} className="h-8 w-16 bg-secondary/50" />
        {q.kind === "mcq" && <>
          <span aria-hidden className="ml-1">−</span>
          <NumberInput decimals value={item.negative_marks} placeholder={String(section.negative_marks ?? "")} aria-label={`Negative marks for question ${number}`}
            onChange={(negative_marks) => onChange({ negative_marks })} className="h-8 w-16 bg-secondary/50" />
        </>}
      </div>
      {editable && (
        <div className="flex items-center">
          {icon(item.is_fixed ? "Fixed in its place" : "Fix in its place", <Pin className={cn("h-3.5 w-3.5", item.is_fixed && "fill-current")} />,
            () => onChange({ is_fixed: !item.is_fixed }), false, item.is_fixed)}
          {icon("Move up", <ArrowUp className="h-3.5 w-3.5" />, () => onMove(-1), number === 1)}
          {icon("Move down", <ArrowDown className="h-3.5 w-3.5" />, () => onMove(1), number === count)}
          {onEdit && icon(q.kind === "coding" ? "Open in a new tab" : "Edit", q.kind === "coding" ? <ExternalLink className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />, onEdit)}
          {icon("Remove from paper", <Trash2 className="h-3.5 w-3.5" />, onRemove)}
        </div>
      )}
    </Reorder.Item>
  )
}

export function SectionEditor({ section, otherSections, ownTimer, editable, canOpenProblems, onChange, onMoveTo, onAddQuestions, onEditQuestion }: {
  section: PaperSection
  otherSections: { index: number; name: string }[]
  ownTimer: boolean
  editable: boolean
  /** The coding problems are theirs to open */
  canOpenProblems: boolean
  onChange: (patch: Partial<PaperSection>) => void
  onMoveTo: (ids: Set<number>, sectionIndex: number) => void
  /** Not given: this person has no questions to add */
  onAddQuestions?: () => void
  onEditQuestion: (q: ExamQuestion) => void
}) {
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [bulkMarks, setBulkMarks] = useState<number | null>(null)
  const [bulkNegative, setBulkNegative] = useState<number | null>(null)
  const items = section.questions
  const coding = section.type === "coding"
  const noOptions = section.type !== "mcq"            // no negative marks and no options
  const selected = new Set(items.map((i) => i.question.id).filter((id) => picked.has(id)))

  const update = (ids: Set<number>, patch: Partial<PaperItem>) =>
    onChange({ questions: items.map((i) => (ids.has(i.question.id) ? { ...i, ...patch } : i)) })
  const removeAll = (ids: Set<number>) => { onChange({ questions: items.filter((i) => !ids.has(i.question.id)) }); setPicked(new Set()) }
  const move = (from: number, by: 1 | -1) => {
    const next = [...items]
    ;[next[from], next[from + by]] = [next[from + by], next[from]]
    onChange({ questions: next })
  }

  return (
    <GlassCard className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <TextField id="section-name" label="Section name" maxLength={100} value={section.name} onChange={(e) => onChange({ name: e.target.value })} />
        {ownTimer && (
          <NumberField id="section-time" label="Time (minutes)" value={section.duration_mins} onChange={(duration_mins) => onChange({ duration_mins })} />
        )}
        <NumberField id="section-marks" decimals label={coding ? "Marks per problem" : "Marks per question"} value={section.marks} onChange={(marks) => onChange({ marks })} />
        {!noOptions && <NumberField id="section-negative" decimals label="Marks lost if wrong" hint="0 = no negative marking"
          value={section.negative_marks} onChange={(negative_marks) => onChange({ negative_marks })} />}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Toggle id="shuffle-questions" label="Shuffle questions" hint="Fixed questions keep their place" checked={section.shuffle_questions}
          onChange={(shuffle_questions) => onChange({ shuffle_questions })} />
        {!noOptions && <Toggle id="shuffle-options" label="Shuffle options" checked={section.shuffle_options} onChange={(shuffle_options) => onChange({ shuffle_options })} />}
        <div className="space-y-2">
          <Toggle id="random-pick" label="Random pick" hint="Each student gets only some of the questions" checked={section.pick_count !== null}
            onChange={(on) => onChange({ pick_count: on ? Math.max(1, items.length - 1) : null })} />
          {section.pick_count !== null && (
            <div className="flex items-center gap-2 text-sm text-foreground">
              <NumberInput value={section.pick_count || null} aria-label="Questions per student" className="h-8 w-16 bg-secondary/50"
                // Empty while typing must not switch random pick off
                onChange={(n) => onChange({ pick_count: n ?? 0 })} />
              of {items.length} for each student
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground">{coding ? "Coding problems" : "Questions"} ({items.length})</h3>
          {editable && onAddQuestions && <Button type="button" size="sm" onClick={onAddQuestions}><Plus className="h-4 w-4 mr-1" />{coding ? "Add problems" : "Add questions"}</Button>}
        </div>

        {editable && items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-secondary/40 px-3 py-2 text-sm text-foreground">
            <Checkbox id="select-all" checked={selected.size === items.length ? true : selected.size ? "indeterminate" : false}
              onCheckedChange={(v) => setPicked(v === true ? new Set(items.map((i) => i.question.id)) : new Set())} />
            <Label htmlFor="select-all">{selected.size ? `${selected.size} selected` : "Select all"}</Label>
            {selected.size > 0 && (
              <>
                <span className="ml-2" aria-hidden>+</span>
                <NumberInput decimals value={bulkMarks} onChange={setBulkMarks} placeholder="Marks" aria-label="Marks for selected questions" className="h-8 w-20 bg-background" />
                {!noOptions && <>
                  <span aria-hidden>−</span>
                  <NumberInput decimals value={bulkNegative} onChange={setBulkNegative} placeholder="Lost" aria-label="Negative marks for selected questions" className="h-8 w-20 bg-background" />
                </>}
                <Button type="button" size="sm" variant="outline" className="border-border" disabled={bulkMarks === null && bulkNegative === null}
                  onClick={() => update(selected, {
                    ...(bulkMarks !== null && { marks: bulkMarks }), ...(bulkNegative !== null && { negative_marks: bulkNegative }),
                  })}>Set marks</Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => update(selected, { marks: null, negative_marks: null })}>Use section marks</Button>
                {otherSections.length > 0 && (
                  <Select value="" onValueChange={(v) => { onMoveTo(selected, Number(v)); setPicked(new Set()) }}>
                    <SelectTrigger className="h-8 w-40" aria-label="Move selected questions to a section"><SelectValue placeholder="Move to..." /></SelectTrigger>
                    <SelectContent>{otherSections.map((s) => <SelectItem key={s.index} value={String(s.index)}>{s.name || "Unnamed section"}</SelectItem>)}</SelectContent>
                  </Select>
                )}
                <Button type="button" size="sm" variant="ghost" className="text-danger" onClick={() => removeAll(selected)}>Remove</Button>
              </>
            )}
          </div>
        )}

        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border py-10 text-center text-sm text-muted-foreground">No questions in this section yet</p>
        ) : (
          <Reorder.Group as="ul" axis="y" className="space-y-2" values={items.map((i) => i.question.id)}
            onReorder={(ids: number[]) => onChange({ questions: ids.map((id) => items.find((i) => i.question.id === id)!) })}>
            {items.map((item, n) => (
              <QuestionRow key={item.question.id} item={item} number={n + 1} count={items.length} section={section} editable={editable}
                selected={selected.has(item.question.id)}
                onSelect={(on) => { const next = new Set(picked); if (on) next.add(item.question.id); else next.delete(item.question.id); setPicked(next) }}
                onChange={(patch) => update(new Set([item.question.id]), patch)}
                onMove={(by) => move(n, by)} onEdit={coding && !canOpenProblems ? undefined : () => onEditQuestion(item.question)}
                onRemove={() => removeAll(new Set([item.question.id]))} />
            ))}
          </Reorder.Group>
        )}
        {coding && items.length > 0 && editable && canOpenProblems && (
          <p className="text-xs text-muted-foreground">A problem is changed on its own page. An exam keeps the version it was added with: to use a newer one, remove the problem, save, and add it again.</p>
        )}
        {items.some((i) => i.question.set) && (
          <p className="text-xs text-muted-foreground">Questions that share a passage are placed together when you save.</p>
        )}
      </div>
    </GlassCard>
  )
}
