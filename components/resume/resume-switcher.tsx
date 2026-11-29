"use client"

// Pick which resume the builder edits (up to MAX_RESUMES, e.g. one tailored per
// job), and rename / copy / delete. Every change is one undo step in the builder
// (onChange goes through its history). Finalizing still freezes the resume
// that is open at the time.

import { Check, ChevronDown, Copy, FileText, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { copyResume, MAX_RESUMES, type ResumeStore } from "@/lib/resume"
import { cn } from "@/lib/utils"

export function ResumeSwitcher({ store, onChange, finalId }: {
  store: ResumeStore; onChange: (fn: (st: ResumeStore) => ResumeStore) => void
  /** the resume the final (portfolio + jobs) was made from */
  finalId?: string | null
}) {
  const active = store.resumes.find((d) => d.id === store.active_id) ?? store.resumes[0]
  const full = store.resumes.length >= MAX_RESUMES

  const rename = () => {
    const name = prompt("Name this resume", active.name)?.trim()
    if (!name || name === active.name) return
    onChange((st) => ({ ...st, resumes: st.resumes.map((d) => (d.id === st.active_id ? { ...d, name: name.slice(0, 60) } : d)) }))
  }
  const duplicate = () => {
    const copy = copyResume(active, `${active.name} (copy)`)
    onChange((st) => ({ ...st, active_id: copy.id, resumes: [...st.resumes, copy] }))
  }
  const remove = () => {
    if (store.resumes.length <= 1) return
    const note = active.id === finalId ? " It's your final resume: the final copy stays on your portfolio and for jobs until you finalize another one." : ""
    if (!confirm(`Delete “${active.name}”?${note} Your Career Profile and other resumes are not changed. (You can undo this.)`)) return
    onChange((st) => {
      const resumes = st.resumes.filter((d) => d.id !== st.active_id)
      return { ...st, resumes, active_id: resumes[0].id }
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 max-w-[200px] gap-1.5" title="Your resumes">
          <FileText className="h-3.5 w-3.5 flex-shrink-0" />
          <span className="truncate">{active.name}</span>
          <ChevronDown className="h-3.5 w-3.5 flex-shrink-0 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel className="text-xs text-muted-foreground">Your resumes ({store.resumes.length}/{MAX_RESUMES})</DropdownMenuLabel>
        {store.resumes.map((d) => (
          <DropdownMenuItem key={d.id} onSelect={() => d.id !== store.active_id && onChange((st) => ({ ...st, active_id: d.id }))}>
            <Check className={cn("h-3.5 w-3.5", d.id === store.active_id ? "opacity-100" : "opacity-0")} />
            <span className="truncate flex-1">{d.name}</span>
            {d.id === finalId && <span className="chip chip-success text-[10px] py-0">Final</span>}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={rename}><Pencil className="h-3.5 w-3.5" /> Rename</DropdownMenuItem>
        <DropdownMenuItem onSelect={duplicate} disabled={full}>
          <Copy className="h-3.5 w-3.5" /> {full ? `Make a copy (max ${MAX_RESUMES})` : "Make a copy"}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={remove} disabled={store.resumes.length <= 1} className="text-danger focus:text-danger">
          <Trash2 className="h-3.5 w-3.5" /> Delete this resume
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
