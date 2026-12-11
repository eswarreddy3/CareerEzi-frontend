"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import {
  Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { cleanBranch, useBranches, withCurrent } from "@/lib/branches"
import { cn } from "@/lib/utils"

const NEW = "__new_branch__"

interface Props {
  value: string
  onChange: (value: string) => void
  /** Super admin: the college whose branches to offer. Others: leave out (own college). */
  collegeId?: number | null
  /** True when a college must be picked first (super admin forms). */
  needsCollege?: boolean
  /** Offer "New branch…" (super admin adding a student). */
  allowNew?: boolean
  placeholder?: string
  className?: string
  disabled?: boolean
}

/** One branch from the college's list (built from its students). */
export function BranchSelect({
  value, onChange, collegeId, needsCollege = false, allowNew = false,
  placeholder = "Select branch", className, disabled,
}: Props) {
  const waiting = needsCollege && !collegeId
  const { names, branches, loading } = useBranches(collegeId, !waiting)
  const [adding, setAdding] = useState(false)
  const counts = new Map(branches.map((b) => [b.name, b.students]))

  if (adding) {
    const cleaned = cleanBranch(value)
    const existing = names.find((n) => cleanBranch(n) === cleaned)
    return (
      <div className="space-y-1">
        <Input
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="New branch, e.g. CSIT"
          className={className}
        />
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            {existing ? `Already exists as ${existing}` : cleaned ? `Saved as ${cleaned}` : "Short code, as on the students' records"}
          </span>
          <button type="button" className="text-primary hover:underline" onClick={() => { setAdding(false); onChange("") }}>
            Pick from list
          </button>
        </div>
      </div>
    )
  }

  const options = withCurrent(names, value)
  return (
    <Select
      value={value || undefined}
      onValueChange={(v) => {
        if (v === NEW) { setAdding(true); onChange("") } else onChange(v)
      }}
      disabled={disabled || waiting || loading}
    >
      <SelectTrigger className={cn("w-full", className)}>
        <SelectValue placeholder={waiting ? "Select a college first" : loading ? "Loading…" : placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.length === 0 && (
          <div className="px-2 py-1.5 text-xs text-muted-foreground">
            No branches yet — they come from the college's students.
          </div>
        )}
        {options.map((b) => (
          <SelectItem key={b} value={b}>
            {b}
            {counts.has(b) && <span className="ml-1.5 text-xs text-muted-foreground">({counts.get(b)})</span>}
          </SelectItem>
        ))}
        {allowNew && (
          <>
            {options.length > 0 && <SelectSeparator />}
            <SelectItem value={NEW}>+ New branch…</SelectItem>
          </>
        )}
      </SelectContent>
    </Select>
  )
}
