"use client"

import { Ban, Flag, UserRoundX } from "lucide-react"
import { ConfirmDelete } from "@/components/feed/confirm-delete"
import { ReportDialog } from "@/components/feed/report-dialog"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { setBlocked, type FeedAuthor } from "@/lib/feed"
import { useAuthStore } from "@/store/authStore"

export type Asking = "report" | "report-person" | "block"

/** Menu lines about someone else's post or comment and its author. */
export function PersonItems({ author, ask }: { author: FeedAuthor; ask: (what: Asking) => void }) {
  const me = useAuthStore(s => s.user?.id)
  if (author.id === me) return null
  return (
    <>
      <DropdownMenuItem onSelect={() => ask("report")}><Flag className="h-4 w-4" /> Report</DropdownMenuItem>
      <DropdownMenuItem onSelect={() => ask("report-person")}><UserRoundX className="h-4 w-4" /> Report {author.name}</DropdownMenuItem>
      {/* Admins can't be blocked: the college's news comes from them */}
      {author.role === "student" && <DropdownMenuItem onSelect={() => ask("block")}><Ban className="h-4 w-4" /> Block {author.name}</DropdownMenuItem>}
    </>
  )
}

/** The dialogs those lines open. Outside the menu, which closes. */
export function PersonDialogs({ kind, id, author, asking, close }: {
  kind: "post" | "comment"; id: number; author: FeedAuthor; asking: string | null; close: () => void
}) {
  const change = (open: boolean) => { if (!open) close() }
  return (
    <>
      <ReportDialog kind={kind} id={id} open={asking === "report"} onOpenChange={change} />
      <ReportDialog kind="person" id={author.id} name={author.name} open={asking === "report-person"} onOpenChange={change} />
      <ConfirmDelete open={asking === "block"} onOpenChange={change} onConfirm={() => setBlocked(author, true)} action="Block"
        title={`Block ${author.name}?`} text="You won't see their posts and comments, here and in the app. They aren't told. You can unblock them any time." />
    </>
  )
}
