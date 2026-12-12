"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { AlertTriangle, Building2, Check, Copy, Loader2, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { EditorLoadError } from "@/components/admin/editor-page"
import api from "@/lib/api"
import { accessSummary, planPrice, unlocksEverything, type Plan } from "@/lib/college-access"

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [deleting, setDeleting] = useState<Plan | null>(null)

  const load = useCallback(async () => {
    setFailed(false)
    try {
      setPlans((await api.get("/super-admin/packages?include_inactive=1")).data)
    } catch {
      setFailed(true)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const remove = async () => {
    if (!deleting) return
    try {
      await api.delete(`/super-admin/packages/${deleting.id}`)
      toast.success(`${deleting.name} deleted`)
      setPlans((prev) => prev?.filter((p) => p.id !== deleting.id) ?? null)
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to delete the plan")
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl font-bold text-foreground">Plans</h1>
          <p className="mt-1 text-muted-foreground">Create plans and choose what each one unlocks for a college&apos;s students</p>
        </div>
        <Button asChild className="self-start">
          <Link href="/super-admin/plans/new"><Plus className="mr-2 h-4 w-4" /> New plan</Link>
        </Button>
      </div>

      {failed ? (
        <EditorLoadError message="Could not load the plans." onBack={() => window.history.back()} onRetry={load} />
      ) : !plans ? (
        <div className="flex justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : plans.length === 0 ? (
        <GlassCard className="py-12 text-center text-sm text-muted-foreground">No plans yet. Create your first one.</GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <GlassCard key={plan.id} className="flex flex-col gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="break-words text-lg font-semibold text-foreground">{plan.name}</h2>
                  <p className="text-sm text-muted-foreground">
                    {planPrice(plan.price)}{plan.price > 0 && " per student per year"}
                  </p>
                </div>
                {!plan.is_active && <span className="chip chip-warning shrink-0">Hidden</span>}
              </div>

              <div className="space-y-2 rounded-lg border border-border bg-secondary/30 p-3">
                <p className="text-xs text-foreground">{accessSummary(plan)}</p>
                {unlocksEverything(plan) && (
                  <p className="flex items-start gap-1.5 text-xs text-warning">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> No limits set: this plan unlocks all content
                  </p>
                )}
              </div>

              {plan.features.length > 0 && (
                <ul className="space-y-1 text-xs text-muted-foreground">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3 w-3 shrink-0 text-success" /> {f}
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-auto space-y-3 border-t border-border pt-3">
                <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                  <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {plan.college_count === 0 ? "No colleges on this plan"
                    : `${plan.college_count} college(s) · ${plan.following_count} use the plan's access, ${plan.college_count - plan.following_count} custom`}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline" className="border-border">
                    <Link href={`/super-admin/plans/${plan.id}`}><Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline" className="border-border">
                    <Link href={`/super-admin/plans/new?from=${plan.id}`}><Copy className="mr-1.5 h-3.5 w-3.5" /> Duplicate</Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-muted-foreground hover:text-danger"
                    aria-label={`Delete ${plan.name}`}
                    disabled={plan.college_count > 0}
                    title={plan.college_count > 0 ? "Move its colleges to another plan first" : "Delete plan"}
                    onClick={() => setDeleting(plan)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <AlertDialog open={!!deleting} onOpenChange={(open) => { if (!open) setDeleting(null) }}>
        <AlertDialogContent className="border-border bg-secondary">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>No college is on this plan. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-danger text-white hover:bg-danger/90" onClick={remove}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
