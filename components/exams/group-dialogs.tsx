"use client"

import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { DataTable } from "@/components/data-table"
import { ModalForm } from "@/components/modal-form"
import { TextField } from "@/components/admin/text-field"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SearchBox } from "@/components/exams/question-filters"
import {
  errorText, givenText, STATUS_CHIP, usePagedList, useSettled,
  type ExamMeta, type GivenGroup, type GroupDetail, type PaperGroup, type PaperSummary,
} from "@/lib/exams"
import api from "@/lib/api"

const NONE = "none"

/** Who gets a paper once it is in this group. Said before every step that gives a paper out. */
export const reachText = (group: GivenGroup, papers = 1) => {
  const who = givenText(group)
  const it = papers === 1 ? "this paper" : "these papers"
  return who ? `${who[0].toUpperCase()}${who.slice(1)} ${who.startsWith("1 college") && !who.includes("and") ? "has" : "have"} "${group.name}" and can use ${it} as soon as ${papers === 1 ? "it is" : "they are"} ready.`
    : `No college has "${group.name}" yet, so nobody can use ${it} until the super admin gives the group out.`
}

/** Make a group, or change `group`. */
export function GroupDialog({ group, companies, onClose, onSaved }: {
  group: PaperGroup | null; companies: ExamMeta["companies"]; onClose: () => void; onSaved: (g: GroupDetail) => void
}) {
  const [name, setName] = useState(group?.name ?? "")
  const [description, setDescription] = useState(group?.description ?? "")
  const [company, setCompany] = useState(group?.company ? String(group.company.id) : NONE)
  const [saving, setSaving] = useState(false)
  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try {
      const body = { name, description, company_id: company === NONE ? null : Number(company) }
      onSaved((group ? await api.patch(`/exam-groups/${group.id}`, body) : await api.post("/exam-groups", body)).data)
    } catch (err) {
      toast.error(errorText(err, "Could not save the group"))
      setSaving(false)
    }
  }
  return (
    <ModalForm title={group ? "Edit Group" : "New Group"} isOpen onClose={onClose} onSubmit={save} isLoading={saving} submitLabel={group ? "Save" : "Create group"}
      description={group ? undefined : "Papers are given to colleges in groups. No college has a new group until the super admin gives it."}>
      <TextField id="group-name" label="Name" placeholder="TCS" maxLength={100} required autoFocus value={name} onChange={(e) => setName(e.target.value)} />
      <TextField id="group-about" label="What is in it (optional)" placeholder="Mocks in the TCS NQT pattern" maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} />
      <div className="space-y-1.5">
        <Label htmlFor="group-company">Company logo (optional)</Label>
        <Select value={company} onValueChange={setCompany}>
          <SelectTrigger id="group-company" className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>No logo</SelectItem>
            {companies.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    </ModalForm>
  )
}

/** Choose the group of one paper. */
export function MoveDialog({ paper, groups, onClose, onMoved }: {
  paper: PaperSummary; groups: GivenGroup[]; onClose: () => void; onMoved: () => void
}) {
  const [chosen, setChosen] = useState("")
  const [saving, setSaving] = useState(false)
  const target = groups.find((g) => String(g.id) === chosen)
  const from = groups.find((g) => g.id === paper.group?.id)
  const move = async (e: FormEvent) => {
    e.preventDefault()
    if (!target) { toast.error("Choose a group"); return }
    setSaving(true)
    try {
      await api.post(`/exam-groups/${target.id}/papers`, { paper_ids: [paper.id] })
      toast.success(`Moved to ${target.name}`)
      onMoved()
      onClose()
    } catch (err) {
      toast.error(errorText(err, "Could not move the paper"))
      setSaving(false)
    }
  }
  return (
    <ModalForm title="Move to a Group" description={paper.title} isOpen onClose={onClose} onSubmit={move} isLoading={saving} submitLabel="Move">
      <div className="space-y-1.5">
        <Label htmlFor="move-group">Group</Label>
        <Select value={chosen} onValueChange={setChosen}>
          <SelectTrigger id="move-group" className="w-full"><SelectValue placeholder="Choose a group" /></SelectTrigger>
          <SelectContent>{groups.filter((g) => g.id !== paper.group?.id).map((g) => <SelectItem key={g.id} value={String(g.id)}>{g.name}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {target && (
        <div className="space-y-1 rounded-lg border border-border bg-secondary/40 p-3 text-sm text-foreground">
          <p>{reachText(target)}</p>
          {from && givenText(from) && <p className="text-soft-foreground">Whoever has only &quot;{from.name}&quot; can&apos;t use it for new exams any more. Exams already made stay.</p>}
        </div>
      )}
    </ModalForm>
  )
}

/** Put several bank papers in a group at once. */
export function AddPapersDialog({ group, onClose, onAdded }: { group: GroupDetail; onClose: () => void; onAdded: (g: GroupDetail) => void }) {
  const [search, setSearch] = useState("")
  const list = usePagedList<PaperSummary>("/exam-bank/papers", "papers", { search: useSettled(search) }, 10)
  const [chosen, setChosen] = useState<Set<number>>(new Set())
  const [saving, setSaving] = useState(false)
  const add = async () => {
    setSaving(true)
    try {
      const { data } = await api.post(`/exam-groups/${group.id}/papers`, { paper_ids: [...chosen] })
      toast.success(chosen.size === 1 ? "Paper added" : `${chosen.size} papers added`)
      onAdded(data)
      onClose()
    } catch (err) {
      toast.error(errorText(err, "Could not add the papers"))
      setSaving(false)
    }
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-popover sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-foreground">Add papers to {group.name}</DialogTitle>
          <DialogDescription>A paper is in one group only, so adding it here takes it out of the group it is in.</DialogDescription>
        </DialogHeader>
        <div className="min-w-0 space-y-4">
          <SearchBox value={search} onChange={setSearch} placeholder="Search papers..." />
          <DataTable data={list.rows} keyField="id" isLoading={list.loading} server={list.paging} itemLabel="papers"
            emptyMessage={list.failed ? "Could not load the papers. Please try again." : "No papers found"}
            columns={[
              {
                key: "pick", header: "", className: "w-10",
                render: (p) => p.group?.id === group.id ? <span className="text-xs text-muted-foreground">Here</span>
                  : <Checkbox aria-label={`Choose: ${p.title}`} checked={chosen.has(p.id)} onCheckedChange={(v) => {
                    const next = new Set(chosen)
                    if (v === true) next.add(p.id); else next.delete(p.id)
                    setChosen(next)
                  }} />,
              },
              { key: "title", header: "Paper", className: "whitespace-normal min-w-48", render: (p) => <span className="text-sm text-foreground">{p.title}</span> },
              { key: "group", header: "In group", render: (p) => p.group?.name ?? "None" },
              { key: "status", header: "Status", render: (p) => <Badge variant="outline" className={STATUS_CHIP[p.status].className}>{STATUS_CHIP[p.status].label}</Badge> },
            ]} />
          {chosen.size > 0 && <p className="rounded-lg border border-border bg-secondary/40 p-3 text-sm text-foreground">{reachText(group, chosen.size)}</p>}
        </div>
        <DialogFooter className="flex-row items-center justify-end gap-2">
          <span className="mr-auto text-sm text-muted-foreground">{chosen.size} chosen</span>
          <Button variant="outline" className="border-border" onClick={onClose}>Cancel</Button>
          <Button disabled={!chosen.size || saving} onClick={add}>Add to group</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
