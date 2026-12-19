"use client"

import { useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { EditorLoadError, EditorLoading, SaveBar, useLeaveGuard } from "@/components/admin/editor-page"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AddPapersDialog, GroupDialog } from "@/components/exams/group-dialogs"
import { GroupLogo } from "@/components/exams/group-logo"
import { PapersList } from "@/components/exams/papers-tab"
import { SearchBox } from "@/components/exams/question-filters"
import { errorText, givenText, useExamBase, useExamMeta, useGet, type GroupAccessRow, type GroupDetail } from "@/lib/exams"
import { useAuthStore } from "@/store/authStore"
import api from "@/lib/api"
import { cn } from "@/lib/utils"

const rowKey = (r: GroupAccessRow) => `${r.vendor ? "v" : "c"}${r.college_id}`

/** One group of bank papers: what is in it, and who has it. */
export function GroupPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const LIST = `${useExamBase()}?tab=papers`
  const isSuperAdmin = useAuthStore((s) => s.user?.role === "super_admin")
  const { data: group, failed, reload, set } = useGet<GroupDetail>(`/exam-groups/${id}`)
  const { meta } = useExamMeta()
  const [changes, setChanges] = useState<Record<string, boolean>>({})          // only what differs from the saved ticks
  const [dialog, setDialog] = useState<"edit" | "add" | null>(null)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)
  const [saving, setSaving] = useState(false)
  const [listVersion, setListVersion] = useState(0)
  const dirty = Object.keys(changes).length > 0
  const guard = useLeaveGuard(dirty, () => router.push(LIST))

  if (failed) return <EditorLoadError message="Could not load this group. It may have been deleted." onBack={() => router.push(LIST)} onRetry={reload} />
  if (!group) return <EditorLoading />

  const given = givenText(group)
  const papers = group.papers.length
  const canDelete = isSuperAdmin || (!given && !papers)

  const save = async () => {
    setSaving(true)
    try {
      const rows = group.access.filter((r) => rowKey(r) in changes)
      const { data } = await api.post(`/exam-groups/${group.id}/access`, {
        changes: rows.map((r) => ({ college_id: r.college_id, vendor: !!r.vendor, given: changes[rowKey(r)] })),
      })
      set(data)
      setChanges({})
      toast.success("Access saved")
    } catch (err) {
      toast.error(errorText(err, "Could not save the access"))
    } finally {
      setSaving(false)
    }
  }
  const remove = async () => {
    setConfirm(null)
    try {
      await api.delete(`/exam-groups/${group.id}`)
      toast.success("Group deleted")
      router.push(LIST)
    } catch (err) {
      toast.error(errorText(err, "Could not delete the group"))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        {guard.leave("Paper groups")}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex min-w-0 items-center gap-4">
            <GroupLogo group={group} className="h-14 w-14" />
            <div className="min-w-0">
              <h1 className="truncate font-serif text-2xl font-bold text-foreground">{group.name}</h1>
              <p className="text-sm text-muted-foreground">
                {group.description && `${group.description} · `}{given ? `Given to ${given}` : "No college has this yet"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {canDelete && <Button variant="ghost" className="text-danger" onClick={() => setConfirm({
              title: `Delete "${group.name}"?`, label: "Delete group", tone: "danger", run: remove,
              text: [papers && `Its ${papers} ${papers === 1 ? "paper is" : "papers are"} kept, but as drafts in no group.`,
                given && `${given[0].toUpperCase()}${given.slice(1)} can no longer use them for new exams. Scheduled exams still run.`,
                "This can't be undone."].filter(Boolean).join(" "),
            })}><Trash2 className="mr-2 h-4 w-4" />Delete</Button>}
            <Button variant="outline" className="border-border" onClick={() => setDialog("edit")}><Pencil className="mr-2 h-4 w-4" />Edit</Button>
            <Button onClick={() => setDialog("add")}><Plus className="mr-2 h-4 w-4" />Add papers</Button>
          </div>
        </div>
      </div>

      <Tabs defaultValue="papers">
        <TabsList className="mb-4 bg-secondary/50">
          <TabsTrigger value="papers">Papers ({group.ready + group.draft})</TabsTrigger>
          <TabsTrigger value="access">Who has it ({group.colleges + group.vendor_colleges + group.hods})</TabsTrigger>
        </TabsList>
        <TabsContent value="papers"><PapersList key={listVersion} groupId={group.id} onChanged={reload} /></TabsContent>
        <TabsContent value="access" className="space-y-4">
          <AccessList rows={group.access} changes={changes} editable={isSuperAdmin} onChange={setChanges} />
          {group.hod_names.length > 0 && <p className="text-sm text-soft-foreground"><span className="font-medium text-foreground">HODs who have it:</span> {group.hod_names.join(", ")}. {isSuperAdmin && "Change this on the Branch Admins page."}</p>}
          {isSuperAdmin && <SaveBar summary={dirty ? `${Object.keys(changes).length} changed` : given ? `Given to ${given}` : "No college has this yet"}
            dirty={dirty} saving={saving} saveLabel="Save access" onDiscard={() => setChanges({})} onSave={save} />}
        </TabsContent>
      </Tabs>

      {dialog === "edit" && <GroupDialog group={group} companies={meta?.companies ?? []} onClose={() => setDialog(null)} onSaved={(g) => { set(g); setDialog(null); toast.success("Group saved") }} />}
      {dialog === "add" && <AddPapersDialog group={group} onClose={() => setDialog(null)} onAdded={(g) => { set(g); setListVersion((n) => n + 1) }} />}
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
      {guard.dialog}
    </div>
  )
}

/** Colleges, and the colleges of vendors: the two are given a group separately. */
function AccessList({ rows, changes, editable, onChange }: {
  rows: GroupAccessRow[]; changes: Record<string, boolean>; editable: boolean; onChange: (c: Record<string, boolean>) => void
}) {
  const [search, setSearch] = useState("")
  const word = search.trim().toLowerCase()
  const found = useMemo(() => rows.filter((r) => `${r.college} ${r.vendor ?? ""}`.toLowerCase().includes(word)), [rows, word])
  const isOn = (r: GroupAccessRow) => changes[rowKey(r)] ?? r.given
  const setAll = (some: GroupAccessRow[], on: boolean) => {
    const next = { ...changes }
    for (const r of some) {
      if (r.given === on) delete next[rowKey(r)]
      else next[rowKey(r)] = on
    }
    onChange(next)
  }
  const part = (title: string, hint: string, list: GroupAccessRow[]) => list.length > 0 && (
    <section className="space-y-2">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
        {editable && <div className="flex gap-1">
          <Button size="sm" variant="ghost" onClick={() => setAll(list, true)}>All</Button>
          <Button size="sm" variant="ghost" onClick={() => setAll(list, false)}>None</Button>
        </div>}
      </div>
      <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {list.map((r) => {
          const on = isOn(r)
          const name = (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm text-foreground">{r.vendor ? `${r.vendor} at ${r.college}` : r.college}</span>
              {editable && !r.conducts && <span className="block text-xs text-muted-foreground">{on ? "Saving also turns on conducting exams" : "Exams are not turned on"}</span>}
            </span>
          )
          return (
            <li key={rowKey(r)}>
              {editable ? (
                <label className={cn("flex h-full cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition-colors", on ? "border-primary bg-primary/5" : "border-border hover:border-primary/40")}>
                  <Checkbox checked={on} onCheckedChange={(v) => setAll([r], v === true)} />
                  {name}
                  {rowKey(r) in changes && <Badge variant="outline" className="chip chip-warning">Not saved</Badge>}
                </label>
              ) : <div className="flex items-center rounded-lg border border-border px-3 py-2">{name}</div>}
            </li>
          )
        })}
      </ul>
    </section>
  )
  return (
    <GlassCard className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-soft-foreground">
          {editable ? "They can use every paper of this group, also those added later. Taking it away stops new exams; scheduled ones still run." : "Only the super admin can change this."}
        </p>
        {rows.length > 8 && <SearchBox value={search} onChange={setSearch} placeholder="Search colleges..." />}
      </div>
      {part("College admins", "They conduct exams for their own college.", found.filter((r) => !r.vendor))}
      {part("Vendors", "For each of their colleges separately. The college is never told.", found.filter((r) => r.vendor))}
      {found.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">{word ? "No college with this name" : "No college has this yet"}</p>}
    </GlassCard>
  )
}
