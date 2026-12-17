"use client"

import { Suspense, type ReactNode } from "react"
import { useSearchParams } from "next/navigation"
import { FileCheck2, Loader2 } from "lucide-react"
import { AdminHero } from "@/components/admin-stat-card"
import { GlassCard } from "@/components/glass-card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CodingTab } from "@/components/exams/coding-tab"
import { ExamsTab } from "@/components/exams/exams-tab"
import { PapersTab } from "@/components/exams/papers-tab"
import { PassagesTab } from "@/components/exams/passages-tab"
import { QuestionsTab } from "@/components/exams/questions-tab"
import { WrittenTab } from "@/components/exams/written-tab"
import { useConductMeta } from "@/lib/exams"

interface Props { subtitle: string; results?: ReactNode }

/**
 * Exams for a vendor or college admin. They see only what the super admin allowed.
 * `results`: what a college admin always has, the results of every exam at the college.
 */
export function OwnExams(props: Props) {
  return <Suspense><Page {...props} /></Suspense>          // for useSearchParams
}

function Page({ subtitle, results }: Props) {
  const { meta, failed } = useConductMeta()
  const wanted = useSearchParams().get("tab")          // back from a problem
  const tabs: { key: string; label: string; body: ReactNode }[] = [
    ...(results ? [{ key: "results", label: "All exams and results", body: results }] : []),
    // Kept after the permission is taken away: an exam already scheduled still needs looking after
    ...(meta && (meta.colleges.length || meta.has_exams) ? [{ key: "exams", label: results ? "Conduct exams" : "Exams", body: <ExamsTab /> }] : []),
    ...(meta?.own_papers ? [
      { key: "papers", label: "My papers", body: <PapersTab /> },
      { key: "questions", label: "My questions", body: <QuestionsTab /> },
      { key: "coding", label: "Coding problems", body: <CodingTab /> },
      { key: "written", label: "Essays & speaking", body: <WrittenTab /> },
      { key: "passages", label: "Passages", body: <PassagesTab /> },
    ] : []),
  ]
  return (
    <div className="space-y-6">
      <AdminHero eyebrow="Exams" title="Exams and results" icon={FileCheck2} subtitle={subtitle} />
      {!meta && !failed ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" /></div>
      ) : tabs.length === 0 ? (
        <GlassCard className="py-16 text-center text-sm text-muted-foreground">
          {failed ? "Could not load your exams. Please refresh the page." : "Exams aren't turned on for your colleges yet. Ask CareerEzi to allow them."}
        </GlassCard>
      ) : tabs.length === 1 ? tabs[0].body : (
        <Tabs defaultValue={tabs.some((t) => t.key === wanted) ? wanted! : tabs[0].key}>
          <TabsList className="mb-4 h-auto flex-wrap justify-start bg-secondary/50">
            {tabs.map((t) => <TabsTrigger key={t.key} value={t.key}>{t.label}</TabsTrigger>)}
          </TabsList>
          {tabs.map((t) => <TabsContent key={t.key} value={t.key}>{t.body}</TabsContent>)}
        </Tabs>
      )}
    </div>
  )
}
