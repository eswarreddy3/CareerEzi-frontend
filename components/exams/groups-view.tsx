"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Plus } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { GroupDialog } from "@/components/exams/group-dialogs"
import { GroupLogo } from "@/components/exams/group-logo"
import { SearchBox } from "@/components/exams/question-filters"
import { givenText, useExamBase, useExamMeta, useGet, type GroupInfo } from "@/lib/exams"

/** Every paper group as a card. For exam managers and the super admin. */
export function GroupsView({ onShowUngrouped }: { onShowUngrouped: () => void }) {
  const base = useExamBase()
  const router = useRouter()
  const { meta } = useExamMeta()
  const { data: groups, failed, reload } = useGet<GroupInfo[]>("/exam-groups")
  const { data: loose } = useGet<{ total: number }>("/exam-bank/papers?group_id=0&per_page=1")
  const [search, setSearch] = useState("")
  const [creating, setCreating] = useState(false)
  const found = groups?.filter((g) => g.name.toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row">
        <SearchBox value={search} onChange={setSearch} placeholder="Search groups..." />
        <Button onClick={() => setCreating(true)}><Plus className="mr-2 h-4 w-4" />New group</Button>
      </div>
      {!!loose?.total && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/40 bg-warning/10 px-4 py-2.5 text-sm text-foreground">
          {loose.total === 1 ? "1 paper is in no group, so it can't be used." : `${loose.total} papers are in no group, so they can't be used.`}
          <Button size="sm" variant="outline" className="border-border" onClick={onShowUngrouped}>Show {loose.total === 1 ? "it" : "them"}</Button>
        </div>
      )}
      {failed ? (
        <GlassCard className="space-y-3 py-12 text-center text-sm text-muted-foreground"><p>Could not load the groups.</p><Button onClick={reload}>Try again</Button></GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {!found ? [0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-32 rounded-xl" />) : found.map((g) => {
            const given = givenText(g)
            return (
              <Link key={g.id} href={`${base}/groups/${g.id}`} className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <GlassCard hover className="flex h-full flex-col gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <GroupLogo group={g} />
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-foreground">{g.name}</h3>
                      <p className="text-sm text-soft-foreground">{g.ready} ready{g.draft > 0 && `, ${g.draft} in draft`}</p>
                    </div>
                  </div>
                  {g.description && <p className="line-clamp-2 text-sm text-muted-foreground">{g.description}</p>}
                  <p className="mt-auto text-xs text-soft-foreground">
                    {given ? `Given to ${given}` : <Badge variant="outline" className="chip chip-warning">No college has this yet</Badge>}
                  </p>
                </GlassCard>
              </Link>
            )
          })}
        </div>
      )}
      {found?.length === 0 && <GlassCard className="py-12 text-center text-sm text-muted-foreground">{search ? "No group with this name" : "No groups yet. Make one for each company or kind of test."}</GlassCard>}
      {creating && <GroupDialog group={null} companies={meta?.companies ?? []} onClose={() => setCreating(false)} onSaved={(g) => router.push(`${base}/groups/${g.id}`)} />}
    </div>
  )
}
