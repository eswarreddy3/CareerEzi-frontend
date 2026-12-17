"use client"

import { useState } from "react"
import { Dices } from "lucide-react"
import { toast } from "sonner"
import { DataTable } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { NumberInput } from "@/components/exams/number-input"
import { NO_FILTERS, QuestionFilters } from "@/components/exams/question-filters"
import { codingColumns } from "@/components/exams/coding-tab"
import { questionColumns } from "@/components/exams/questions-tab"
import { writtenColumns } from "@/components/exams/written-tab"
import { errorText, questionName, usePagedList, useSettled, type ExamMeta, type ExamQuestion, type PaperSection } from "@/lib/exams"
import api from "@/lib/api"

/** Choose bank questions for a section, by hand or at random. Mounted only while open. */
export function QuestionPicker({ sectionName, type, inPaper, meta, onAdd, onClose }: {
  sectionName: string
  type: PaperSection["type"]
  /** Question ids already anywhere in the paper */
  inPaper: Set<number>
  meta: ExamMeta | null
  onAdd: (questions: ExamQuestion[]) => void
  onClose: () => void
}) {
  const coding = type === "coding"
  const written = type === "essay" || type === "speaking"
  const [filters, setFilters] = useState(NO_FILTERS)
  const list = usePagedList<ExamQuestion>("/exam-bank/questions", "questions", { ...useSettled(filters), kind: type }, 10)
  const [chosen, setChosen] = useState<Map<number, ExamQuestion>>(new Map())
  const [count, setCount] = useState<number | null>(10)
  const [picking, setPicking] = useState(false)

  const toggle = (q: ExamQuestion, on: boolean) => {
    const next = new Map(chosen)
    if (on) next.set(q.id, q)
    else next.delete(q.id)
    setChosen(next)
  }

  const pickRandom = async () => {
    if (!count) return
    setPicking(true)
    try {
      const { category, topic, difficulty } = filters
      const { data } = await api.post("/exam-bank/questions/pick", {
        category, topic, difficulty, count, exclude: [...inPaper, ...chosen.keys()],
      })
      const found: ExamQuestion[] = data.questions
      setChosen(new Map([...chosen, ...found.map((q) => [q.id, q] as const)]))
      if (found.length < count) toast.warning(`Only ${found.length} more question${found.length === 1 ? "" : "s"} match these filters`)
    } catch (err) {
      toast.error(errorText(err, "Could not pick questions"))
    } finally {
      setPicking(false)
    }
  }

  const add = () => { onAdd([...chosen.values()]); onClose() }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-popover border-border sm:max-w-5xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-foreground">Add {coding ? "problems" : "questions"} to {sectionName || "this section"}</DialogTitle>
          <DialogDescription>{coding ? "Tick problems. One that is not tested yet has to pass its own tests before the paper can be used."
            : written ? "Tick questions. They are marked by AI after the exam." : "Tick questions, or let the system pick some at random."}</DialogDescription>
        </DialogHeader>
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap gap-2"><QuestionFilters meta={meta} value={filters} onChange={setFilters} coding={coding} written={written} /></div>
          {type === "mcq" && <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-secondary/40 p-3 text-sm text-foreground">
            <span>Pick</span>
            <NumberInput value={count} onChange={setCount} aria-label="How many to pick" className="h-8 w-16 bg-background" />
            <span>at random from this category, topic and level</span>
            <Button size="sm" variant="outline" className="border-border" disabled={picking || !count || count > 100} onClick={pickRandom}>
              <Dices className="h-4 w-4 mr-2" />Pick
            </Button>
            <span className="text-xs text-muted-foreground">Questions with a shared passage are not picked at random.</span>
          </div>}
          <DataTable
            columns={[{
              key: "pick", header: "", className: "w-10",
              render: (q) => inPaper.has(q.id)
                ? <span className="text-xs text-muted-foreground">Added</span>
                : <Checkbox checked={chosen.has(q.id)} onCheckedChange={(v) => toggle(q, v === true)} aria-label={`Choose: ${questionName(q).slice(0, 80)}`} />,
            }, ...(coding ? codingColumns : written ? writtenColumns : questionColumns)]}
            data={list.rows} keyField="id" isLoading={list.loading} server={list.paging} itemLabel={coding ? "problems" : "questions"}
            emptyMessage={list.failed ? "Could not load the list. Please try again." : coding ? "No coding problems found" : "No questions found"} />
        </div>
        <DialogFooter className="sticky bottom-0 flex-row items-center justify-end gap-2 bg-popover pt-2">
          <span className="mr-auto text-sm text-muted-foreground">{chosen.size} chosen</span>
          {chosen.size > 0 && <Button variant="ghost" onClick={() => setChosen(new Map())}>Clear</Button>}
          <Button variant="outline" className="border-border" onClick={onClose}>Cancel</Button>
          <Button disabled={!chosen.size} onClick={add}>Add to section</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
