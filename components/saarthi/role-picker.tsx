"use client"

/**
 * Searchable role dropdown for the mock interview.
 *
 * One control instead of "dropdown + a separate Other box": the student types,
 * and anything that isn't in the list is offered as `Use "…"`. A typed role
 * goes to the server as `custom:<text>`, where it is validated again
 * (interview.clean_custom_role) — this check only saves a round trip.
 */

import { useMemo, useState } from "react"
import { Check, ChevronsUpDown, PenLine } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export const CUSTOM_PREFIX = "custom:"
const CUSTOM_OK = /^[A-Za-z0-9][A-Za-z0-9 +#./&()'-]{1,59}$/

export function isValidCustomRole(text: string): boolean {
  const t = text.trim().replace(/\s+/g, " ")
  return CUSTOM_OK.test(t) && t.split(" ").length <= 7 && /[A-Za-z]{2}/.test(t)
}

export function RolePicker({
  options, value, onChange,
}: {
  options: { ref: string; label: string; group?: string }[]
  value: string
  onChange: (ref: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")

  const groups = useMemo(() => {
    const m = new Map<string, typeof options>()
    for (const o of options) {
      const g = o.group ?? "Roles"
      if (!m.has(g)) m.set(g, [])
      m.get(g)!.push(o)
    }
    return [...m.entries()]
  }, [options])

  const selectedLabel = value.startsWith(CUSTOM_PREFIX)
    ? value.slice(CUSTOM_PREFIX.length)
    : options.find((o) => o.ref === value)?.label

  const typed = query.trim().replace(/\s+/g, " ")
  const exact = options.some((o) => o.label.toLowerCase() === typed.toLowerCase())
  const canUseTyped = typed.length > 0 && !exact && isValidCustomRole(typed)

  const pick = (ref: string) => { onChange(ref); setOpen(false); setQuery("") }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" aria-expanded={open}
                className="h-11 w-full justify-between font-normal sm:max-w-md">
          <span className={cn("truncate", !selectedLabel && "text-muted-foreground")}>
            {selectedLabel ?? "Choose a role or type your own…"}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] min-w-[300px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search, or type any role (e.g. Golang Developer)…"
                        value={query} onValueChange={setQuery} maxLength={60} />
          <CommandList className="max-h-80">
            <CommandEmpty>
              {typed && !canUseTyped
                ? <span className="text-xs text-muted-foreground">Use letters, numbers and + # . / &amp; — up to 7 words.</span>
                : "No matching role."}
            </CommandEmpty>
            {canUseTyped && (
              <CommandGroup heading="Your own role">
                {/* value includes the query so cmdk's filter always keeps this row visible */}
                <CommandItem value={`__custom__ ${typed}`} onSelect={() => pick(CUSTOM_PREFIX + typed)}>
                  <PenLine className="h-4 w-4 text-primary" />
                  Use &ldquo;{typed}&rdquo;
                </CommandItem>
              </CommandGroup>
            )}
            {groups.map(([group, items]) => (
              <CommandGroup key={group} heading={group}>
                {items.map((o) => (
                  <CommandItem key={o.ref} value={o.label} onSelect={() => pick(o.ref)}>
                    <Check className={cn("h-4 w-4", value === o.ref ? "opacity-100 text-primary" : "opacity-0")} />
                    {o.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
