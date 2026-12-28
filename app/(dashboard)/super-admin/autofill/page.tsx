"use client"

import { useEffect, useState } from "react"
import { Check, ExternalLink, Loader2, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { fetchAutofillReports, resolveAutofillReports, type ReportedSite } from "@/lib/autofill"

const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`

export default function AutofillReportsPage() {
  const [tab, setTab] = useState<"open" | "resolved">("open")
  const [sites, setSites] = useState<ReportedSite[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState("")

  useEffect(() => {
    let current = true
    setSites(null)
    setFailed(false)
    fetchAutofillReports(tab === "resolved")
      .then((s) => { if (current) setSites(s) })
      .catch(() => { if (current) setFailed(true) })
    return () => { current = false }
  }, [tab])

  const move = async (host: string) => {
    setSaving(host)
    try {
      await resolveAutofillReports(host, tab === "open")
      setSites((s) => s?.filter((x) => x.host !== host) ?? null)
      toast.success(tab === "open" ? `${host} marked as fixed` : `${host} reopened`)
    } catch {
      toast.error("Could not update this site")
    } finally {
      setSaving("")
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-serif text-foreground">Autofill Reports</h1>
        <p className="text-muted-foreground mt-1">
          Job forms the browser extension didn&apos;t fill, reported by students. Most reported sites first. Reports never contain answers.
        </p>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as "open" | "resolved")}>
        <TabsList>
          <TabsTrigger value="open">To fix</TabsTrigger>
          <TabsTrigger value="resolved">Fixed</TabsTrigger>
        </TabsList>
      </Tabs>

      {failed ? (
        <GlassCard><p className="text-sm text-muted-foreground">Could not load the reports. Refresh the page to try again.</p></GlassCard>
      ) : !sites ? (
        <GlassCard><p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading reports…</p></GlassCard>
      ) : sites.length === 0 ? (
        <GlassCard><p className="text-sm text-muted-foreground">{tab === "open" ? "No reports to look at." : "Nothing marked as fixed yet."}</p></GlassCard>
      ) : sites.map((s) => (
        <GlassCard key={s.host}>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-foreground break-all">{s.host}</h2>
                {s.ats_name && <Badge variant="outline">{s.ats_name}</Badge>}
              </div>
              <p className="text-sm text-muted-foreground">
                {plural(s.reports, "report")} from {plural(s.students, "student")} · last on {day(s.last_at)}
              </p>
            </div>
            <Button size="sm" variant="outline" disabled={saving === s.host} onClick={() => move(s.host)}>
              {saving === s.host ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                : tab === "open" ? <Check className="h-4 w-4 mr-1.5" /> : <RotateCcw className="h-4 w-4 mr-1.5" />}
              {tab === "open" ? "Mark as fixed" : "Reopen"}
            </Button>
          </div>

          <h3 className="mt-4 text-sm font-medium text-foreground">Questions left empty</h3>
          {s.questions.length === 0 ? (
            <p className="text-sm text-muted-foreground">None found: the extension may not have seen the form at all.</p>
          ) : (
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {s.questions.map((q) => (
                <li key={`${q.kind}:${q.label}`} className="rounded-md border border-border px-2 py-1 text-xs text-foreground break-words max-w-full">
                  {q.label || "(no readable label)"} <span className="text-muted-foreground">{q.kind}{q.count > 1 ? ` · ${q.count}×` : ""}</span>
                </li>
              ))}
            </ul>
          )}

          <h3 className="mt-4 text-sm font-medium text-foreground">Pages</h3>
          <ul className="mt-1.5 space-y-1">
            {s.pages.map((p) => (
              <li key={p.id} className="text-xs text-muted-foreground">
                <a href={p.page_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline break-all">
                  {p.page_url}<ExternalLink className="inline h-3 w-3 ml-1" aria-label="opens in a new tab" />
                </a>{" "}
                · {p.filled} filled · {p.ext_version ? `v${p.ext_version} · ` : ""}{day(p.created_at)}
              </li>
            ))}
          </ul>
        </GlassCard>
      ))}
    </div>
  )
}
