"use client"

import { Suspense, useState, type ReactNode } from "react"
import { useSearchParams } from "next/navigation"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CodingTab } from "@/components/exams/coding-tab"
import { PassagesTab } from "@/components/exams/passages-tab"
import { QuestionsTab } from "@/components/exams/questions-tab"
import { WrittenTab } from "@/components/exams/written-tab"
import { cn } from "@/lib/utils"

const KINDS = [
  { key: "questions", label: "Multiple choice", Body: QuestionsTab },
  { key: "coding", label: "Coding problems", Body: CodingTab },
  { key: "written", label: "Essays & speaking", Body: WrittenTab },
  { key: "passages", label: "Shared passages", Body: PassagesTab },
]
const isKind = (tab: string | null) => KINDS.some((k) => k.key === tab)

export interface ExamTab { key: string; label: string; body: ReactNode }

/**
 * The tabs of an exam page, with every kind of question under one "Question bank".
 * The open tab is in the address (`?tab=`), so coming back from a paper or problem opens it again.
 */
export function ExamTabs(props: { tabs: ExamTab[]; questions: string | null }) {
  return <Suspense><Page {...props} /></Suspense>          // for useSearchParams
}

/** `questions`: the label of the question tab, or null when they have no questions of their own. */
function Page({ tabs, questions }: { tabs: ExamTab[]; questions: string | null }) {
  const wanted = useSearchParams().get("tab")
  const [chosen, setTab] = useState<string | null>(null)
  // Worked out on every render: which tabs there are is only known once the login is loaded
  const exists = (key: string | null) => tabs.some((t) => t.key === key) || (!!questions && isKind(key))
  const tab = [chosen, wanted].find(exists) ?? tabs[0]?.key ?? "questions"
  const open = (key: string) => {
    setTab(key)
    window.history.replaceState(null, "", `?tab=${key}`)
  }
  if (tabs.length === 1 && !questions) return tabs[0].body
  return (
    <Tabs value={isKind(tab) ? "bank" : tab} onValueChange={(v) => open(v === "bank" ? "questions" : v)}>
      <TabsList className="mb-4 h-auto flex-wrap justify-start bg-secondary/50">
        {tabs.map((t) => <TabsTrigger key={t.key} value={t.key}>{t.label}</TabsTrigger>)}
        {questions && <TabsTrigger value="bank">{questions}</TabsTrigger>}
      </TabsList>
      {/* A tab loads when it is opened */}
      {tabs.map((t) => <TabsContent key={t.key} value={t.key}>{t.body}</TabsContent>)}
      {questions && (
        <TabsContent value="bank" className="space-y-4">
          <div role="group" aria-label="Kind of question" className="flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <button key={k.key} type="button" aria-pressed={tab === k.key} onClick={() => open(k.key)}
                className={cn("rounded-full border px-3 py-1.5 text-sm transition-colors", tab === k.key
                  ? "border-primary bg-primary/10 font-medium text-primary" : "border-border text-soft-foreground hover:border-primary/40")}>{k.label}</button>
            ))}
          </div>
          {KINDS.map((k) => k.key === tab && <k.Body key={k.key} />)}
        </TabsContent>
      )}
    </Tabs>
  )
}
