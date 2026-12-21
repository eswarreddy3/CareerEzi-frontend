"use client"

import { Suspense, useEffect, useRef, useState, type ReactNode } from "react"
import { useSearchParams } from "next/navigation"
import { motion, useReducedMotion } from "framer-motion"
import { BarChart3, CalendarClock, HelpCircle, Library, LineChart, NotebookPen, type LucideIcon } from "lucide-react"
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

const ICONS: Record<string, LucideIcon> = { results: BarChart3, progress: LineChart, exams: CalendarClock, library: Library, papers: NotebookPen, bank: HelpCircle }

export interface ExamTab { key: string; label: string; body: ReactNode }

/**
 * The tabs of an exam page, with every kind of question under one "Question bank".
 * The open tab is in the address (`?tab=`), so coming back from a paper or problem opens it again.
 */
export function ExamTabs(props: { tabs: ExamTab[]; questions: string | null }) {
  return <Suspense><Page {...props} /></Suspense>          // for useSearchParams
}

/** The bar the tabs are in. Scrolls sideways on a phone, with the open tab in view. */
function TabBar({ tabs, active }: { tabs: { key: string; label: string }[]; active: string }) {
  const bar = useRef<HTMLDivElement>(null)
  const still = useReducedMotion()
  useEffect(() => {
    const list = bar.current, tab = list?.querySelector<HTMLElement>('[data-state="active"]')
    if (list && tab) list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2, behavior: still ? "auto" : "smooth" })
  }, [active, still])
  return (
    <TabsList ref={bar} className="relative mb-4 flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-2xl border border-border bg-card p-1.5 shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {tabs.map(({ key, label }) => {
        const Icon = ICONS[key] ?? NotebookPen
        return (
          <TabsTrigger key={key} value={key} className="group relative h-11 flex-auto flex-shrink-0 rounded-xl border-0 px-4 font-semibold text-soft-foreground transition-colors hover:bg-secondary hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-primary-foreground data-[state=active]:shadow-none dark:text-soft-foreground dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-primary-foreground">
            {key === active && <motion.span layoutId="exam-tab" className="absolute inset-0 rounded-xl bg-primary shadow-md shadow-primary/25" transition={still ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }} aria-hidden />}
            <Icon className="relative" aria-hidden /><span className="relative">{label}</span>
          </TabsTrigger>
        )
      })}
    </TabsList>
  )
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
      <TabBar active={isKind(tab) ? "bank" : tab} tabs={[...tabs, ...(questions ? [{ key: "bank", label: questions }] : [])]} />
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
