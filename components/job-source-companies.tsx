"use client"

// Super admin → Jobs → Company careers pages. Each row is a company whose own
// applicant-tracking-system job board (Greenhouse, Lever, Ashby, Workable,
// SmartRecruiters) is read directly by the aggregator — the freshest source and
// the employer's real apply link. Paste the company's job-list link to add one;
// "Check" previews how many India/remote fresher jobs it would add.

import { useEffect, useState } from "react"
import { Building2, CheckCircle2, ExternalLink, Loader2, Plus, Search, Trash2, XCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import api from "@/lib/api"

interface Company {
  id: number; name: string; ats: string; slug: string; careers_url: string; is_active: boolean
  last_fetched_at: string | null; last_status: string | null; last_total: number | null
  last_kept: number | null; last_error: string | null; live_jobs: number
}
interface Preview { ats: string; slug: string; name: string; total: number; kept: number; sample: { title: string; location: string | null }[] }

const ATS_LABEL: Record<string, string> = {
  greenhouse: "Greenhouse", lever: "Lever", ashby: "Ashby", workable: "Workable", smartrecruiters: "SmartRecruiters",
  workday: "Workday", amazon: "amazon.jobs", keka: "Keka", zoho: "Zoho Recruit",
}

export function JobSourceCompanies() {
  const [rows, setRows] = useState<Company[] | null>(null)
  const [url, setUrl] = useState("")
  const [name, setName] = useState("")
  const [preview, setPreview] = useState<Preview | null>(null)
  const [busy, setBusy] = useState<"check" | "add" | null>(null)
  const [filter, setFilter] = useState("")

  const load = () => api.get("/super-admin/jobs/companies")
    .then((r) => setRows(r.data.companies))
    .catch(() => toast.error("Couldn't load careers pages"))
  useEffect(() => { load() }, [])

  const submit = async (previewOnly: boolean) => {
    if (!url.trim()) return
    setBusy(previewOnly ? "check" : "add")
    try {
      const r = await api.post("/super-admin/jobs/companies", { url: url.trim(), name: name.trim() || undefined, preview: previewOnly })
      setPreview(r.data.preview)
      if (!previewOnly) {
        toast.success(`Added ${r.data.company.name} — ${r.data.preview.kept} matching jobs will appear after the next refresh`)
        setUrl(""); setName(""); setPreview(null)
        load()
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Couldn't read that careers page")
    } finally {
      setBusy(null)
    }
  }

  const toggle = async (c: Company) => {
    try {
      await api.patch(`/super-admin/jobs/companies/${c.id}`, { is_active: !c.is_active })
      setRows((p) => p?.map((x) => (x.id === c.id ? { ...x, is_active: !c.is_active, live_jobs: c.is_active ? 0 : x.live_jobs } : x)) ?? p)
    } catch { toast.error("Couldn't update") }
  }

  const remove = async (c: Company) => {
    if (!confirm(`Stop reading ${c.name}'s careers page? Its jobs are hidden now.`)) return
    try {
      await api.delete(`/super-admin/jobs/companies/${c.id}`)
      setRows((p) => p?.filter((x) => x.id !== c.id) ?? p)
    } catch { toast.error("Couldn't remove") }
  }

  const shown = (rows ?? []).filter((c) => !filter || `${c.name} ${ATS_LABEL[c.ats] ?? c.ats}`.toLowerCase().includes(filter.trim().toLowerCase()))
  const live = (rows ?? []).reduce((n, c) => n + (c.is_active ? c.live_jobs : 0), 0)

  return (
    <div className="space-y-3">
      <div>
        <div className="text-xs font-medium text-foreground flex items-center gap-1.5">
          <Building2 className="h-3.5 w-3.5" /> Company careers pages
          {rows && <span className="text-muted-foreground font-normal">· {rows.filter((c) => c.is_active).length} active · {live} live jobs</span>}
        </div>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          Read straight from each company&apos;s hiring system — newest postings, real apply links, no API key.
          Paste the link of a company&apos;s job list (Greenhouse, Lever, Ashby, Workable, SmartRecruiters, Workday, Keka or Zoho Recruit — e.g. company.keka.com/careers).
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <Input value={url} onChange={(e) => { setUrl(e.target.value); setPreview(null) }}
          placeholder="https://jobs.lever.co/company or https://company.wd3.myworkdayjobs.com/Careers" className="bg-secondary/50 flex-1" />
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Company name (optional)"
          className="bg-secondary/50 sm:w-48" />
        <Button variant="outline" size="sm" className="h-9" disabled={!url.trim() || !!busy} onClick={() => submit(true)}>
          {busy === "check" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Check"}
        </Button>
        <Button size="sm" className="h-9 gap-1" disabled={!url.trim() || !!busy} onClick={() => submit(false)}>
          {busy === "add" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add
        </Button>
      </div>

      {preview && (
        <div className="rounded-xl border border-border bg-secondary/30 p-3 text-xs space-y-1">
          <div className="text-foreground">
            <span className="font-medium">{preview.name}</span> on {ATS_LABEL[preview.ats]} · {preview.total} jobs on the board ·{" "}
            <span className={preview.kept ? "text-success" : "text-warning"}>{preview.kept} India/remote fresher jobs right now</span>
          </div>
          {preview.sample.map((s, i) => <div key={i} className="text-muted-foreground">• {s.title}{s.location ? ` — ${s.location}` : ""}</div>)}
          {!preview.kept && <div className="text-muted-foreground">Nothing matches today; it&apos;s still worth adding if they hire freshers in India now and then.</div>}
        </div>
      )}

      {rows === null ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading…</div>
      ) : (
        <>
          {rows.length > 8 && (
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter by company or hiring system, e.g. Keka"
                className="h-8 pl-8 text-xs bg-secondary/50" />
            </div>
          )}
          <div className="max-h-80 overflow-y-auto rounded-xl border border-border divide-y divide-border">
            {shown.map((c) => (
              <div key={c.id} className={cn("flex items-center gap-3 px-3 py-2", !c.is_active && "opacity-50")}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-sm text-foreground">
                    {c.last_status === "error"
                      ? <XCircle className="h-3.5 w-3.5 text-danger flex-shrink-0" />
                      : c.last_status === "ok" ? <CheckCircle2 className="h-3.5 w-3.5 text-success flex-shrink-0" /> : null}
                    <span className="truncate">{c.name}</span>
                    <a href={c.careers_url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary">
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {ATS_LABEL[c.ats] ?? c.ats} · {c.live_jobs} live
                    {c.last_total != null && ` · ${c.last_kept ?? 0} of ${c.last_total} matched last run`}
                    {c.last_error && <span className="text-danger"> · {c.last_error}</span>}
                    {!c.last_fetched_at && " · not read yet"}
                  </div>
                </div>
                <Switch checked={c.is_active} onCheckedChange={() => toggle(c)} />
                <Button size="sm" variant="ghost" className="h-7 w-7 p-0 hover:text-danger" onClick={() => remove(c)} title="Remove">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
            {shown.length === 0 && <div className="px-3 py-4 text-xs text-muted-foreground text-center">No careers pages yet.</div>}
          </div>
        </>
      )}
    </div>
  )
}
