"use client"

// What a college's students can open, for its vendor. Read only: the super admin
// sets it on /super-admin/colleges/<id>/access. Backend: app/services/access_view.py
import { useEffect, useState } from "react"
import { BookOpen, Brain, Building2, Check, Code2, Layers, Lock, Sparkles, type LucideIcon } from "lucide-react"
import { GlassCard } from "@/components/glass-card"
import { Skeleton } from "@/components/ui/skeleton"
import api from "@/lib/api"
import { cn } from "@/lib/utils"

interface Item { name: string; open: boolean }
type Learning = Record<"domains" | "courses", Item[]>
type Full = Learning & Record<"coding" | "companies" | "aptitude" | "ai", Item[]>

const SECTIONS: { key: keyof Full; title: string; icon: LucideIcon }[] = [
  { key: "domains", title: "Domain Programs", icon: Layers },
  { key: "courses", title: "Courses", icon: BookOpen },
  { key: "coding", title: "Coding Practice", icon: Code2 },
  { key: "companies", title: "Company Prep", icon: Building2 },
  { key: "aptitude", title: "Aptitude", icon: Brain },
  { key: "ai", title: "AI Features", icon: Sparkles },
]

const SHOWN = 12

function AccessSection({ title, icon: Icon, items }: { title: string; icon: LucideIcon; items: Item[] }) {
  const [showAll, setShowAll] = useState(false)
  const open = items.filter((i) => i.open)
  const ordered = [...open, ...items.filter((i) => !i.open)]
  const summary = open.length === 0 ? "None" : open.length === items.length ? "All" : `${open.length} of ${items.length}`
  return (
    <GlassCard className="p-5">
      <div className="flex items-center gap-2 mb-3">
        <Icon className="h-4 w-4 text-primary" />
        <h2 className="text-base font-semibold text-foreground flex-1">{title}</h2>
        <span className={cn("chip", open.length ? "chip-success" : "chip-neutral")}>{summary}</span>
      </div>
      {items.length === 0 && <p className="text-sm text-muted-foreground">Nothing here yet.</p>}
      <ul className="flex flex-wrap gap-2">
        {(showAll ? ordered : ordered.slice(0, SHOWN)).map((i) => (
          <li key={i.name} className={cn("inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-sm",
            i.open ? "border-border bg-secondary/50 text-foreground" : "border-dashed border-border text-muted-foreground")}>
            {i.open ? <Check className="h-3.5 w-3.5 text-success" aria-hidden /> : <Lock className="h-3 w-3" aria-hidden />}
            {i.name}
            {!i.open && <span className="sr-only">(locked)</span>}
          </li>
        ))}
      </ul>
      {items.length > SHOWN && (
        <button type="button" onClick={() => setShowAll(!showAll)} className="mt-3 text-sm text-primary hover:underline">
          {showAll ? "Show less" : `Show all ${items.length}`}
        </button>
      )}
    </GlassCard>
  )
}

export function CollegeAccess({ collegeId }: { collegeId: number }) {
  const [data, setData] = useState<{ college: Full; branches: Record<string, Learning> } | null>(null)
  const [failed, setFailed] = useState(false)
  const [branch, setBranch] = useState<string | null>(null)

  useEffect(() => {
    api.get(`/vendor/colleges/${collegeId}/access`).then((r) => setData(r.data)).catch(() => setFailed(true))
  }, [collegeId])

  if (failed) return <p className="text-muted-foreground">The access could not be loaded. Please refresh the page.</p>
  if (!data) return <div className="grid gap-4 lg:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}</div>

  const branches = Object.keys(data.branches)
  // A branch only has its own domains and courses; the rest is the same for the whole college
  const shown: Full = { ...data.college, ...(branch ? data.branches[branch] : {}) }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        What students of this college can open. Items with a lock are not included. To change it, ask CareerEzi.
      </p>
      {branches.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            {[null, ...branches].map((b) => (
              <button key={b ?? ""} type="button" aria-pressed={branch === b} onClick={() => setBranch(b)}
                className={cn("rounded-lg border px-3 py-1.5 text-sm transition-colors",
                  branch === b ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:border-primary/40")}>
                {b ?? "Whole college"}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">These branches have their own domains and courses. All other branches use the whole college&apos;s.</p>
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        {SECTIONS.map(({ key, title, icon }) => <AccessSection key={key} title={title} icon={icon} items={shown[key]} />)}
      </div>
    </div>
  )
}
