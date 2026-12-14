"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PapersTab } from "@/components/exams/papers-tab"
import { PassagesTab } from "@/components/exams/passages-tab"
import { QuestionsTab } from "@/components/exams/questions-tab"

export default function ExamBankPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-serif text-foreground">Exam Papers</h1>
        <p className="text-muted-foreground mt-1">
          Questions and papers used only in exams. Students never see them while practising.
        </p>
      </div>
      {/* A tab loads when it is opened */}
      <Tabs defaultValue="papers">
        <TabsList className="bg-secondary/50 mb-4">
          <TabsTrigger value="papers">Papers</TabsTrigger>
          <TabsTrigger value="questions">Questions</TabsTrigger>
          <TabsTrigger value="passages">Passages</TabsTrigger>
        </TabsList>
        <TabsContent value="papers"><PapersTab /></TabsContent>
        <TabsContent value="questions"><QuestionsTab /></TabsContent>
        <TabsContent value="passages"><PassagesTab /></TabsContent>
      </Tabs>
    </div>
  )
}
