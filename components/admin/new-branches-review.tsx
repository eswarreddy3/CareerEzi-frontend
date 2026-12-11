"use client"

// Shown when a bulk upload brings branches a college doesn't have yet (backend
// answers 409 `new_branches`). Each one is either added as a new branch or
// mapped onto an existing one — a typo like "CS" next to "CSE" must not become
// a branch of its own, because the college's list is built from its students.
import { AlertTriangle } from "lucide-react"
import {
  Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { useBranches } from "@/lib/branches"

export interface NewBranch {
  college_id: number
  college?: string | null
  branch: string
  students: number
  suggestion: string | null
}

export const KEEP_NEW = "__keep_new__"
export const newBranchKey = (b: NewBranch) => `${b.college_id}|${b.branch}`

/** branch_map for the confirmed upload: only the rows mapped onto an existing branch. */
export function branchMapFor(rows: NewBranch[], choice: Record<string, string>) {
  return rows
    .filter((r) => choice[newBranchKey(r)] && choice[newBranchKey(r)] !== KEEP_NEW)
    .map((r) => ({ college_id: r.college_id, from: r.branch, to: choice[newBranchKey(r)] }))
}

function Row({ row, value, onChange }: { row: NewBranch; value: string; onChange: (v: string) => void }) {
  const { names, loading } = useBranches(row.college_id)
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 py-2">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">
          {row.branch} <span className="text-xs text-muted-foreground font-normal">· {row.students} student{row.students !== 1 ? "s" : ""}</span>
        </p>
        <p className="text-xs text-muted-foreground truncate">
          {row.college}
          {row.suggestion && <span className="text-warning"> · looks like {row.suggestion}</span>}
        </p>
      </div>
      <Select value={value} onValueChange={onChange} disabled={loading}>
        <SelectTrigger className="sm:w-48 bg-secondary/50 border-border text-foreground h-8 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={KEEP_NEW}>Add as new branch</SelectItem>
          {names.length > 0 && <SelectSeparator />}
          {names.map((n) => <SelectItem key={n} value={n}>Same as {n}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}

export function NewBranchesReview({
  rows, choice, onChoice,
}: { rows: NewBranch[]; choice: Record<string, string>; onChoice: (key: string, value: string) => void }) {
  return (
    <div className="rounded-lg border border-warning/30 bg-warning/5 px-3 py-2.5 space-y-1">
      <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
        <AlertTriangle className="h-4 w-4 text-warning" />
        {rows.length} new branch{rows.length !== 1 ? "es" : ""} in this file
      </p>
      <p className="text-xs text-muted-foreground">
        These will appear in every branch list for the college. If one is a different spelling of an
        existing branch, map it so those students land in the right branch.
      </p>
      <div className="divide-y divide-border">
        {rows.map((r) => (
          <Row key={newBranchKey(r)} row={r} value={choice[newBranchKey(r)] ?? KEEP_NEW}
               onChange={(v) => onChoice(newBranchKey(r), v)} />
        ))}
      </div>
    </div>
  )
}
