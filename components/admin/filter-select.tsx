"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

interface Props {
  /** Plural noun: shown as "All <label>" for the "all" value. */
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  className?: string
}

/** A list filter whose "all" value means no filter. */
export function FilterSelect({ label, value, onChange, options, className }: Props) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn("w-44 bg-secondary/50 border-border text-foreground", className)} aria-label={`Filter by ${label.toLowerCase()}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All {label}</SelectItem>
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}
