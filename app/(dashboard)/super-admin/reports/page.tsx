"use client"

import { Flag } from "lucide-react"
import { toast } from "sonner"
import { AdminHero } from "@/components/admin-stat-card"
import { Reports } from "@/components/feed/reports"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import api from "@/lib/api"
import { timeAgo } from "@/lib/feed"
import { usePageData } from "@/lib/page-data"

interface AIReport { id: number; place: string; ref: string | null; reason: string; text: string; student: string; created_at: string }

/** What students reported: college feed (all colleges) and AI answers. */
export default function ReportsPage() {
  // Loaded again by itself after a report is closed
  const { data, loading } = usePageData<AIReport[]>(["ai-reports"], async () => (await api.get("/super-admin/ai/reports")).data,
    { error: "Couldn't load the AI reports" })

  const close = async (id: number) => {
    try { await api.post(`/super-admin/ai/reports/${id}/resolve`) }
    catch { toast.error("Couldn't save it") }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <AdminHero icon={Flag} title="Reports" subtitle="What students reported in the college feed and in AI answers" />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">College feed</h2>
        <p className="text-sm text-muted-foreground">
          College admins see the reports of their own college. Reports about a college admin come only to you.
        </p>
        <Reports page />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">AI answers</h2>
        {loading && <Skeleton className="h-32 rounded-xl" />}
        {data?.length === 0 && (
          <p className="rounded-xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">No AI answer is reported.</p>
        )}
        {!!data?.length && (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {data.map(r => (
              <li key={r.id} className="space-y-2 px-4 py-3">
                <p className="text-xs text-muted-foreground">
                  {[r.place, r.ref, `by ${r.student}`, timeAgo(r.created_at)].filter(Boolean).join(" · ")}
                </p>
                <p className="text-sm font-medium text-warning">{r.reason}</p>
                <p className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words text-sm text-foreground">{r.text}</p>
                <Button size="sm" variant="outline" onClick={() => close(r.id)}>Done</Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
