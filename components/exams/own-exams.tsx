"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { FileCheck2, Loader2, Plus } from "lucide-react"
import { AdminHero } from "@/components/admin-stat-card"
import { GlassCard } from "@/components/glass-card"
import { ExamTabs, type ExamTab } from "@/components/exams/exam-tabs"
import { ExamProgress } from "@/components/exams/exam-progress"
import { ExamsTab } from "@/components/exams/exams-tab"
import { PaperLibrary } from "@/components/exams/paper-library"
import { PapersList } from "@/components/exams/papers-tab"
import { Button } from "@/components/ui/button"
import { useConductMeta, useExamBase } from "@/lib/exams"

/**
 * Exams for a vendor, college admin or branch admin (HOD). They see only what the super admin allowed.
 * `results`: what college and branch admins always have, the results of every exam of their students.
 */
export function OwnExams({ subtitle, results }: { subtitle: string; results?: ReactNode }) {
  const { meta, failed } = useConductMeta()
  const base = useExamBase()
  const tabs: ExamTab[] = [
    ...(results ? [{ key: "results", label: "All exams and results", body: results }] : []),
    // Kept after the permission is taken away: an exam already scheduled still needs looking after
    ...(meta && (meta.colleges.length || meta.has_exams) ? [{ key: "exams", label: results ? "Conduct exams" : "Exams", body: <ExamsTab /> }] : []),
    // Colleges and HODs always have it; a vendor once there are exams of theirs
    ...(results || meta?.has_exams ? [{ key: "progress", label: "Progress", body: <ExamProgress examLink={(id) => `${base}/${results ? id : `conduct/${id}/results`}`} /> }] : []),
    ...(meta?.colleges.length ? [{ key: "library", label: "Papers", body: <PaperLibrary meta={meta} figures /> }] : []),
    ...(meta?.own_papers ? [{ key: "papers", label: "My papers", body: <PapersList /> }] : []),
  ]
  return (
    <div className="space-y-6">
      <AdminHero eyebrow="Exams" title="Exams and results" icon={FileCheck2} subtitle={subtitle}
        right={!!meta?.colleges.length && (
          <Button asChild className="border-0 bg-white/20 text-white hover:bg-white/30"><Link href={`${base}/new`}><Plus className="mr-2 h-4 w-4" />Conduct an exam</Link></Button>
        )} />
      {!meta && !failed ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" /></div>
      ) : tabs.length === 0 ? (
        <GlassCard className="py-16 text-center text-sm text-muted-foreground">
          {failed ? "Could not load your exams. Please refresh the page." : "Exams aren't turned on for your colleges yet. Ask CareerEzi to allow them."}
        </GlassCard>
      ) : <ExamTabs tabs={tabs} questions={meta?.own_papers ? "My questions" : null} />}
    </div>
  )
}
