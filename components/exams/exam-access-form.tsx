"use client"

import type { ReactNode } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useExamMeta } from "@/lib/exams"

/** Same keys as `clean_access` in the backend's services/exam_access.py. null = no exams at all. */
export interface ExamAccess {
  conduct: boolean
  bank: boolean
  /** Only papers of these companies. null = every bank paper. */
  companies: number[] | null
  edit: boolean
  own: boolean
}

export const toExamAccess = (saved: ExamAccess | null | undefined): ExamAccess =>
  saved ?? { conduct: false, bank: false, companies: null, edit: false, own: false }

/** What is sent: nothing is kept for someone who can't conduct exams. */
export const examAccessPayload = (a: ExamAccess): ExamAccess | null =>
  a.conduct ? { ...a, companies: a.bank && a.companies ? [...a.companies].sort((x, y) => x - y) : null, edit: a.bank && a.edit } : null

/** Why this can't be saved yet, or null. */
export const examAccessProblem = (a: ExamAccess): string | null =>
  !a.conduct ? null
    : !a.bank && !a.own ? "Tick bank papers or own papers: without either there is nothing to conduct."
    : a.bank && a.companies?.length === 0 ? "Choose at least one company, or allow every bank paper."
    : null

function Tick({ id, label, hint, checked, onChange, children }: {
  id: string; label: string; hint: string; checked: boolean; onChange: (on: boolean) => void; children?: ReactNode
}) {
  return (
    <div className="rounded-lg border border-border">
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-secondary/40">
        <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} className="mt-0.5" />
        <span>
          <span className="block text-sm font-medium text-foreground">{label}</span>
          <span className="block text-xs text-muted-foreground">{hint}</span>
        </span>
      </label>
      {checked && children && <div className="space-y-3 border-t border-border p-3">{children}</div>}
    </div>
  )
}

/** What a college admin, or a vendor at one college, may do with exams. */
export function ExamAccessForm({ value, onChange }: { value: ExamAccess; onChange: (a: ExamAccess) => void }) {
  const { meta } = useExamMeta()
  const set = (patch: Partial<ExamAccess>) => onChange({ ...value, ...patch })
  const chosen = new Set(value.companies ?? [])
  const problem = examAccessProblem(value)
  return (
    <Tick id="exam-conduct" label="Can conduct exams" hint="Choose students and time, and see the results. Turning this off stops new exams; those already scheduled still run."
      checked={value.conduct} onChange={(conduct) => set({ conduct, ...(conduct && !value.bank && !value.own && { bank: true }) })}>
      <Tick id="exam-bank" label="Use bank papers" hint="They see the questions of the papers they use, never the whole question bank." checked={value.bank} onChange={(bank) => set({ bank })}>
        <RadioGroup value={value.companies ? "some" : "all"} onValueChange={(v) => set({ companies: v === "all" ? null : [] })} aria-label="Which bank papers">
          <Label className="flex cursor-pointer items-center gap-2 font-normal"><RadioGroupItem value="all" />Every bank paper</Label>
          <Label className="flex cursor-pointer items-center gap-2 font-normal"><RadioGroupItem value="some" />Only papers of chosen companies</Label>
        </RadioGroup>
        {value.companies && (
          <div className="relative grid max-h-44 grid-cols-1 gap-2 overflow-y-auto rounded-lg border border-border p-3 sm:grid-cols-2">
            {(meta?.companies ?? []).map((c) => (
              <Label key={c.id} className="flex cursor-pointer items-center gap-2 font-normal">
                <Checkbox checked={chosen.has(c.id)} onCheckedChange={(v) => set({ companies: v === true ? [...chosen, c.id] : [...chosen].filter((i) => i !== c.id) })} />
                <span className="min-w-0 truncate">{c.name}</span>
              </Label>
            ))}
          </div>
        )}
        <Tick id="exam-edit" label="Change the copy of a bank paper" hint="Questions, marks and time, for their exam only. They then also see its answers." checked={value.edit} onChange={(edit) => set({ edit })} />
      </Tick>
      <Tick id="exam-own" label="Create own papers" hint="Write or upload their own questions. These stay out of the bank." checked={value.own} onChange={(own) => set({ own })} />
      {problem && <p role="alert" className="text-xs text-destructive">{problem}</p>}
    </Tick>
  )
}
