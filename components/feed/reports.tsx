"use client"

import { useState } from "react"
import Link from "next/link"
import { ChevronDown, Flag } from "lucide-react"
import { toast } from "sonner"
import { ConfirmDelete } from "@/components/feed/confirm-delete"
import { Button } from "@/components/ui/button"
import api from "@/lib/api"
import { changePost, failed, timeAgo, type FeedReport } from "@/lib/feed"
import { getQueryClient, pageKey, usePageData } from "@/lib/page-data"
import { cn } from "@/lib/utils"

/** For admins: posts and comments their students reported. Nothing is shown when there are none. */
export function Reports() {
  const { data } = usePageData<FeedReport[]>(["feed-reports"], async () => (await api.get("/feed/reports")).data)
  const [open, setOpen] = useState(false)
  const [removing, setRemoving] = useState<FeedReport | null>(null)
  if (!data?.length) return null

  const done = (r: FeedReport) => getQueryClient().setQueryData<FeedReport[]>(
    pageKey("feed-reports"), old => old?.filter(x => x.kind !== r.kind || x.id !== r.id))

  const keep = async (r: FeedReport) => {
    try {
      await api.post("/feed/reports/dismiss", { kind: r.kind, id: r.id })
      done(r)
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
        {data.length === 1 ? "1 report to look at" : `${data.length} reports to look at`}
        <ChevronDown className={cn("ml-auto h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul className="divide-y divide-border border-t border-border">
          {data.map(r => (
            <li key={`${r.kind}-${r.id}`} className="space-y-2 px-4 py-3">
              <p className="text-xs text-muted-foreground">
                {r.kind === "post" ? "Post" : "Comment"} by {r.author.name} · reported {timeAgo(r.reported_at).toLowerCase()}
              </p>
              <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm text-foreground">{r.text}</p>
              <p className="text-xs font-medium text-warning">
                {Object.entries(r.reasons).map(([reason, n]) => (n > 1 ? `${reason} (${n})` : reason)).join(", ")}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" asChild><Link href={`/feed/post/${r.post_id}`}>Open</Link></Button>
                <Button size="sm" variant="outline" onClick={() => keep(r)}>Keep it</Button>
                <Button size="sm" variant="outline" className="text-danger hover:text-danger" onClick={() => setRemoving(r)}>Delete</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDelete open={!!removing} onOpenChange={o => !o && setRemoving(null)} onConfirm={() => removing && remove(removing)}
        title={`Delete this ${removing?.kind ?? "post"}?`} text="It is gone for everyone. This can't be undone." />
    </section>
  )
}
