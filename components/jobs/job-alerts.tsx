"use client"

// Job alerts in the jobs-page sidebar: save the current filters as an alert (new
// matching jobs are pushed to the student's phone by the CareerEzi app — backend
// app/services/job_alerts.py, checked hourly from 8 AM to 10 PM), and manage the saved ones.

import { useEffect, useState } from "react"
import { BellPlus, BellRing, BellOff, Loader2, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { apiError } from "@/lib/career-profile"
import { createAlert, deleteAlert, fetchAlerts, updateAlert, type AlertFilters, type JobAlert } from "@/lib/jobs"
import { cn } from "@/lib/utils"
import type { JobFilterState } from "./job-filters"

function toAlert(f: JobFilterState): AlertFilters {
  return { q: f.q, categories: f.categories, exp: f.exp, types: f.types, mode: f.mode, cities: f.cities }
}
const hasCriteria = (a: AlertFilters) =>
  !!(a.q || a.categories.length || a.exp !== "any" || a.types.length || a.mode !== "any" || a.cities.length)

export function JobAlertsPanel({ filters, onApply }: {
  filters: JobFilterState
  /** Show an alert's jobs: replace the page filters with the alert's. */
  onApply: (f: AlertFilters) => void
}) {
  const [alerts, setAlerts] = useState<JobAlert[] | null>(null)
  const [max, setMax] = useState(5)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetchAlerts().then((r) => { setAlerts(r.alerts); setMax(r.max) }).catch(() => setAlerts([]))
  }, [])

  const current = toAlert(filters)
  const canSave = hasCriteria(current) && (alerts?.length ?? 0) < max

  const save = async () => {
    setBusy(true)
    try {
      const a = await createAlert(current)
      setAlerts((p) => [a, ...(p ?? [])])
      toast.success(`Alert saved: ${a.name}`, { description: "New matching jobs are sent to the CareerEzi app on your phone." })
    } catch (err) {
      toast.error(apiError(err, "Couldn't save the alert"))
    } finally {
      setBusy(false)
    }
  }

  const toggle = async (a: JobAlert) => {
    try {
      const u = await updateAlert(a.id, { is_active: !a.is_active })
      setAlerts((p) => p?.map((x) => (x.id === a.id ? u : x)) ?? p)
    } catch { toast.error("Couldn't update the alert") }
  }
  const remove = async (a: JobAlert) => {
    try {
      await deleteAlert(a.id)
      setAlerts((p) => p?.filter((x) => x.id !== a.id) ?? p)
    } catch { toast.error("Couldn't delete the alert") }
  }

  return (
    <div className="mt-6 pt-5 border-t border-border space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-foreground flex items-center gap-1.5"><BellRing className="h-4 w-4 text-warning" /> Job alerts</span>
        {alerts && <span className="text-[11px] text-muted-foreground tabular-nums">{alerts.length}/{max}</span>}
      </div>
      <Button size="sm" variant="outline" className="w-full h-auto min-h-8 py-1.5 gap-1.5 whitespace-normal text-center leading-snug" disabled={!canSave || busy} onClick={save}
        title={hasCriteria(current) ? undefined : "Pick a domain, experience, city or search first"}>
        {busy ? <Loader2 className="h-4 w-4 flex-shrink-0 animate-spin" /> : <BellPlus className="h-4 w-4 flex-shrink-0" />}
        Save filters as alert
      </Button>
      <p className="text-[11px] text-soft-foreground">
        {hasCriteria(current) ? "Saves your current filters. New matches are pushed to the CareerEzi app on your phone."
          : "Choose filters above, then save them as an alert."}
      </p>
      {alerts?.map((a) => (
        <div key={a.id} className={cn("rounded-lg border border-border p-2.5 space-y-1", !a.is_active && "opacity-60")}>
          <button onClick={() => onApply(a.filters)} className="text-left text-sm font-medium text-foreground hover:text-primary w-full" title="Show these jobs">
            {a.name}
          </button>
          <div className="flex items-center gap-2 text-[11px] text-soft-foreground">
            <span className="flex-1">
              {a.total_matches ? `${a.total_matches} job${a.total_matches === 1 ? "" : "s"} sent` : "No matches yet"}
              {!a.is_active && " · paused"}
            </span>
            <button onClick={() => toggle(a)} title={a.is_active ? "Pause" : "Resume"} className="hover:text-foreground">
              {a.is_active ? <BellOff className="h-3.5 w-3.5" /> : <BellRing className="h-3.5 w-3.5" />}
            </button>
            <button onClick={() => remove(a)} title="Delete" className="hover:text-danger"><Trash2 className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      ))}
    </div>
  )
}
