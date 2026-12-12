"use client"

import { Suspense, useCallback, useEffect, useState } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
import {
  AccessEditor, loadCatalog, toAccess, toPayload, type Access, type Catalog,
} from "@/components/admin/access-editor"
import { EditorLoading, EditorLoadError, SaveBar, useLeaveGuard } from "@/components/admin/editor-page"
import api from "@/lib/api"
import { accessSummary, type Plan } from "@/lib/college-access"

interface Draft {
  name: string
  price: string
  features: string // one per line
  isActive: boolean
  access: Access
}

const BACK = "/super-admin/plans"

const toBody = (d: Draft) => ({
  name: d.name.trim(),
  price: Number(d.price) || 0,
  features: d.features.split("\n").map((f) => f.trim()).filter(Boolean),
  is_active: d.isActive,
  ...toPayload(d.access),
})

const toDraft = (plan: Plan, catalog: Catalog): Draft => ({
  name: plan.name,
  price: plan.price ? String(plan.price) : "",
  features: plan.features.join("\n"),
  isActive: plan.is_active,
  access: toAccess(plan, catalog),
})

// A new plan starts with everything locked, so nothing is given away by accident.
const EMPTY: Draft = {
  name: "", price: "", features: "", isActive: true,
  access: {
    allDomains: false, domainIds: [], allCourses: false, courseIds: [], allModules: false, moduleIds: [],
    allCompanies: false, companyIds: [], allAptitude: false, aptitudeTopics: [], aiKeys: [],
  },
}

/** /super-admin/plans/<id>, or /new (with ?from=<id> to start from a copy). */
function PlanEditor() {
  const { id } = useParams<{ id: string }>()
  const from = useSearchParams().get("from")
  const router = useRouter()
  const isNew = id === "new"

  const [plan, setPlan] = useState<Plan | null>(null)
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [saved, setSaved] = useState<Draft | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmSave, setConfirmSave] = useState(false)

  const load = useCallback(async () => {
    setFailed(false)
    try {
      const sourceId = isNew ? from : id
      const [loaded, source] = await Promise.all([
        loadCatalog(),
        sourceId ? api.get(`/super-admin/packages/${sourceId}`).then((r) => r.data as Plan) : null,
      ])
      const initial = source ? toDraft(source, loaded) : EMPTY
      setCatalog(loaded)
      setPlan(isNew ? null : source)
      setSaved(isNew ? EMPTY : initial)
      setDraft(isNew && source ? { ...initial, name: `${source.name} (copy)`, isActive: true } : initial)
    } catch {
      setFailed(true)
    }
  }, [id, from, isNew])

  useEffect(() => { load() }, [load])

  const dirty = !!draft && !!saved && JSON.stringify(toBody(draft)) !== JSON.stringify(toBody(saved))
  const { leave, dialog } = useLeaveGuard(dirty, () => router.push(BACK))

  if (failed) {
    return <EditorLoadError message="Could not load this plan." onBack={() => router.push(BACK)} onRetry={load} />
  }
  if (!draft || !saved || !catalog) return <EditorLoading />

  const set = (changes: Partial<Draft>) => setDraft({ ...draft, ...changes })
  const accessChanged = JSON.stringify(toPayload(draft.access)) !== JSON.stringify(toPayload(saved.access))

  const save = async () => {
    setSaving(true)
    try {
      if (isNew) {
        await api.post("/super-admin/packages", toBody(draft))
        toast.success("Plan created", { description: "Choose it when you create or edit a college." })
        router.push(BACK)
      } else {
        // Access is sent only when edited here, so a rename can't undo someone else's change
        const { name, price, features, is_active, ...access } = toBody(draft)
        const res = await api.patch(`/super-admin/packages/${id}`,
          { name, price, features, is_active, ...(accessChanged ? access : {}) })
        setSaved(draft)
        const n = res.data.colleges_updated
        toast.success("Plan updated", { description: n ? `Access updated for ${n} college(s)` : undefined })
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to save the plan")
    } finally {
      setSaving(false)
    }
  }

  const onSave = () => {
    if (!draft.name.trim()) {
      toast.error("Give the plan a name")
      document.getElementById("plan-name")?.focus()
    } else if (accessChanged && plan && plan.following_count > 0) setConfirmSave(true)
    else save()
  }

  return (
    <div className="space-y-6">
      <div>
        {leave("Plans")}
        <h1 className="font-serif text-3xl font-bold text-foreground">{isNew ? "New plan" : saved.name}</h1>
        <p className="mt-1 text-muted-foreground">
          {plan && plan.following_count > 0
            ? `Access changes here reach ${plan.following_count} college(s) straight away.`
            : "Set the details, then choose what the plan unlocks. Anything not ticked stays locked."}
        </p>
      </div>

      <GlassCard className="grid gap-4 p-4 sm:p-6 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="plan-name">Plan name</Label>
          <Input
            id="plan-name" maxLength={100} placeholder="e.g. Placement Plus" value={draft.name}
            onChange={(e) => set({ name: e.target.value })}
            className="border-border bg-secondary/50 text-foreground"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="plan-price">Price per student per year (₹)</Label>
          <Input
            id="plan-price" type="number" min={0} placeholder="0 = free or custom price" value={draft.price}
            onChange={(e) => set({ price: e.target.value })}
            className="border-border bg-secondary/50 text-foreground"
          />
        </div>
        <div className="space-y-1.5 md:col-span-2">
          <Label htmlFor="plan-features">What&apos;s included (one per line)</Label>
          <Textarea
            id="plan-features" rows={4} value={draft.features}
            placeholder={"Python and SQL courses\nAptitude practice"}
            onChange={(e) => set({ features: e.target.value })}
            className="border-border bg-secondary/50 text-foreground"
          />
          <p className="text-xs text-muted-foreground">Only a description for you. The sections below decide the real access.</p>
        </div>
        <label className="flex cursor-pointer items-start gap-3 md:col-span-2">
          <Checkbox checked={draft.isActive} onCheckedChange={(v) => set({ isActive: v === true })} className="mt-0.5" />
          <span>
            <span className="block text-sm font-medium text-foreground">Offer this plan</span>
            <span className="block text-xs text-muted-foreground">
              When off, it can&apos;t be picked for a college. Colleges already on it keep it.
            </span>
          </span>
        </label>
      </GlassCard>

      <AccessEditor catalog={catalog} access={draft.access} onChange={(access) => set({ access })} />

      <SaveBar
        summary={accessSummary(toPayload(draft.access))}
        dirty={dirty}
        saving={saving}
        saveLabel={isNew ? "Create plan" : "Save plan"}
        onDiscard={() => setDraft(saved)}
        onSave={onSave}
      />

      <AlertDialog open={confirmSave} onOpenChange={setConfirmSave}>
        <AlertDialogContent className="border-border bg-secondary">
          <AlertDialogHeader>
            <AlertDialogTitle>Change access for {plan?.following_count} college(s)?</AlertDialogTitle>
            <AlertDialogDescription>
              {plan?.following_students.toLocaleString()} student(s) on this plan will see the new access straight away.
              Colleges with custom access, and branches with their own domains and courses, are not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={save}>Save plan</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {dialog}
    </div>
  )
}

export default function PlanEditorPage() {
  return <Suspense fallback={<EditorLoading />}><PlanEditor /></Suspense>
}
