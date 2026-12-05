"use client"

// "My applications" — the student's job application tracker. Rows are created by
// Apply on /jobs (CareerEzi + aggregated jobs) or added by hand for jobs applied
// to elsewhere. The student owns the status; admins only read it. Every status
// change is kept as history (the timeline under each row); applications made on
// CareerEzi can't be deleted after the undo window — they get "Withdrawn".
// An Apply click only means the employer page was opened: unconfirmed rows ask
// "Did you apply?" inline, and an employer email (via the student's Gmail filter)
// confirms them automatically ("Verified by email").

import { useEffect, useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  Briefcase, Building2, CalendarClock, ExternalLink, HelpCircle, Loader2, MailCheck, MapPin, NotebookPen, Plus, Trash2,
} from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ConfirmButtons, answerToast } from "@/components/jobs/apply-check"
import { GmailForwardingCard } from "@/components/jobs/job-email"
import { apiError } from "@/lib/career-profile"
import {
  APPLICATION_STATUSES, addApplication, deleteApplication, statusMeta, updateApplication,
  type ApplicationStatus, type JobApplication, type MyApplications,
} from "@/lib/jobs"
import { cn } from "@/lib/utils"

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""

function recount(apps: JobApplication[]): Pick<MyApplications, "counts" | "active" | "unconfirmed" | "to_confirm"> {
  const counts = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s.value, 0])) as MyApplications["counts"]
  apps.forEach((a) => { counts[a.status] += 1 })
  return {
    counts, active: counts.applied + counts.assessment + counts.interview,
    unconfirmed: apps.filter((a) => !a.confirmed && a.status === "applied").length,
    to_confirm: apps.filter((a) => a.needs_confirmation).length,
  }
}

// ─── Manual add ──────────────────────────────────────────────────────────────
const addSchema = z.object({
  title: z.string().trim().min(1, "Job title is required"),
  company: z.string().trim().min(1, "Company is required"),
  location: z.string().optional(),
  apply_url: z.string().trim().url("Enter a full link (https://…)").or(z.literal("")).optional(),
  status: z.enum(["applied", "assessment", "interview", "offer", "rejected", "withdrawn"]),
  applied_at: z.string().optional(),
  next_step_at: z.string().optional(),
  notes: z.string().max(2000).optional(),
})
type AddForm = z.infer<typeof addSchema>

function AddApplicationDialog({ open, onClose, onAdded }: {
  open: boolean; onClose: () => void; onAdded: (a: JobApplication) => void
}) {
  const [saving, setSaving] = useState(false)
  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<AddForm>({
    resolver: zodResolver(addSchema),
    defaultValues: { status: "applied" },
  })
  useEffect(() => {
    if (open) reset({ title: "", company: "", location: "", apply_url: "", status: "applied",
                      applied_at: new Date().toISOString().slice(0, 10), next_step_at: "", notes: "" })
  }, [open, reset])

  const submit = async (d: AddForm) => {
    setSaving(true)
    try {
      const a = await addApplication({
        ...d, apply_url: d.apply_url || undefined,
        applied_at: d.applied_at || null, next_step_at: d.next_step_at || null,
      })
      onAdded(a)
      toast.success("Added to your applications")
      onClose()
    } catch (err) {
      toast.error(apiError(err, "Couldn't add it"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Track an application</DialogTitle></DialogHeader>
        <p className="text-xs text-muted-foreground -mt-2">For jobs you applied to outside CareerEzi — company sites, LinkedIn, referrals.</p>
        <form onSubmit={handleSubmit(submit)} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Job title</Label>
              <Input placeholder="Software Engineer Intern" {...register("title")} />
              {errors.title && <p className="text-xs text-danger">{errors.title.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Company</Label>
              <Input placeholder="Acme Corp" {...register("company")} />
              {errors.company && <p className="text-xs text-danger">{errors.company.message}</p>}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={watch("status")} onValueChange={(v) => setValue("status", v as ApplicationStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {APPLICATION_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Location <span className="text-xs text-muted-foreground">(optional)</span></Label>
              <Input placeholder="Bengaluru / Remote" {...register("location")} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Job link <span className="text-xs text-muted-foreground">(optional)</span></Label>
            <Input placeholder="https://…" {...register("apply_url")} />
            {errors.apply_url && <p className="text-xs text-danger">{errors.apply_url.message}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Applied on</Label>
              <Input type="date" {...register("applied_at")} />
            </div>
            <div className="space-y-1.5">
              <Label>Next step <span className="text-xs text-muted-foreground">(optional)</span></Label>
              <Input type="date" {...register("next_step_at")} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Notes <span className="text-xs text-muted-foreground">(optional)</span></Label>
            <Textarea rows={3} placeholder="Referred by…, OA link, recruiter name" className="resize-none" {...register("notes")} />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />} Add
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Status history ──────────────────────────────────────────────────────────
export function StatusTimeline({ history, className }: { history?: JobApplication["history"]; className?: string }) {
  if (!history || history.length < 2) return null
  return (
    <ol className={cn("mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-soft-foreground", className)}>
      {history.map((h, i) => (
        <li key={i} className="flex items-center gap-1.5">
          {i > 0 && <span aria-hidden className="text-muted-foreground/50">→</span>}
          <span className={cn(i === history.length - 1 && "text-foreground font-medium")}>{h.label}</span>
          <span className="tabular-nums">{new Date(h.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
        </li>
      ))}
    </ol>
  )
}

// ─── One row ─────────────────────────────────────────────────────────────────
function ApplicationRow({ app, onSaved, onDeleted }: {
  app: JobApplication; onSaved: (a: JobApplication) => void; onDeleted: (id: number) => void
}) {
  // Follows the data: an employer email arriving later confirms the row and the question goes away.
  const [answered, setAnswered] = useState(false)
  const asking = app.needs_confirmation && !app.confirmed && !answered
  const [notesOpen, setNotesOpen] = useState(false)
  const [notes, setNotes] = useState(app.notes ?? "")
  const [busy, setBusy] = useState(false)
  const meta = statusMeta(app.status)
  const nextDays = app.next_step_at ? Math.ceil((new Date(app.next_step_at).getTime() - Date.now()) / 86400000) : null

  const save = async (patch: Parameters<typeof updateApplication>[1], ok?: string) => {
    setBusy(true)
    try {
      onSaved(await updateApplication(app.id, patch))
      if (ok) toast.success(ok)
    } catch (err) {
      toast.error(apiError(err, "Couldn't save"))
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!confirm(`Remove "${app.title}" from your applications?`)) return
    setBusy(true)
    try {
      await deleteApplication(app.id)
      onDeleted(app.id)
    } catch (err) {
      toast.error(apiError(err, "Couldn't remove it"))
      setBusy(false)
    }
  }

  return (
    <GlassCard className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-start gap-3">
        <div className="p-2.5 rounded-xl bg-primary/10 flex-shrink-0 self-start">
          <Building2 className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-foreground leading-snug">{app.title}</h3>
            <Badge variant="outline" className={cn("text-xs border", meta.chip)}>{meta.label}</Badge>
            {app.job_open === false && (
              <Badge variant="outline" className="chip chip-neutral text-xs">Listing closed</Badge>
            )}
            {app.confirmed_by === "email" && (
              <Badge variant="outline" className="chip chip-success text-xs gap-1" title="The employer's email confirmed this application">
                <MailCheck className="h-3 w-3" /> Verified by email
              </Badge>
            )}
            {!app.confirmed && app.status === "applied" && (
              <Badge variant="outline" className="chip chip-neutral text-xs gap-1" title="You opened the application page — did you submit it?">
                <HelpCircle className="h-3 w-3" /> Not confirmed
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-x-3 gap-y-1 mt-1 flex-wrap text-xs text-soft-foreground">
            <span className="flex items-center gap-1"><Building2 className="h-3 w-3" />{app.company}</span>
            {app.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{app.location}</span>}
            <span>{app.source === "manual" ? "Added by you" : `via ${app.source_label ?? "CareerEzi"}`}</span>
            <span>{app.confirmed ? "Applied" : "Opened"} {fmtDate(app.applied_at)}</span>
            {app.match_percent != null && <span>{app.match_percent}% resume match</span>}
          </div>
          {app.next_step_at && (
            <div className={cn("mt-1.5 text-xs flex items-center gap-1",
              nextDays !== null && nextDays >= 0 && nextDays <= 2 ? "text-warning font-medium" : "text-soft-foreground")}>
              <CalendarClock className="h-3.5 w-3.5" />
              Next step {fmtDate(app.next_step_at)}
              {nextDays !== null && nextDays >= 0 && (nextDays === 0 ? " · today" : ` · in ${nextDays}d`)}
            </div>
          )}
          <StatusTimeline history={app.history} />
          {app.notes && !notesOpen && (
            <p className="mt-1.5 text-xs text-soft-foreground whitespace-pre-line line-clamp-3">{app.notes}</p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
          <Select value={app.status} onValueChange={(v) => save({ status: v as ApplicationStatus },
            v === "offer" ? "Congratulations! 🎉 Remember to report the offer to your placement cell." : undefined)}
            disabled={busy}>
            <SelectTrigger className="h-8 w-[140px] text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {APPLICATION_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Input type="date" className="h-8 w-[140px] text-xs" title="Next step (interview, test…)"
            value={app.next_step_at ?? ""} disabled={busy}
            onChange={(e) => save({ next_step_at: e.target.value || null })} />
          <Button size="sm" variant="outline" className="h-8" title="Notes" onClick={() => setNotesOpen((v) => !v)}>
            <NotebookPen className="h-3.5 w-3.5" />
          </Button>
          {app.apply_url && (
            <Button size="sm" variant="outline" className="h-8" asChild title="Open job link">
              <a href={app.apply_url} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-3.5 w-3.5" /></a>
            </Button>
          )}
          {app.can_delete && (
            <Button size="sm" variant="outline" className="h-8 hover:border-danger/40 hover:text-danger" title="Remove"
              onClick={remove} disabled={busy}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
      {asking && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 flex flex-col lg:flex-row lg:items-center gap-3">
          <p className="text-sm text-foreground flex-1">Did you submit your application to {app.company}?</p>
          <ConfirmButtons appId={app.id} size="sm" compact onDone={(a, r) => {
            answerToast(a, app.company)
            setAnswered(true)
            if (r.removed) onDeleted(app.id)
            else if (r.application) onSaved(r.application)
          }} />
        </div>
      )}
      {notesOpen && (
        <div className="space-y-2">
          <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="resize-none text-sm"
            placeholder="Recruiter name, OA link, what they asked in the interview…" />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => { setNotes(app.notes ?? ""); setNotesOpen(false) }}>Cancel</Button>
            <Button size="sm" disabled={busy} onClick={async () => { await save({ notes }); setNotesOpen(false) }}>Save notes</Button>
          </div>
        </div>
      )}
    </GlassCard>
  )
}

// ─── Tracker ─────────────────────────────────────────────────────────────────
export function ApplicationTracker({ data, setData }: {
  data: MyApplications | null
  setData: (d: MyApplications) => void
}) {
  const [filter, setFilter] = useState<"all" | "active" | ApplicationStatus>("all")
  const [adding, setAdding] = useState(false)

  const apps = useMemo(() => data?.applications ?? [], [data])
  const shown = apps.filter((a) =>
    filter === "all" ? true
      : filter === "active" ? ["applied", "assessment", "interview"].includes(a.status)
      : a.status === filter)

  const commit = (next: JobApplication[]) => setData({ applications: next, ...recount(next) })
  const saved = (a: JobApplication) => commit(apps.map((x) => (x.id === a.id ? { ...x, ...a } : x)))
  const deleted = (id: number) => commit(apps.filter((x) => x.id !== id))
  const added = (a: JobApplication) => commit([a, ...apps])

  const upcoming = apps
    .filter((a) => a.next_step_at && ["applied", "assessment", "interview"].includes(a.status)
      && new Date(a.next_step_at).getTime() >= Date.now() - 86400000)
    .sort((a, b) => (a.next_step_at! < b.next_step_at! ? -1 : 1))[0]

  if (data === null) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <GlassCard key={i} className="flex items-center gap-4">
            <Skeleton className="h-10 w-10 rounded-xl" />
            <div className="flex-1 space-y-2"><Skeleton className="h-4 w-48" /><Skeleton className="h-3 w-32" /></div>
          </GlassCard>
        ))}
      </div>
    )
  }

  const chips: { key: typeof filter; label: string; n: number }[] = [
    { key: "all", label: "All", n: apps.length },
    { key: "active", label: "In progress", n: data.active },
    ...APPLICATION_STATUSES.map((s) => ({ key: s.value as typeof filter, label: s.label, n: data.counts[s.value] ?? 0 })),
  ]

  return (
    <div className="space-y-5">
      <GmailForwardingCard compact />
      <GlassCard className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-foreground">
              {apps.length} application{apps.length === 1 ? "" : "s"} · {data.active} in progress · {data.counts.offer ?? 0} offer{data.counts.offer === 1 ? "" : "s"}
            </p>
            <p className="text-xs text-soft-foreground">
              {upcoming
                ? <>Next up: <span className="text-foreground">{upcoming.company}</span> — {statusMeta(upcoming.status).label.toLowerCase()} on {fmtDate(upcoming.next_step_at)}</>
                : "Applying on CareerEzi adds jobs here automatically. Update the status as you hear back."}
            </p>
            {(data.to_confirm ?? 0) > 0 && (
              <p className="text-xs text-primary mt-1">
                {data.to_confirm} job{data.to_confirm === 1 ? "" : "s"} you opened {data.to_confirm === 1 ? "needs" : "need"} an answer: did you apply?
              </p>
            )}
          </div>
          <Button size="sm" variant="outline" onClick={() => setAdding(true)} className="gap-1.5 flex-shrink-0">
            <Plus className="h-4 w-4" /> Add one applied elsewhere
          </Button>
        </div>
        <div className="flex gap-2 flex-wrap">
          {chips.filter((c) => c.key === "all" || c.key === "active" || c.n > 0).map((c) => (
            <button key={c.key} onClick={() => setFilter(c.key)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all",
                filter === c.key ? "bg-primary/20 border-primary/40 text-primary"
                                 : "bg-secondary/30 border-border text-muted-foreground hover:text-foreground",
              )}>
              {c.label} <span className="tabular-nums opacity-70">{c.n}</span>
            </button>
          ))}
        </div>
      </GlassCard>

      {shown.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Briefcase className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="text-lg font-medium text-foreground">{apps.length ? "Nothing in this filter" : "No applications yet"}</p>
          <p className="text-sm text-muted-foreground mt-1">
            {apps.length ? "Try another status." : "Click Apply on any job and it will be tracked here."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {shown.map((a) => <ApplicationRow key={a.id} app={a} onSaved={saved} onDeleted={deleted} />)}
        </div>
      )}

      <AddApplicationDialog open={adding} onClose={() => setAdding(false)} onAdded={added} />
    </div>
  )
}
