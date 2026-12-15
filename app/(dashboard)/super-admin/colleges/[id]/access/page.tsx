"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { FileCheck2, GitBranch, Package } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { Button } from "@/components/ui/button"
import {
  AccessEditor, LearningEditor, learningPayload, loadCatalog, toAccess, toLearning, toPayload,
  type Access, type Catalog, type LearningAccess,
} from "@/components/admin/access-editor"
import { ExamAccessForm, examAccessPayload, examAccessProblem, toExamAccess, type ExamAccess } from "@/components/exams/exam-access-form"
import { EditorLoading, EditorLoadError, SaveBar, useLeaveGuard } from "@/components/admin/editor-page"
import { cn } from "@/lib/utils"
import api from "@/lib/api"
import { cleanBranch, fetchBranches, type BranchInfo } from "@/lib/branches"
import {
  accessSummary, learningSummary, type AccessColumns, type BranchAccess, type Plan,
} from "@/lib/college-access"

interface CollegeAccess extends AccessColumns {
  id: number
  name: string
  package_id: number | null
  student_count: number
  follows_plan: boolean
  branch_access: BranchAccess
  exam_access: ExamAccess | null
}

interface Settings {
  followsPlan: boolean
  access: Access
  /** Only the branches with their own domains and courses. */
  branches: Record<string, LearningAccess>
  exams: ExamAccess
}

const BACK = "/super-admin/colleges"

const toSettings = (college: CollegeAccess, catalog: Catalog): Settings => ({
  followsPlan: college.follows_plan,
  access: toAccess(college, catalog),
  branches: Object.fromEntries(
    Object.entries(college.branch_access).map(([name, own]) => [name, toLearning(own, catalog)])),
  exams: toExamAccess(college.exam_access),
})

const toBranchAccess = (branches: Settings["branches"]): BranchAccess =>
  Object.fromEntries(Object.keys(branches).sort().map((name) => [name, learningPayload(branches[name])]))

// While following, the college's own ticks are not used, so they don't count as a change.
const collegeKey = (s: Settings) => (s.followsPlan ? "plan" : JSON.stringify(toPayload(s.access)))
const examKey = (s: Settings) => JSON.stringify(examAccessPayload(s.exams))
const branchKey = (s: Settings) => JSON.stringify(toBranchAccess(s.branches))

/** One entry per branch, plus any that has settings but no students right now. */
function branchList(found: BranchInfo[], withSettings: string[]): BranchInfo[] {
  const counts = new Map(withSettings.map((name) => [name, 0]))
  for (const b of found) {
    const name = cleanBranch(b.name)
    if (name) counts.set(name, (counts.get(name) ?? 0) + b.students)
  }
  return [...counts].map(([name, students]) => ({ name, students })).sort((a, b) => a.name.localeCompare(b.name))
}

export default function CollegeAccessPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()

  const [college, setCollege] = useState<CollegeAccess | null>(null)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [saved, setSaved] = useState<Settings | null>(null)
  const [settings, setSettings] = useState<Settings | null>(null)
  const [branches, setBranches] = useState<BranchInfo[]>([])
  const [tab, setTab] = useState<string | null>(null) // a branch, or null = the whole college
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setFailed(false)
    try {
      const [c, loaded, collegeBranches] = await Promise.all([
        api.get(`/super-admin/colleges/${id}`), loadCatalog(), fetchBranches(Number(id), true),
      ])
      const found: CollegeAccess = c.data
      const p = found.package_id ? (await api.get(`/super-admin/packages/${found.package_id}`)).data : null
      const initial = toSettings(found, loaded)
      setBranches(branchList(collegeBranches, Object.keys(found.branch_access)))
      setCatalog(loaded)
      setPlan(p)
      setCollege(found)
      setSaved(initial)
      setSettings(initial)
    } catch {
      setFailed(true)
    }
  }, [id])

  useEffect(() => { load() }, [load])

  const dirty = !!settings && !!saved && (collegeKey(settings) !== collegeKey(saved) || branchKey(settings) !== branchKey(saved)
    || examKey(settings) !== examKey(saved))
  const { leave, dialog } = useLeaveGuard(dirty, () => router.push(BACK))

  if (failed) {
    return <EditorLoadError message="Could not load this college's access settings." onBack={() => router.push(BACK)} onRetry={load} />
  }
  if (!college || !settings || !catalog) return <EditorLoading />

  const { followsPlan, access } = settings
  // What a branch without its own settings gets
  const collegeWide = followsPlan && plan ? toAccess(plan, catalog) : access
  const own = tab ? settings.branches[tab] : undefined

  const setBranch = (name: string, value: LearningAccess | null) => {
    const { [name]: _, ...others } = settings.branches
    setSettings({ ...settings, branches: value ? { ...others, [name]: value } : others })
  }

  const save = async () => {
    const problem = examAccessProblem(settings.exams)
    if (problem) { toast.error(problem); return }
    setSaving(true)
    try {
      const res = await api.patch(`/super-admin/colleges/${college.id}`,
        {
          ...(followsPlan ? { follows_plan: true } : { follows_plan: false, ...toPayload(access) }),
          ...(branchKey(settings) !== branchKey(saved!) ? { branch_access: toBranchAccess(settings.branches) } : {}),
          ...(examKey(settings) !== examKey(saved!) ? { exam_access: examAccessPayload(settings.exams) } : {}),
        })
      // Read back: following a plan fills in the plan's access
      const now = toSettings(res.data.college, catalog)
      setSaved(now)
      setSettings(now)
      toast.success("Access updated", { description: college.name })
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to update access settings")
    } finally {
      setSaving(false)
    }
  }

  const choice = (active: boolean, onPick: () => void, title: string, hint: string) => (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => !active && onPick()}
      className={cn(
        "rounded-lg border p-3 text-left transition-colors",
        active ? "border-primary bg-primary/5" : "border-border bg-secondary/30 hover:border-primary/40",
      )}
    >
      <span className="block text-sm font-medium text-foreground">{title}</span>
      <span className="block text-xs text-muted-foreground">{hint}</span>
    </button>
  )

  return (
    <div className="space-y-6">
      <div>
        {leave("Colleges")}
        <h1 className="font-serif text-3xl font-bold text-foreground">Manage Access</h1>
        <p className="mt-1 text-muted-foreground">
          {college.name} · {plan?.name ?? "No plan"} · {college.student_count.toLocaleString()} student(s)
        </p>
      </div>

      <GlassCard className="space-y-3 p-4 sm:p-6">
        <div className="flex items-start gap-3">
          <GitBranch className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-foreground">Who are you setting access for?</h2>
            <p className="text-sm text-muted-foreground">
              {branches.length > 0
                ? "Pick a branch to give it different domains and courses. Everything else is the same for the whole college."
                : "Branches appear here once the college has students with a branch."}
            </p>
          </div>
        </div>
        {branches.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {[null, ...branches].map((b) => {
              const active = tab === (b?.name ?? null)
              return (
                <button
                  key={b?.name ?? ""}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTab(b?.name ?? null)}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-left transition-colors",
                    active ? "border-primary bg-primary/10" : "border-border bg-secondary/30 hover:border-primary/40",
                  )}
                >
                  <span className="block text-sm font-medium text-foreground">{b?.name ?? "Whole college"}</span>
                  <span className={cn("block text-xs", b && settings.branches[b.name] ? "text-primary" : "text-muted-foreground")}>
                    {!b ? "Default for every branch"
                      : `${b.students} student(s) · ${settings.branches[b.name] ? "Custom" : "Same as college"}`}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </GlassCard>

      {tab && (
        <>
          <GlassCard className="space-y-4 p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-foreground">Domains and courses for {tab}</h2>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {choice(!own, () => setBranch(tab, null), "Same as the college", learningSummary(learningPayload(collegeWide)))}
              {choice(!!own, () => setBranch(tab, toLearning(learningPayload(collegeWide), catalog)),
                `Custom for ${tab}`, "Used instead of the college's. Changes to the college or its plan don't affect it.")}
            </div>
          </GlassCard>
          {own && <LearningEditor key={tab} catalog={catalog} access={own} onChange={(a) => setBranch(tab, a)} />}
        </>
      )}

      {!tab && plan && (
        <GlassCard className="space-y-4 p-4 sm:p-6">
          <div className="flex items-start gap-3">
            <Package className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-foreground">Where access comes from</h2>
              <p className="text-sm text-muted-foreground">To move this college to another plan, use Edit on the Colleges page.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {choice(followsPlan, () => setSettings({ ...settings, followsPlan: true }), `Use the ${plan.name} access`, "Changes you make to the plan reach this college too.")}
            {choice(!followsPlan, () => setSettings({ ...settings, followsPlan: false }), "Custom for this college", "Set below. Changes to the plan don't affect this college.")}
          </div>
          {followsPlan && (
            <div className="flex flex-col gap-3 rounded-lg border border-border bg-secondary/30 p-3 sm:flex-row sm:items-center">
              <p className="min-w-0 flex-1 text-sm text-foreground">{accessSummary(plan)}</p>
              <Button asChild size="sm" variant="outline" className="border-border">
                <Link href={`/super-admin/plans/${plan.id}`}>Open plan</Link>
              </Button>
            </div>
          )}
        </GlassCard>
      )}

      {!tab && !followsPlan && (
        <AccessEditor catalog={catalog} access={access} onChange={(a) => setSettings({ ...settings, access: a })} />
      )}

      {!tab && (
        <GlassCard className="space-y-4 p-4 sm:p-6">
          <div className="flex items-start gap-3">
            <FileCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-foreground">Exams by the college admin</h2>
              <p className="text-sm text-muted-foreground">The college admin always sees the results of exams given to this college. Here you decide whether they can also conduct their own. Plans don&apos;t change this.</p>
            </div>
          </div>
          <div className="max-w-2xl"><ExamAccessForm value={settings.exams} onChange={(exams) => setSettings({ ...settings, exams })} /></div>
        </GlassCard>
      )}

      <SaveBar
        summary={tab ? `${tab}: ${learningSummary(learningPayload(own ?? collegeWide))}`
          : followsPlan && plan ? `Uses the ${plan.name} access` : accessSummary(toPayload(access))}
        dirty={dirty}
        saving={saving}
        saveLabel="Save access"
        onDiscard={() => setSettings(saved)}
        onSave={save}
      />
      {dialog}
    </div>
  )
}
