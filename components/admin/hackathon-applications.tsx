"use client"

// The hackathons an admin's students opened or registered for. Read-only
// (GET /hackathons/applications/college; branch admins get their own branch).

import { useEffect, useState } from "react"
import { Search, Trophy } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { PaginationBar } from "@/components/pagination-bar"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useBranches } from "@/lib/branches"
import { fetchCollegeHackathons, formatDay, type CollegeHackathonApplications } from "@/lib/hackathons"
import { cn } from "@/lib/utils"

export function HackathonApplications({ showBranchFilter = false }: { showBranchFilter?: boolean }) {
  const [data, setData] = useState<CollegeHackathonApplications | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(25)
  const [confirmed, setConfirmed] = useState("")
  const [branch, setBranch] = useState("all")
  const [q, setQ] = useState("")
  const [query, setQuery] = useState("")
  const { names: branchNames } = useBranches(undefined, showBranchFilter)

  useEffect(() => {
    const t = setTimeout(() => { setQuery(q.trim()); setPage(1) }, 350)
    return () => clearTimeout(t)
  }, [q])

  useEffect(() => {
    let live = true
    setLoading(true)
    setFailed(false)
    fetchCollegeHackathons({ q: query, confirmed, branch: branch === "all" ? "" : branch, page, per_page: perPage })
      .then((d) => { if (live) setData(d) })
      .catch(() => { if (live) setFailed(true) })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [query, confirmed, branch, page, perPage])

  const counts = data?.counts
  const tabs = [
    { value: "", label: "All", n: counts?.all },
    { value: "1", label: "Registered", n: counts?.confirmed },
    { value: "0", label: "Not confirmed", n: counts && counts.all - counts.confirmed },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-serif font-bold text-foreground flex items-center gap-2"><Trophy className="h-6 w-6 text-primary" /> Hackathon applications</h1>
        <p className="text-sm text-soft-foreground mt-1">
          Hackathons your students opened on CareerEzi. &ldquo;Registered&rdquo; is the student&apos;s own answer; the organiser doesn&apos;t confirm it to us.
        </p>
      </div>
      <GlassCard className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input aria-label="Search" placeholder="Search student, roll number or hackathon…" className="pl-9 bg-secondary/50" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {showBranchFilter && (
            <Select value={branch} onValueChange={(v) => { setBranch(v); setPage(1) }}>
              <SelectTrigger aria-label="Branch" className="w-full sm:w-[160px] bg-secondary/50"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All branches</SelectItem>
                {branchNames.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          {tabs.map((t) => (
            <button key={t.label} onClick={() => { setConfirmed(t.value); setPage(1) }} aria-pressed={confirmed === t.value}
              className={cn("px-3 py-1.5 rounded-lg text-xs font-medium border transition-all",
                confirmed === t.value ? "bg-primary/20 border-primary/40 text-primary" : "bg-secondary/30 border-border text-muted-foreground hover:text-foreground")}>
              {t.label} <span className="tabular-nums opacity-70">{t.n ?? 0}</span>
            </button>
          ))}
          {counts && <span className="text-xs text-muted-foreground ml-auto">{counts.students} student{counts.students === 1 ? "" : "s"}</span>}
        </div>
      </GlassCard>

      <GlassCard className="p-0 overflow-hidden">
        {failed ? (
          <p className="py-14 text-center text-sm text-muted-foreground">Applications couldn&apos;t be loaded. Refresh the page to try again.</p>
        ) : loading && !data ? (
          <div className="p-4 space-y-3">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
        ) : !data?.applications.length ? (
          <p className="py-14 text-center text-sm text-muted-foreground">No hackathon applications to show.</p>
        ) : (
          <div className={cn("overflow-x-auto", loading && "opacity-60")}>
            <table className="w-full text-sm">
              <thead className="bg-secondary/40 text-xs text-muted-foreground">
                <tr>{["Student", "Hackathon", "Status", "Opened"].map((t) => <th key={t} className="px-4 py-2.5 text-left font-medium">{t}</th>)}</tr>
              </thead>
              <tbody>
                {data.applications.map((a) => (
                  <tr key={a.id} className="border-t border-border">
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-foreground">{a.student?.name}</div>
                      <div className="text-xs text-muted-foreground">{[a.student?.roll_number, a.student?.branch, a.student?.passout_year].filter(Boolean).join(" · ")}</div>
                    </td>
                    <td className="px-4 py-2.5">
                      <a href={a.url} target="_blank" rel="noopener noreferrer" className="text-foreground hover:underline">{a.title}</a>
                      <div className="text-xs text-muted-foreground">{[a.organiser, `via ${a.source_label}`].filter(Boolean).join(" · ")}</div>
                    </td>
                    <td className="px-4 py-2.5"><span className={cn("chip text-xs", a.confirmed ? "chip-success" : "chip-neutral")}>{a.confirmed ? "Registered" : "Not confirmed"}</span></td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap">{formatDay(a.opened_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
      {data && data.total > 0 && (
        <PaginationBar page={data.page} pages={data.pages} total={data.total} pageSize={perPage} onPageChange={setPage}
          onPageSizeChange={(n) => { setPerPage(n); setPage(1) }} itemLabel="applications" disabled={loading} />
      )}
    </div>
  )
}
