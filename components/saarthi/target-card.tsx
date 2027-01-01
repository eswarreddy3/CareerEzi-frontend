"use client"

/**
 * Target planning — "what are you preparing for, and when?"
 *
 * With a target set, Saarthi plans backwards from the date: the plan's first
 * items come from the company's rounds, paced to the days left. Everything on
 * this card is computed by rules (services/ai/coach/targets.py). Setting or
 * changing a target rebuilds the plan without an AI call, so it is free and
 * never uses a Rebuild.
 */

import { useEffect, useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  BriefcaseBusiness, Building2, CalendarDays, Crosshair, ExternalLink, GraduationCap, Loader2, Pencil, X,
} from "lucide-react"
import { toast } from "sonner"

import { GlassCard } from "@/components/glass-card"
import { GoalPicker } from "@/components/saarthi/goal-picker"
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  clearTarget, fetchTargetOptions, PATH_MINUTES, setTarget,
  type PlanTarget, type StudyPlan, type TargetChoice, type TargetOptions, type TargetPhase,
} from "@/lib/ai"
import { usePlanStore } from "@/store/planStore"
import { cn } from "@/lib/utils"

const PHASE_CHIP: Record<TargetPhase, string> = {
  build: "chip-primary",
  sharpen: "chip-warning",
  final: "chip-streak",
  today: "chip-success",
  passed: "chip-neutral",
}

const PHASE_NAME: Record<TargetPhase, string> = {
  build: "Building up",
  sharpen: "Sharpening",
  final: "Final week",
  today: "Today",
  passed: "Passed",
}

/** The same phases for a role or skill: there is no test to sharpen for. */
const GOAL_PHASE_NAME: Record<TargetPhase, string> = {
  build: "Learning",
  sharpen: "Going further",
  final: "Last week",
  today: "Goal day",
  passed: "Ended",
}

const KIND_ICON = { drive: Building2, company: Building2, role: BriefcaseBusiness, skill: GraduationCap }

function formatDate(iso?: string) {
  if (!iso) return ""
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "short", day: "numeric", month: "short",
  })
}

function errorMessage(e: any, fallback: string) {
  return e?.response?.data?.message ?? fallback
}

export function TargetCard({
  target, onPlan,
}: {
  target: PlanTarget | null | undefined
  onPlan: (plan: StudyPlan) => void
}) {
  const [open, setOpen] = useState(false)
  const [removing, setRemoving] = useState(false)

  async function remove() {
    setRemoving(true)
    try {
      onPlan(await clearTarget())
      toast.success("Target removed — your plan is back to general prep")
    } catch (e) {
      toast.error(errorMessage(e, "Could not remove the target"))
    } finally { setRemoving(false) }
  }

  // ── No target yet ────────────────────────────────────────────────────────
  if (!target) {
    return (
      <>
        <GlassCard className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
            <Crosshair className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">What is your goal?</h2>
            <p className="text-sm text-soft-foreground">
              A campus drive, a company, a job role or a skill. Saarthi gives you one topic
              to study each day until you get there.
            </p>
          </div>
          <Button onClick={() => setOpen(true)}>Set a goal</Button>
        </GlassCard>
        <TargetDialog open={open} onClose={() => setOpen(false)} onPlan={onPlan} />
      </>
    )
  }

  // ── Target gone or date passed ───────────────────────────────────────────
  if (target.missing || target.phase === "passed") {
    return (
      <>
        <GlassCard className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border bg-secondary text-muted-foreground">
            <Crosshair className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">{target.name ?? "Your target"}</h2>
            <p className="text-sm text-soft-foreground">{target.phase_label}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={remove} disabled={removing}>
              {removing && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}Clear
            </Button>
            <Button onClick={() => setOpen(true)}>Pick next target</Button>
          </div>
        </GlassCard>
        <TargetDialog open={open} onClose={() => setOpen(false)} onPlan={onPlan} />
      </>
    )
  }

  // ── Active target ────────────────────────────────────────────────────────
  const days = target.days_left ?? 0
  const rounds = target.rounds ?? []
  const learning = target.kind === "role" || target.kind === "skill"
  const KindIcon = KIND_ICON[target.kind]

  return (
    <>
      <GlassCard className="p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start">
          {/* Countdown */}
          <div className="flex shrink-0 items-center gap-4 md:w-56 md:flex-col md:items-start">
            <div>
              <div className="font-mono text-4xl font-bold tabular-nums leading-none">
                {days === 0 ? "Today" : days}
              </div>
              {days > 0 && (
                <div className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">
                  day{days === 1 ? "" : "s"} to go
                </div>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-semibold">
                <KindIcon className="h-4 w-4 shrink-0 text-primary" />
                <span className="truncate">{target.name}</span>
              </div>
              {target.role && <div className="truncate text-xs text-soft-foreground">{target.role}</div>}
              <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                <CalendarDays className="h-3 w-3" />{formatDate(target.date)}
              </div>
            </div>
          </div>

          {/* Rounds */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={cn("chip", PHASE_CHIP[target.phase])}>{(learning ? GOAL_PHASE_NAME : PHASE_NAME)[target.phase]}</span>
              {target.readiness != null && (
                <span className="text-xs text-muted-foreground">
                  {learning ? "Learned so far" : `Ready for ${target.name}`}:{" "}
                  <span className="font-mono font-semibold tabular-nums text-foreground">{target.readiness}</span>/100
                </span>
              )}
            </div>
            <p className="mt-1.5 text-sm text-soft-foreground">{target.phase_label}</p>

            <div className={cn("mt-3 grid gap-x-6 gap-y-2.5", rounds.length > 4 && "sm:grid-cols-2")}>
              {rounds.map((r) => (
                <div key={r.key}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium">{r.label}</span>
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                      {r.readiness == null ? "—" : `${r.readiness}%`}
                    </span>
                  </div>
                  {r.readiness != null && (
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-border">
                      <motion.div
                        className={cn("h-full rounded-full",
                          r.readiness >= 70 ? "bg-success" : r.readiness >= 40 ? "bg-primary" : "bg-warning")}
                        initial={{ width: 0 }}
                        animate={{ width: `${r.readiness}%` }}
                        transition={{ duration: 0.7, ease: "easeOut" }}
                      />
                    </div>
                  )}
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{r.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          {target.company_slug && target.company_prep_open !== false && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/company-prep/${target.company_slug}`}>
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" />{target.name} questions & tips
              </Link>
            </Button>
          )}
          {target.drive_id && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/placements/${target.drive_id}`}>
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" />Drive details
              </Link>
            </Button>
          )}
          <div className="ml-auto flex gap-1">
            <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
              <Pencil className="mr-1.5 h-3.5 w-3.5" />Change
            </Button>
            <Button variant="ghost" size="sm" onClick={remove} disabled={removing}>
              {removing ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        : <X className="mr-1.5 h-3.5 w-3.5" />}
              Remove
            </Button>
          </div>
        </div>
      </GlassCard>
      <TargetDialog open={open} onClose={() => setOpen(false)} onPlan={onPlan} />
    </>
  )
}

// ── Picker ──────────────────────────────────────────────────────────────────

type TabKey = "drive" | "company" | "role" | "skill"

const companySchema = z.object({
  slug: z.string().min(1, "Pick a company"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the date of the test or drive"),
  role: z.string().max(80, "Keep the role under 80 characters").optional(),
})
type CompanyForm = z.infer<typeof companySchema>

function tomorrowISO() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toLocaleDateString("en-CA")      // YYYY-MM-DD in local time
}

function TargetDialog({
  open, onClose, onPlan,
}: {
  open: boolean
  onClose: () => void
  onPlan: (plan: StudyPlan) => void
}) {
  const [options, setOptions] = useState<TargetOptions | null>(null)
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState<TabKey>("drive")
  // What the student picks here, else what they study now
  const current = usePlanStore((s) => s.plan?.path_today?.daily_minutes)
  const currentKind = usePlanStore((s) => s.plan?.target?.kind)
  const [picked, setMinutes] = useState<number | null>(null)
  const minutes = picked ?? current ?? 45

  const form = useForm<CompanyForm>({
    resolver: zodResolver(companySchema),
    defaultValues: { slug: "", date: "", role: "" },
  })

  useEffect(() => {
    if (!open || options) return
    fetchTargetOptions()
      .then((o) => {
        setOptions(o)
        setTab(currentKind && (currentKind !== "drive" || o.drives.length) ? currentKind : o.drives.length ? "drive" : "role")
      })
      .catch(() => toast.error("Could not load your options"))
  }, [open, options, currentKind])

  async function choose(choice: TargetChoice) {
    setSaving(true)
    try {
      onPlan(await setTarget({ ...choice, minutes }))
      toast.success("Your daily path is ready")
      onClose()
    } catch (e) {
      toast.error(errorMessage(e, "Could not set that target"))
    } finally { setSaving(false) }
  }

  const submitCompany = form.handleSubmit((v) =>
    choose({ kind: "company", slug: v.slug, date: v.date, role: v.role?.trim() || undefined }))

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>What are you preparing for?</DialogTitle>
          <DialogDescription>
            Choose a goal and Saarthi gives you one topic to study each day.
          </DialogDescription>
        </DialogHeader>

        {!options ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : (
          <>
          <div className="space-y-1.5">
            <Label id="target-minutes">How long can you study each day?</Label>
            <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby="target-minutes">
              {PATH_MINUTES.map((m) => (
                <Button key={m} type="button" size="sm" variant={minutes === m ? "default" : "outline"}
                        aria-pressed={minutes === m} onClick={() => setMinutes(m)}>
                  {m} min
                </Button>
              ))}
            </div>
          </div>
          <Tabs value={tab} onValueChange={(v) => setTab(v as TabKey)}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="drive">Drive</TabsTrigger>
              <TabsTrigger value="company">Company</TabsTrigger>
              <TabsTrigger value="role">Job role</TabsTrigger>
              <TabsTrigger value="skill">Skill</TabsTrigger>
            </TabsList>

            {(["role", "skill"] as const).map((kind) => (
              <TabsContent key={kind} value={kind} className="mt-3">
                <GoalPicker kind={kind} goals={kind === "role" ? options.roles : options.skills}
                            minutes={minutes} saving={saving} onChoose={choose} />
              </TabsContent>
            ))}

            <TabsContent value="drive" className="mt-3 space-y-2">
              {!options.drives.length && (
                <p className="rounded-lg border border-border bg-card/60 p-4 text-sm text-soft-foreground">
                  No upcoming drives at your college right now. Pick a company, a job role or a skill instead.
                </p>
              )}
              {options.drives.map((d) => (
                <button
                  key={d.drive_id}
                  disabled={saving}
                  onClick={() => choose({ kind: "drive", drive_id: d.drive_id })}
                  className="flex w-full items-center gap-3 rounded-xl border border-border bg-card/60 p-3 text-left transition-colors hover:border-primary/40 disabled:opacity-60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{d.company}</div>
                    <div className="truncate text-xs text-soft-foreground">
                      {d.role} · {formatDate(d.date)} · {d.days_left === 0 ? "today" : `${d.days_left} days`}
                    </div>
                  </div>
                  {d.registered ? (
                    <span className="chip chip-success shrink-0">Registered</span>
                  ) : d.eligible ? (
                    <span className="chip chip-primary shrink-0">Eligible</span>
                  ) : (
                    <span className="chip chip-warning shrink-0">Not eligible yet</span>
                  )}
                </button>
              ))}
            </TabsContent>

            <TabsContent value="company" className="mt-3">
              <form onSubmit={submitCompany} className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Company</Label>
                  <Select
                    value={form.watch("slug")}
                    onValueChange={(v) => form.setValue("slug", v, { shouldValidate: true })}
                  >
                    <SelectTrigger className="w-full"><SelectValue placeholder="Choose a company" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {options.companies.map((c) => (
                        <SelectItem key={c.slug} value={c.slug}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {form.formState.errors.slug && (
                    <p className="text-xs text-danger">{form.formState.errors.slug.message}</p>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="target-date">Test or drive date</Label>
                    <Input id="target-date" type="date" min={tomorrowISO()} max={options.max_date}
                           {...form.register("date")} />
                    {form.formState.errors.date && (
                      <p className="text-xs text-danger">{form.formState.errors.date.message}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="target-role">Role <span className="text-muted-foreground">(optional)</span></Label>
                    <Input id="target-role" placeholder="e.g. Digital, SDE-1" {...form.register("role")} />
                    {form.formState.errors.role && (
                      <p className="text-xs text-danger">{form.formState.errors.role.message}</p>
                    )}
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
                  <Button type="submit" disabled={saving}>
                    {saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}Set target
                  </Button>
                </DialogFooter>
              </form>
            </TabsContent>
          </Tabs>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
