"use client"

import { useState } from "react"
import Link from "next/link"
import { Copy, Eye, FolderInput, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { DataTable, type Column } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { GroupsView } from "@/components/exams/groups-view"
import { MoveDialog } from "@/components/exams/group-dialogs"
import { NewPaperDialog } from "@/components/exams/new-paper-dialog"
import { FilterSelect, SearchBox } from "@/components/exams/question-filters"
import { errorText, STATUS_CHIP, useExamBase, useExamMeta, usePagedList, useSettled, type PaperSummary } from "@/lib/exams"
import { can, CONTENT_DELETE, EXAMS_PUBLISH, isExamOwner } from "@/lib/permissions"
import { useAuthStore } from "@/store/authStore"
import api from "@/lib/api"

const columns = (base: string, showGroup: boolean): Column<PaperSummary>[] => [
  {
    key: "title", header: "Paper", className: "whitespace-normal min-w-56",
    render: (p) => (
      <div>
        <Link href={`${base}/papers/${p.id}`} className="text-sm font-medium text-foreground hover:text-primary">{p.title}</Link>
        <p className="text-xs text-muted-foreground">{[p.owner_name, ...p.sections].filter(Boolean).join(" · ") || "No sections yet"}</p>
      </div>
    ),
  },
  ...(showGroup ? [{
    key: "group", header: "Group",
    render: (p: PaperSummary) => p.group?.name ?? (p.owner_name ? "–" : <Badge variant="outline" className="chip chip-warning">No group</Badge>),
  }] : []),
  { key: "questions", header: "Questions", render: (p) => p.totals.questions },
  { key: "marks", header: "Marks", render: (p) => p.totals.marks },
  { key: "minutes", header: "Time", render: (p) => (p.totals.minutes ? `${p.totals.minutes} min` : "Not set") },
  { key: "status", header: "Status", render: (p) => <Badge variant="outline" className={STATUS_CHIP[p.status].className}>{STATUS_CHIP[p.status].label}</Badge> },
]

/** Said wherever a paper is deleted. */
export const DELETE_PAPER_TEXT = "Its questions are kept, and exams already made from it are not affected. This can't be undone."

const NO_GROUP = "0"

/**
 * Every paper they can manage, as a table. `groupId`: only the papers of this group.
 * `startWith`: the group the filter starts on.
 */
export function PapersList({ groupId, startWith = "", onChanged }: { groupId?: number; startWith?: string; onChanged?: () => void }) {
  const { meta, reload: reloadMeta } = useExamMeta()
  const base = useExamBase()
  const user = useAuthStore((s) => s.user)
  const isSuperAdmin = user?.role === "super_admin"
  const canPublish = isExamOwner(user) || can(user, EXAMS_PUBLISH)
  // Same rule as the backend: without the right to publish, only drafts
  const canDelete = (p: PaperSummary) => canPublish || (p.status === "draft" && can(user, CONTENT_DELETE))
  const [confirm, setConfirm] = useState<Confirmation | null>(null)
  const [others, setOthers] = useState("")
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("")
  const [group, setGroup] = useState(startWith)
  const list = usePagedList<PaperSummary>("/exam-bank/papers", "papers", { search: useSettled(search), status, group_id: groupId ? String(groupId) : others ? "" : group, others })
  const changed = () => { list.reload(); reloadMeta(); onChanged?.() }
  const [creating, setCreating] = useState(false)
  const [moving, setMoving] = useState<PaperSummary | null>(null)
  const groups = meta?.groups ?? []

  const copy = async (p: PaperSummary) => {
    try {
      await api.post(`/exam-bank/papers/${p.id}/copy`)
      toast.success(`Copied as "Copy of ${p.title}"`)
      changed()
    } catch (err) {
      toast.error(errorText(err, "Could not copy the paper"))
    }
  }

  const remove = async (p: PaperSummary) => {
    setConfirm(null)
    try {
      await api.delete(`/exam-bank/papers/${p.id}`)
      toast.success("Paper deleted")
      changed()
    } catch (err) {
      toast.error(errorText(err, "Could not delete the paper"))
    }
  }

  return (
    <GlassCard className="space-y-4">
      <div className="flex flex-col lg:flex-row justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <SearchBox value={search} onChange={setSearch} placeholder="Search papers..." />
          {!groupId && !others && groups.length > 0 && (
            <FilterSelect label="Group" all="All groups" value={group} onChange={setGroup}
              options={[{ value: NO_GROUP, label: "No group" }, ...groups.map((g) => ({ value: String(g.id), label: g.name }))]} />
          )}
          <FilterSelect label="Status" all="Draft and ready" value={status} onChange={setStatus}
            options={Object.entries(STATUS_CHIP).map(([value, s]) => ({ value, label: s.label }))} />
          {isSuperAdmin && !groupId && <FilterSelect label="Whose papers" all="Bank papers" value={others} onChange={setOthers} options={[{ value: "1", label: "Of vendors and colleges" }]} />}
        </div>
        <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4 mr-2" />New paper</Button>
      </div>
      <DataTable columns={columns(base, !groupId && !isExamOwner(user))} data={list.rows} keyField="id" isLoading={list.loading} server={list.paging} itemLabel="papers"
        emptyMessage={list.failed ? "Could not load the papers. Please try again." : "No papers found"}
        actions={(p) => (
          <div className="flex justify-end gap-1">
            <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground" title="Preview">
              <Link href={`${base}/papers/${p.id}/preview`} aria-label={`Preview: ${p.title}`}><Eye className="h-3.5 w-3.5" /></Link>
            </Button>
            {!others && <Button size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground" title="Make a copy" aria-label={`Copy: ${p.title}`}
              onClick={() => copy(p)}><Copy className="h-3.5 w-3.5" /></Button>}
            {!others && (canPublish || p.status === "draft") && (
              <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground" title="Edit">
                <Link href={`${base}/papers/${p.id}`} aria-label={`Edit: ${p.title}`}><Pencil className="h-3.5 w-3.5" /></Link>
              </Button>
            )}
            {!others && !isExamOwner(user) && canPublish && (
              <Button size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground" title="Move to a group" aria-label={`Move to a group: ${p.title}`}
                onClick={() => setMoving(p)}><FolderInput className="h-3.5 w-3.5" /></Button>
            )}
            {!others && canDelete(p) && (
              <Button size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground hover:text-danger" title="Delete" aria-label={`Delete: ${p.title}`}
                onClick={() => setConfirm({ title: `Delete "${p.title}"?`, text: DELETE_PAPER_TEXT, label: "Delete", tone: "danger", run: () => remove(p) })}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        )} />
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
      {creating && <NewPaperDialog groups={groups} groupId={groupId ?? (Number(group) || undefined)} onClose={() => setCreating(false)} />}
      {moving && <MoveDialog paper={moving} groups={groups} onClose={() => setMoving(null)} onMoved={changed} />}
    </GlassCard>
  )
}

/** Papers for the CareerEzi team: by group, or all in one table. Content creators only have the table. */
export function PapersTab() {
  const canManage = useAuthStore((s) => can(s.user, EXAMS_PUBLISH))
  const [view, setView] = useState<"groups" | "all" | "none">("groups")
  if (!canManage) return <PapersList />
  return (
    <div className="space-y-4">
      <div role="group" aria-label="Show papers" className="inline-flex rounded-lg border border-border p-0.5">
        {([["groups", "By group"], ["all", "All papers"]] as const).map(([key, label]) => {
          const on = key === view || (key === "all" && view === "none")
          return (
            <button key={key} type="button" aria-pressed={on} onClick={() => setView(key)}
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${on ? "bg-primary/10 font-medium text-primary" : "text-soft-foreground hover:text-foreground"}`}>{label}</button>
          )
        })}
      </div>
      {view === "groups" ? <GroupsView onShowUngrouped={() => setView("none")} />
        : <PapersList key={view} startWith={view === "none" ? NO_GROUP : ""} />}
    </div>
  )
}
