"use client"

import { useState, type FormEvent } from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { errorText, type ExamType } from "@/lib/exams"
import api from "@/lib/api"

const NONE = "none"

/** Choose the test type of an exam, for example "Weekly test". */
export function TypeSelect({ id, types, value, onChange }: {
  id: string; types: ExamType[]; value: ExamType | null; onChange: (t: ExamType | null) => void
}) {
  const all = value && !types.some((t) => t.id === value.id) ? [...types, value] : types
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Test type</Label>
      <Select value={value ? String(value.id) : NONE} onValueChange={(v) => v && onChange(all.find((t) => String(t.id) === v) ?? null)}>
        <SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>No type</SelectItem>
          {all.map((t) => <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}

/** Add, rename and delete test types. Mounted only while open. */
export function ExamTypesDialog({ types, onClose, onChanged }: { types: ExamType[]; onClose: () => void; onChanged: () => void }) {
  const [name, setName] = useState("")
  const [editing, setEditing] = useState<ExamType | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async (request: Promise<unknown>) => {
    setBusy(true)
    try {
      await request
      setName("")
      setEditing(null)
      onChanged()
    } catch (err) {
      toast.error(errorText(err, "Could not save the type"))
    } finally {
      setBusy(false)
    }
  }
  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    run(editing ? api.patch(`/exam-manage/types/${editing.id}`, { name }) : api.post("/exam-manage/types", { name }))
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-popover border-border max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-foreground font-serif">Test types</DialogTitle>
          <DialogDescription>Names to group exams by, such as Daily test or Grand test. Students and colleges see them. You can change the ones you added.</DialogDescription>
        </DialogHeader>
        <ul className="divide-y divide-border rounded-lg border border-border">
          {types.length === 0 && <li className="px-3 py-4 text-sm text-muted-foreground">No types yet</li>}
          {types.map((t) => (
            <li key={t.id} className="flex items-center gap-1 px-3 py-1.5 text-sm text-foreground">
              <span className="min-w-0 flex-1 truncate">{t.name}</span>
              {t.own && <><Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground" disabled={busy} aria-label={`Rename ${t.name}`} title="Rename"
                onClick={() => { setEditing(t); setName(t.name) }}><Pencil className="h-3.5 w-3.5" /></Button>
              <Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-danger" disabled={busy} aria-label={`Delete ${t.name}`} title="Delete"
                onClick={() => run(api.delete(`/exam-manage/types/${t.id}`))}><Trash2 className="h-3.5 w-3.5" /></Button></>}
            </li>
          ))}
        </ul>
        <form onSubmit={save} className="flex gap-2">
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={50} aria-label={editing ? `New name for ${editing.name}` : "New type"}
            placeholder="Mid-term test" className="bg-secondary/50" />
          {editing && <Button type="button" variant="ghost" onClick={() => { setEditing(null); setName("") }}>Cancel</Button>}
          <Button type="submit" disabled={busy || !name.trim()}>{editing ? "Rename" : <><Plus className="h-4 w-4 mr-1" />Add</>}</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
