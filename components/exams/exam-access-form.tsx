"use client"

import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { GroupLogo } from "@/components/exams/group-logo"
import { useGet, type GroupInfo } from "@/lib/exams"
import { cn } from "@/lib/utils"

/** Same keys as `clean_access` in the backend's services/exam_access.py. null = no exams at all. */
export interface ExamAccess {
  conduct: boolean
  /** The paper groups they may use */
  groups: number[]
  edit: boolean
  own: boolean
}

export const toExamAccess = (saved: ExamAccess | null | undefined): ExamAccess =>
  saved ?? { conduct: false, groups: [], edit: false, own: false }

/** What is sent: nothing is kept for someone who can't conduct exams. */
export const examAccessPayload = (a: ExamAccess): ExamAccess | null =>
  a.conduct ? { ...a, groups: [...a.groups].sort((x, y) => x - y) } : null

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

function GroupTicks({ value, onChange }: { value: number[]; onChange: (ids: number[]) => void }) {
  const { data: groups, failed, reload } = useGet<GroupInfo[]>("/exam-groups")
  const chosen = new Set(value)
  if (failed) return <p className="text-sm text-muted-foreground">Could not load the groups. <button type="button" className="text-primary underline" onClick={reload}>Try again</button></p>
  if (!groups) return <Skeleton className="h-24" />
  if (!groups.length) return <p className="text-sm text-muted-foreground">There are no paper groups yet. Make one in Exams, Papers.</p>
  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-medium text-foreground">Paper groups <span className="font-normal text-muted-foreground">({groups.filter((g) => chosen.has(g.id)).length} of {groups.length})</span></h3>
          <p className="text-xs text-muted-foreground">They can use every paper of a ticked group, also papers added to it later. They see the other groups as locked.</p>
        </div>
        <div className="flex gap-1">
          <Button type="button" size="sm" variant="ghost" onClick={() => onChange(groups.map((g) => g.id))}>All</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => onChange([])}>None</Button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {groups.map((g) => {
          const on = chosen.has(g.id)
          return (
            <label key={g.id} className={cn("flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition-colors",
              on ? "border-primary bg-primary/5" : "border-border hover:border-primary/40")}>
              <Checkbox checked={on} onCheckedChange={(v) => onChange(v === true ? [...chosen, g.id] : value.filter((i) => i !== g.id))} />
              <GroupLogo group={g} className="h-8 w-8" />
              <span className="min-w-0">
                <span className="block truncate text-sm text-foreground">{g.name}</span>
                <span className="block text-xs text-muted-foreground">{g.ready} {g.ready === 1 ? "paper" : "papers"}</span>
              </span>
            </label>
          )
        })}
      </div>
    </div>
  )
}

/** What a college admin, a vendor at one college, or a branch admin may do with exams. */
export function ExamAccessForm({ value, onChange }: { value: ExamAccess; onChange: (a: ExamAccess) => void }) {
  const set = (patch: Partial<ExamAccess>) => onChange({ ...value, ...patch })
  return (
    <Tick id="exam-conduct" label="Can conduct exams" hint="Choose students and time, and see the results. Turning this off stops new exams; those already scheduled still run."
      checked={value.conduct} onChange={(conduct) => set({ conduct })}>
      <GroupTicks value={value.groups} onChange={(groups) => set({ groups })} />
      <Tick id="exam-edit" label="Change the copy of a paper" hint="Questions, marks and time, for their exam only. They then also see its answers." checked={value.edit} onChange={(edit) => set({ edit })} />
      <Tick id="exam-own" label="Create own papers" hint="Write or upload their own questions. These stay out of the bank." checked={value.own} onChange={(own) => set({ own })} />
      {!value.groups.length && !value.own && <p className="text-xs text-warning">Right now they have no paper to conduct an exam with.</p>}
    </Tick>
  )
}
