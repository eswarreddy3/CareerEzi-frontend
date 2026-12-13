"use client"

import type { ComponentProps } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

/** Label + input + error line. Spread react-hook-form's `register(...)` onto it. */
export function TextField({ id, label, error, hint, className, ...input }: ComponentProps<typeof Input> & {
  id: string; label: string; error?: string; hint?: string
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} aria-invalid={!!error} className={cn("bg-secondary/50", className)} {...input} />
      {error ? <p className="text-xs text-destructive">{error}</p>
        : hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
