"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { Copy, Eye, FolderInput, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { PaginationBar } from "@/components/pagination-bar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CARD_LINK, CardGrid, EdgeCard, StatusPills } from "@/components/exams/card-parts"
import { GroupsView } from "@/components/exams/groups-view"
import { MoveDialog } from "@/components/exams/group-dialogs"
import { NewPaperDialog } from "@/components/exams/new-paper-dialog"
import { FilterSelect, SearchBox } from "@/components/exams/question-filters"
import { errorText, STATUS_CHIP, useExamBase, useExamMeta, usePagedList, useSettled, type PaperStatus, type PaperSummary } from "@/lib/exams"
import { can, CONTENT_DELETE, EXAMS_PUBLISH, isExamOwner } from "@/lib/permissions"
import { useAuthStore } from "@/store/authStore"
import api from "@/lib/api"

const EDGE: Record<PaperStatus, string> = { draft: "bg-warning", ready: "bg-success", archived: "bg-border" }

function PaperCard({ paper: p, base, index, showGroup, actions }: { paper: PaperSummary; base: string; index: number; showGroup: boolean; actions: ReactNode }) {
  return (
    <EdgeCard index={index} edge={EDGE[p.status]}>
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className={STATUS_CHIP[p.status].className}>{STATUS_CHIP[p.status].label}</Badge>
          {showGroup && (p.group ? <span className="text-xs text-muted-foreground">{p.group.name}</span> : !p.owner_name && <Badge variant="outline" className="chip chip-warning">No group</Badge>)}
        </div>
        <h3 className="font-semibold leading-snug text-foreground transition-colors group-hover:text-primary"><Link href={`${base}/papers/${p.id}`} className={CARD_LINK}>{p.title}</Link></h3>
        <p className="line-clamp-2 text-xs text-muted-foreground">{[p.owner_name, ...p.sections].filter(Boolean).join(" · ") || "No sections yet"}</p>
      </div>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-3">
        <dl className="flex gap-5 text-sm">
          {([["Questions", p.totals.questions], ["Marks", p.totals.marks], ["Time", p.totals.minutes ? `${p.totals.minutes} min` : "Not set"]] as const).map(([label, value]) => (
            <div key={label}><dt className="text-[11px] text-muted-foreground">{label}</dt><dd className="font-semibold tabular-nums text-foreground">{value}</dd></div>
          ))}
        </dl>
        {actions}
      </div>
    </EdgeCard>
  )
}

/** Said wherever a paper is deleted. */
export const DELETE_PAPER_TEXT = "Its questions are kept, and exams already made from it are not affected. This can't be undone."

const NO_GROUP = "0"

/**
 * Every paper they can manage, as cards. `groupId`: only the papers of this group.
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
  const list = usePagedList<PaperSummary>("/exam-bank/papers", "papers", { search: useSettled(search), status, group_id: groupId ? String(groupId) : others ? "" : group, others }, 10)
  const counts = (list.data?.statuses ?? {}) as Partial<Record<PaperStatus, number>>
  const clear = () => { setSearch(""); setStatus(""); setGroup("") }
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
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <StatusPills value={status} onChange={setStatus} options={[
          { value: "", label: "Draft and ready", count: (counts.draft ?? 0) + (counts.ready ?? 0) },
          ...(Object.keys(STATUS_CHIP) as PaperStatus[]).map((value) => ({ value, label: STATUS_CHIP[value].label, count: counts[value] ?? 0 })),
        ]} />
        <Button className="self-start" onClick={() => setCreating(true)}><Plus className="h-4 w-4 mr-2" />New paper</Button>
      </div>
      <div className="flex flex-wrap gap-2">
          <SearchBox value={search} onChange={setSearch} placeholder="Search papers..." />
          {!groupId && !others && groups.length > 0 && (
            <FilterSelect label="Group" all="All groups" value={group} onChange={setGroup}
              options={[{ value: NO_GROUP, label: "No group" }, ...groups.map((g) => ({ value: String(g.id), label: g.name }))]} />
          )}
          {isSuperAdmin && !groupId && <FilterSelect label="Whose papers" all="Bank papers" value={others} onChange={setOthers} options={[{ value: "1", label: "Of vendors, colleges and HODs" }]} />}
      </div>
      <CardGrid loading={list.loading} failed={list.failed} empty={!list.rows.length} noun="paper" chosen={!!(search || status || (group && !others))} onRetry={list.reload} onClear={clear}>
        {list.rows.map((p, i) => <PaperCard key={p.id} paper={p} base={base} index={i} showGroup={!groupId && !isExamOwner(user)} actions={
          <div className="relative z-10 flex gap-1">
            <Button asChild size="sm" variant="ghost" className="h-8 px-2 text-muted-foreground" title="Preview">
              <Link href={`${base}/papers/${p.id}/preview`} aria-label={`Preview: ${p.title}`}><Eye className="h-3.5 w-3.5" /></Link>
            </Button>
            {!others && <Button size="sm" variant="ghost" className="h-8 px-2 text-muted-foreground" title="Make a copy" aria-label={`Copy: ${p.title}`}
              onClick={() => copy(p)}><Copy className="h-3.5 w-3.5" /></Button>}
            {!others && (canPublish || p.status === "draft") && (
              <Button asChild size="sm" variant="ghost" className="h-8 px-2 text-muted-foreground" title="Edit">
                <Link href={`${base}/papers/${p.id}`} aria-label={`Edit: ${p.title}`}><Pencil className="h-3.5 w-3.5" /></Link>
              </Button>
            )}
            {!others && !isExamOwner(user) && canPublish && (
              <Button size="sm" variant="ghost" className="h-8 px-2 text-muted-foreground" title="Move to a group" aria-label={`Move to a group: ${p.title}`}
                onClick={() => setMoving(p)}><FolderInput className="h-3.5 w-3.5" /></Button>
            )}
            {!others && canDelete(p) && (
              <Button size="sm" variant="ghost" className="h-8 px-2 text-muted-foreground hover:text-danger" title="Delete" aria-label={`Delete: ${p.title}`}
                onClick={() => setConfirm({ title: `Delete "${p.title}"?`, text: DELETE_PAPER_TEXT, label: "Delete", tone: "danger", run: () => remove(p) })}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        } />)}
      </CardGrid>
      <PaginationBar {...list.paging} disabled={list.loading} itemLabel="papers" />
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
      {creating && <NewPaperDialog groups={groups} groupId={groupId ?? (Number(group) || undefined)} onClose={() => setCreating(false)} />}
      {moving && <MoveDialog paper={moving} groups={groups} onClose={() => setMoving(null)} onMoved={changed} />}
    </div>
  )
}

/** Papers for the CareerEzi team: by group, or all in one list. Content creators only have the list. */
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
