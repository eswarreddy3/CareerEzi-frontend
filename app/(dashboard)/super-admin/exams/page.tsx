"use client"

import { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CodingTab } from "@/components/exams/coding-tab"
import { ExamsTab } from "@/components/exams/exams-tab"
import { PapersTab } from "@/components/exams/papers-tab"
import { PassagesTab } from "@/components/exams/passages-tab"
import { QuestionsTab } from "@/components/exams/questions-tab"
import { WrittenTab } from "@/components/exams/written-tab"
import { can, EXAMS_CONDUCT } from "@/lib/permissions"
import { useAuthStore } from "@/store/authStore"

export default function ExamBankPage() {
  return <Suspense><ExamBank /></Suspense>          // for useSearchParams
}

function ExamBank() {
  const canConduct = useAuthStore((s) => can(s.user, EXAMS_CONDUCT))
  const tab = useSearchParams().get("tab")          // back from a problem
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-serif text-foreground">Exams</h1>
        <p className="text-muted-foreground mt-1">
          Questions and papers used only in exams. Students never see them while practising.
        </p>
      </div>
      {/* A tab loads when it is opened */}
      <Tabs defaultValue={tab === "coding" ? tab : canConduct ? "exams" : "papers"}>
        <TabsList className="bg-secondary/50 mb-4">
          {canConduct && <TabsTrigger value="exams">Exams</TabsTrigger>}
          <TabsTrigger value="papers">Papers</TabsTrigger>
          <TabsTrigger value="questions">Questions</TabsTrigger>
          <TabsTrigger value="coding">Coding problems</TabsTrigger>
          <TabsTrigger value="written">Essays &amp; speaking</TabsTrigger>
          <TabsTrigger value="passages">Passages</TabsTrigger>
        </TabsList>
        {canConduct && <TabsContent value="exams"><ExamsTab /></TabsContent>}
        <TabsContent value="papers"><PapersTab /></TabsContent>
        <TabsContent value="questions"><QuestionsTab /></TabsContent>
        <TabsContent value="coding"><CodingTab /></TabsContent>
        <TabsContent value="written"><WrittenTab /></TabsContent>
        <TabsContent value="passages"><PassagesTab /></TabsContent>
      </Tabs>
    </div>
  )
}
