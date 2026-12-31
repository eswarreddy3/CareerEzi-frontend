"use client"

import { useState } from "react"
import Link from "next/link"
import { ChevronDown, Flag } from "lucide-react"
import { toast } from "sonner"
import { ConfirmDelete } from "@/components/feed/confirm-delete"
import { PhotoGrid } from "@/components/feed/photos"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import api from "@/lib/api"
import { changePost, failed, timeAgo, type FeedAuthor, type FeedReport } from "@/lib/feed"
import { getQueryClient, pageKey, usePageData } from "@/lib/page-data"
import { cn } from "@/lib/utils"

interface Data { reports: FeedReport[]; muted: FeedAuthor[] }

/** For admins: posts, comments and people that were reported, and students who may not post.
 *  Nothing is shown when there are none. `page`: the super admin's own page, always open. */
export function Reports({ page }: { page?: boolean }) {
  const { data, loading } = usePageData<Data>(["feed-reports"], async () => (await api.get("/feed/reports")).data, { error: page ? "Couldn't load the reports" : undefined })
  const [open, setOpen] = useState(!!page)
  const [removing, setRemoving] = useState<FeedReport | null>(null)
  if (page && loading) return <Skeleton className="h-32 rounded-xl" />
  if (page && data && !data.reports.length && !data.muted.length) {
    return <p className="rounded-xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">Nothing is reported.</p>
  }
  if (!data || (!data.reports.length && !data.muted.length)) return null
  const { reports, muted } = data

  const done = (r: FeedReport) => getQueryClient().setQueryData<Data>(
    pageKey("feed-reports"), old => old && { ...old, reports: old.reports.filter(x => x.kind !== r.kind || x.id !== r.id) })

  const keep = async (r: FeedReport) => {
    try {
      await api.post("/feed/reports/dismiss", { kind: r.kind, id: r.id })
      done(r)
    } catch (e) { failed(e, "Couldn't save it") }
  }
  // The list is loaded again by itself after this
  const mute = async (person: FeedAuthor, on: boolean) => {
    try {
      await api.post(`/feed/users/${person.id}/mute`, { muted: on })
      toast.success(on ? `${person.name} can't post any more` : `${person.name} can post again`)
    } catch (e) { failed(e, "Couldn't save it") }
  }
  const remove = async (r: FeedReport) => {
    try {
      await api.delete(`/feed/${r.kind}s/${r.id}`)
      if (r.kind === "post") changePost(r.id, null)
      else getQueryClient().invalidateQueries({ queryKey: pageKey("feed-comments", r.post_id) })
      done(r)
      toast.success("Deleted")
    } catch (e) { failed(e, "Couldn't delete it") }
  }

  return (
    <section className="rounded-xl border border-warning/40 bg-warning/5">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-semibold text-foreground">
        <Flag className="h-4 w-4 text-warning" />
        {reports.length === 1 ? "1 report to look at" : reports.length ? `${reports.length} reports to look at` : "Students who can't post"}
        <ChevronDown className={cn("ml-auto h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul className="divide-y divide-border border-t border-border">
          {reports.map(r => (
            <li key={`${r.kind}-${r.id}`} className="space-y-2 px-4 py-3">
              <p className="text-xs text-muted-foreground">
                {r.kind === "person" ? "Person" : `${r.kind === "post" ? "Post" : "Comment"} by ${r.author.name}`}{r.college && ` · ${r.college}`} · reported {timeAgo(r.reported_at).toLowerCase()}
              </p>
              <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm text-foreground">{r.kind === "person" ? <strong>{r.author.name}{r.author.branch && `, ${r.author.branch}`}</strong> : r.text}</p>
              <div className="max-w-xs"><PhotoGrid photos={r.photos ?? []} author={r.author.name} /></div>
              <p className="text-xs font-medium text-warning">
                {Object.entries(r.reasons).map(([reason, n]) => (n > 1 ? `${reason} (${n})` : reason)).join(", ")}
              </p>
              <div className="flex flex-wrap gap-2">
                {!page && r.post_id && <Button size="sm" variant="outline" asChild><Link href={`/feed/post/${r.post_id}`}>Open</Link></Button>}
                <Button size="sm" variant="outline" onClick={() => keep(r)}>{r.kind === "person" ? "Close report" : "Keep it"}</Button>
                {r.kind !== "person" && <Button size="sm" variant="outline" className="text-danger hover:text-danger" onClick={() => setRemoving(r)}>Delete</Button>}
                {r.author.role === "student" && !r.muted && (
                  <Button size="sm" variant="outline" className="text-danger hover:text-danger" onClick={() => mute(r.author, true)}>Stop {r.author.name} posting</Button>
                )}
              </div>
            </li>
          ))}
          {muted.map(p => (
            <li key={`muted-${p.id}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-foreground">
              {p.name} can&apos;t post or comment
              <Button size="sm" variant="outline" onClick={() => mute(p, false)}>Allow again</Button>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDelete open={!!removing} onOpenChange={o => !o && setRemoving(null)} onConfirm={() => removing && remove(removing)}
        title={`Delete this ${removing?.kind ?? "post"}?`} text="It is gone for everyone. This can't be undone." />
    </section>
  )
}
