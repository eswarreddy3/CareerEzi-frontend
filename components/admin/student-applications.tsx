"use client"

// College-wide view of every job application students track on CareerEzi —
// CareerEzi jobs, aggregated jobs and ones they added by hand. Read-only;
// server-paginated (GET /jobs/applications/college). Branch admins are limited
// to their branch by the backend.

import { useEffect, useState } from "react"
import { Download, Loader2, Search, Users } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PaginationBar } from "@/components/pagination-bar"
import { downloadApplicationsCsv } from "@/components/admin/job-applicants-dialog"
import {
  APPLICATION_STATUSES, fetchCollegeApplications, statusMeta, type CollegeApplications,
} from "@/lib/jobs"
import { useBranches } from "@/lib/branches"
import { cn } from "@/lib/utils"
import { StatusTimeline } from "@/components/jobs/application-tracker"

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""

export function StudentApplications({ showBranchFilter = false }: { showBranchFilter?: boolean }) {
  const [data, setData] = useState<CollegeApplications | null>(null)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(25)
  const [status, setStatus] = useState("")
  const [source, setSource] = useState("all")
  const [branch, setBranch] = useState("all")
  const { names: branchNames } = useBranches(undefined, showBranchFilter)
  const [q, setQ] = useState("")
  const [query, setQuery] = useState("")

  // debounce the search box
  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 350)
    return () => clearTimeout(t)
  }, [q])
  useEffect(() => { setPage(1) }, [status, source, branch, query, perPage])

  const params = {
    status, q: query,
    source: source === "all" ? "" : source,
    branch: branch === "all" ? "" : branch,
  }

  useEffect(() => {
    let live = true
    setLoading(true)
    fetchCollegeApplications({ ...params, page, per_page: perPage })
      .then((d) => live && setData(d))
      .catch(() => live && setData(null))
      .finally(() => live && setLoading(false))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, perPage, status, source, branch, query])

  const exportCsv = async () => {
    setExporting(true)
    try {
      const all = []
      for (let p = 1; p <= 50; p++) {
        const d = await fetchCollegeApplications({ ...params, page: p, per_page: 100 })
        all.push(...d.applications)
        if (p >= d.pages) break
      }
      downloadApplicationsCsv("student-applications.csv", all)
    } finally {
      setExporting(false)
    }
  }

  const counts = data?.counts
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0

  return (
    <div className="space-y-4">
      <GlassCard className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
              <Users className="h-4 w-4" /> {data ? `${data.students} student${data.students === 1 ? "" : "s"} · ${total} application${total === 1 ? "" : "s"}${data.confirmed != null ? ` · ${data.confirmed} confirmed` : ""}` : "Student applications"}
            </p>
            <p className="text-xs text-muted-foreground">
              Every job your students applied to — on CareerEzi or added by them. Statuses are self-reported.
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={exportCsv} disabled={exporting || !data?.total}>
            {exporting ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Download className="h-4 w-4 mr-1.5" />} Export CSV
          </Button>
        </div>

        <div className="flex flex-col lg:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search student, job or company…" className="pl-9 bg-secondary/50"
              value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select value={source} onValueChange={setSource}>
            <SelectTrigger className="w-full lg:w-[170px] bg-secondary/50"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sources</SelectItem>
              <SelectItem value="college">CareerEzi jobs</SelectItem>
              <SelectItem value="external">Job boards</SelectItem>
              <SelectItem value="manual">Added by students</SelectItem>
            </SelectContent>
          </Select>
          {showBranchFilter && (
            <Select value={branch} onValueChange={setBranch}>
              <SelectTrigger className="w-full lg:w-[140px] bg-secondary/50"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All branches</SelectItem>
                {branchNames.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className="flex gap-2 flex-wrap">
          {[{ value: "", label: "All", n: total }, ...APPLICATION_STATUSES.map((s) => ({ ...s, n: counts?.[s.value] ?? 0 }))]
            .map((s) => (
              <button key={s.value || "all"} onClick={() => setStatus(s.value)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all",
                  status === s.value ? "bg-primary/20 border-primary/40 text-primary"
                                     : "bg-secondary/30 border-border text-muted-foreground hover:text-foreground",
                )}>
                {s.label} <span className="tabular-nums opacity-70">{s.n}</span>
              </button>
            ))}
        </div>
      </GlassCard>

      <GlassCard className="p-0 overflow-hidden">
        {loading && !data ? (
          <div className="p-4 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
        ) : !data || data.applications.length === 0 ? (
          <p className="py-14 text-center text-sm text-muted-foreground">No applications match these filters yet.</p>
        ) : (
          <div className={cn("overflow-x-auto", loading && "opacity-60")}>
            <table className="w-full text-sm">
              <thead className="bg-secondary/40 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Student</th>
                  <th className="px-4 py-2.5 text-left font-medium">Job</th>
                  <th className="px-4 py-2.5 text-left font-medium">Status</th>
                  <th className="px-4 py-2.5 text-left font-medium">Applied</th>
                  <th className="px-4 py-2.5 text-left font-medium">Next step</th>
                </tr>
              </thead>
              <tbody>
                {data.applications.map((a) => (
                  <tr key={a.id} className="border-t border-border">
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-foreground">{a.student?.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {[a.student?.roll_number, a.student?.branch, a.student?.passout_year].filter(Boolean).join(" · ")}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="text-foreground">{a.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {a.company} · {a.source === "manual" ? "added by student" : `via ${a.source_label}`}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant="outline" className={cn("text-xs border", statusMeta(a.status).chip)}>{a.status_label}</Badge>
                        {!a.confirmed && a.status === "applied" && (
                          <Badge variant="outline" className="chip chip-neutral text-xs ml-1" title="The student opened the employer's page but hasn't confirmed applying">Not confirmed</Badge>
                        )}
                        {a.confirmed_by === "email" && (
                          <Badge variant="outline" className="chip chip-success text-xs ml-1" title="Confirmed by an employer email">Verified</Badge>
                        )}
                      <StatusTimeline history={a.history} className="mt-1" />
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap">{fmt(a.applied_at)}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap">{fmt(a.next_step_at) || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {data && data.total > 0 && (
        <PaginationBar page={data.page} pages={data.pages} total={data.total} pageSize={perPage}
          onPageChange={setPage} onPageSizeChange={setPerPage} itemLabel="applications" disabled={loading} />
      )}
    </div>
  )
}
