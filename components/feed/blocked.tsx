"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import api from "@/lib/api"
import { setBlocked } from "@/lib/feed"
import { usePageData } from "@/lib/page-data"

/** "Blocked people" with Unblock. Nothing when nobody is blocked. */
export function BlockedPeople() {
  const { data } = usePageData<{ id: number; name: string }[]>(["feed-blocks"], async () => (await api.get("/feed/blocks")).data, { ownUpdates: true })
  const [open, setOpen] = useState(false)
  if (!data?.length) return null
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="px-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        Blocked people ({data.length})
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Blocked people</DialogTitle>
            <DialogDescription>You don&apos;t see their posts and comments. They aren&apos;t told.</DialogDescription>
          </DialogHeader>
          <ul className="divide-y divide-border">
            {data.map(p => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm text-foreground">
                {p.name} <Button size="sm" variant="outline" onClick={() => setBlocked(p, false)}>Unblock</Button>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  )
}
