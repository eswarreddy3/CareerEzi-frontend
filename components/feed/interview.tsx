"use client"

import Link from "next/link"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { INTERVIEW_LEVELS, INTERVIEW_RESULTS, type FeedInterview } from "@/lib/feed"
import api from "@/lib/api"
import { usePageData } from "@/lib/page-data"
import { cn } from "@/lib/utils"

export type InterviewDraft = { company: string; role: string; result: string; level: string; rounds: string }

export const emptyInterview = (company = ""): InterviewDraft => ({ company, role: "", result: "", level: "", rounds: "" })
export const isComplete = (i: InterviewDraft) => !!(i.company.trim() && i.role.trim() && i.result && i.level)

function Choice({ label, options, value, onChange }: {
  label: string; options: Record<string, string>; value: string; onChange: (value: string) => void
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-foreground">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(options).map(([id, text]) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
            className={cn("rounded-full border px-3 py-1.5 text-sm transition-colors",
              value === id ? "border-primary bg-primary/10 font-medium text-primary" : "border-border text-muted-foreground hover:text-foreground")}>
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** What an interview experience says besides its text. */
export function InterviewFields({ value, onChange }: { value: InterviewDraft; onChange: (value: InterviewDraft) => void }) {
  const { data: companies } = usePageData<string[]>(["feed-companies"], async () => (await api.get("/feed/companies")).data, { ownUpdates: true })
  const set = (change: Partial<InterviewDraft>) => onChange({ ...value, ...change })
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor="iv-company">Company</Label>
        <Input id="iv-company" list="iv-companies" maxLength={100} value={value.company} onChange={e => set({ company: e.target.value })} />
        <datalist id="iv-companies">{companies?.map(c => <option key={c} value={c} />)}</datalist>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="iv-role">Role</Label>
        <Input id="iv-role" maxLength={100} placeholder="Software Engineer" value={value.role} onChange={e => set({ role: e.target.value })} />
      </div>
      <Choice label="Result" options={INTERVIEW_RESULTS} value={value.result} onChange={result => set({ result })} />
      <Choice label="How hard was it?" options={INTERVIEW_LEVELS} value={value.level} onChange={level => set({ level })} />
      <div className="space-y-1.5">
        <Label htmlFor="iv-rounds">Number of rounds (optional)</Label>
        <Input id="iv-rounds" type="number" inputMode="numeric" min={1} max={10} value={value.rounds} onChange={e => set({ rounds: e.target.value })} />
      </div>
    </div>
  )
}

/** Result, difficulty and rounds under the title. `prep`: with a link to the company's Company Prep page (students). */
export function InterviewFacts({ interview, prep }: { interview: FeedInterview; prep: boolean }) {
  const good = interview.result === "selected"
  return (
    <p className="flex flex-wrap items-center gap-2 text-xs">
      <span className={cn("rounded-md px-2 py-1 font-medium", good ? "bg-success/15 text-success" : "bg-secondary text-foreground")}>
        {INTERVIEW_RESULTS[interview.result]}
      </span>
      <span className="rounded-md bg-secondary px-2 py-1 text-foreground">{INTERVIEW_LEVELS[interview.level]}</span>
      {interview.rounds && <span className="rounded-md bg-secondary px-2 py-1 text-foreground">{interview.rounds} {interview.rounds === 1 ? "round" : "rounds"}</span>}
      {prep && interview.slug && (
        <Link href={`/company-prep/${interview.slug}`} className="text-sm text-primary hover:underline">Prepare for {interview.company}</Link>
      )}
    </p>
  )
}
