"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ModalForm } from "@/components/modal-form"
import { TextField } from "@/components/admin/text-field"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SearchBox } from "@/components/exams/question-filters"
import { errorText, useExamBase, usePagedList, useSettled, type GivenGroup, type PaperSummary } from "@/lib/exams"
import api from "@/lib/api"
import { cn } from "@/lib/utils"

const STARTS = [
  { key: "empty", title: "Empty", hint: "Add the sections yourself" },
  { key: "pattern", title: "Same pattern", hint: "Sections, marks and time of another paper, without its questions" },
  { key: "copy", title: "Copy", hint: "Another paper with all its questions" },
] as const

/** A new draft. `groups` is empty for vendors and colleges, whose papers have no group. */
export function NewPaperDialog({ groups, groupId, onClose }: { groups: GivenGroup[]; groupId?: number; onClose: () => void }) {
  const router = useRouter()
  const base = useExamBase()
  const [title, setTitle] = useState("")
  const [group, setGroup] = useState(groupId ? String(groupId) : "")
  const [start, setStart] = useState<(typeof STARTS)[number]["key"]>("empty")
  const [search, setSearch] = useState("")
  const [source, setSource] = useState<PaperSummary | null>(null)
  const papers = usePagedList<PaperSummary>("/exam-bank/papers", "papers", { search: useSettled(search) }, 25)
  const [saving, setSaving] = useState(false)

  const create = async (e: FormEvent) => {
    e.preventDefault()
    if (start !== "empty" && !source) { toast.error("Choose the paper to start from"); return }
    setSaving(true)
    try {
      const { data } = await api.post("/exam-bank/papers", {
        title, group_id: group ? Number(group) : null,
        ...(start !== "empty" && { from_paper_id: source!.id, with_questions: start === "copy" }),
      })
      router.push(`${base}/papers/${data.id}`)
    } catch (err) {
      toast.error(errorText(err, "Could not create the paper"))
      setSaving(false)
    }
  }
  return (
    <ModalForm title="New Paper" isOpen onClose={onClose} onSubmit={create} isLoading={saving} submitLabel="Create draft" keepOpenOnOutsideClick>
      <TextField id="paper-title" label="Title" placeholder="TCS Style Mock 1" maxLength={200} required autoFocus
        value={title} onChange={(e) => setTitle(e.target.value)} />
      {groups.length > 0 && (
        <div className="space-y-1.5">
          <Label htmlFor="new-paper-group">Group</Label>
          <Select value={group} onValueChange={setGroup}>
            <SelectTrigger id="new-paper-group" className="w-full"><SelectValue placeholder="Choose now or later" /></SelectTrigger>
            <SelectContent>{groups.map((g) => <SelectItem key={g.id} value={String(g.id)}>{g.name}</SelectItem>)}</SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">Colleges are given groups of papers. A paper needs one before it can be made ready.</p>
        </div>
      )}
      <div className="space-y-1.5">
        <Label>Start from</Label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {STARTS.map((s) => (
            <button key={s.key} type="button" aria-pressed={start === s.key} onClick={() => setStart(s.key)}
              className={cn("flex flex-col rounded-lg border p-3 text-left transition-colors", start === s.key ? "border-primary bg-primary/5" : "border-border hover:border-primary/40")}>
              <span className="block text-sm font-medium text-foreground">{s.title}</span>
              <span className="block text-xs text-muted-foreground">{s.hint}</span>
            </button>
          ))}
        </div>
      </div>
      {start !== "empty" && (
        <div className="space-y-2">
          <SearchBox value={search} onChange={setSearch} placeholder="Search papers..." />
          {/* relative: Radix puts a hidden absolute <input> in each radio; without it they stretch the dialog */}
          <RadioGroup aria-label="Paper to start from" value={source ? String(source.id) : ""} onValueChange={(v) => setSource(papers.rows.find((p) => String(p.id) === v) ?? null)}
            className="relative max-h-56 gap-0 overflow-y-auto rounded-lg border border-border">
            {papers.rows.map((p) => (
              <label key={p.id} className={cn("flex cursor-pointer items-center gap-3 border-b border-border px-3 py-2 last:border-b-0", source?.id === p.id ? "bg-primary/10" : "hover:bg-secondary/60")}>
                <RadioGroupItem value={String(p.id)} className="border-soft-foreground/70 data-[state=checked]:border-primary" />
                <span className="min-w-0">
                  <span className="block truncate text-sm text-foreground">{p.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{[p.group?.name, ...p.sections].filter(Boolean).join(" · ")}</span>
                </span>
              </label>
            ))}
            {!papers.rows.length && <p className="px-3 py-6 text-center text-sm text-muted-foreground">{papers.loading ? "Loading papers..." : papers.failed ? "Could not load the papers" : "No papers found"}</p>}
          </RadioGroup>
          {source && <p className="text-xs text-soft-foreground">Chosen: <span className="font-medium text-foreground">{source.title}</span></p>}
        </div>
      )}
    </ModalForm>
  )
}
