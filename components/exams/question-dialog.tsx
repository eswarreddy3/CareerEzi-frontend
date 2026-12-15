"use client"

import { useEffect, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { ModalForm } from "@/components/modal-form"
import { TextField } from "@/components/admin/text-field"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { ImageField } from "@/components/exams/image-field"
import { PassageDialog } from "@/components/exams/passage-dialog"
import { DIFFICULTIES, errorText, type ExamMeta, type ExamQuestion, type Passage, type QuestionFields } from "@/lib/exams"
import api from "@/lib/api"

const MAX_OPTIONS = 6
/** For someone who may reword an exam's questions but has no question list: same as the backend's. */
const CATEGORIES = ["Quantitative", "Logical", "Verbal", "Technical"]
const letter = (i: number) => String.fromCharCode(65 + i)

const schema = z.object({
  category: z.string().min(1, "Choose a category"),
  topic: z.string().trim().min(1, "Enter a topic").max(100),
  sub_topic: z.string().trim().max(100),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  set_id: z.number().nullable(),
  question: z.string().trim().min(1, "Enter the question").max(5000),
  image_url: z.string().nullable(),
  options: z.array(z.string().trim().min(1, "Fill in every option").max(500, "Up to 500 characters"))
    .refine((o) => o.some((t) => !t) || new Set(o).size === o.length, "Two options are the same"),
  correct_index: z.number().min(0, "Choose the correct option"),
  keep_option_order: z.boolean(),
  explanation: z.string().trim().max(5000),
})
type Values = z.infer<typeof schema>

const NO_PASSAGE = "none"

/**
 * Create when `question` is null, otherwise edit. Mounted only while open.
 * Saves to the bank, unless `onKeep` takes the fields (an exam's own copy of the question).
 */
export function QuestionDialog({ question, meta, onClose, onSaved, onKeep }: {
  question: ExamQuestion | null
  meta: ExamMeta | null
  onClose: () => void
  onSaved?: (q: ExamQuestion) => void
  onKeep?: (fields: QuestionFields) => void
}) {
  const { register, control, handleSubmit, watch, setValue, formState: { errors, isSubmitting, isSubmitted } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      category: question?.category ?? "", topic: question?.topic ?? "", sub_topic: question?.sub_topic ?? "",
      difficulty: question?.difficulty ?? "Medium", set_id: question?.set?.id ?? null,
      question: question?.question ?? "", image_url: question?.image_url ?? null,
      options: question?.options ?? ["", "", "", ""], correct_index: question?.correct_index ?? -1,
      keep_option_order: question?.keep_option_order ?? false, explanation: question?.explanation ?? "",
    },
  })
  const [uploading, setUploading] = useState(false)
  const [passages, setPassages] = useState<Passage[]>(question?.set ? [question.set] : [])
  const [addingPassage, setAddingPassage] = useState(false)

  useEffect(() => {
    if (onKeep) return       // the passage can't be changed there
    api.get("/exam-bank/sets").then((r) => setPassages(r.data)).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const options = watch("options")
  const correct = watch("correct_index")
  const category = watch("category")
  const setOptions = (next: string[], nextCorrect: number) => {
    setValue("options", next, { shouldValidate: isSubmitted })
    setValue("correct_index", nextCorrect, { shouldValidate: isSubmitted })
  }
  const move = (from: number, to: number) => {
    const next = [...options]
    ;[next[from], next[to]] = [next[to], next[from]]
    setOptions(next, correct === from ? to : correct === to ? from : correct)
  }
  const remove = (i: number) =>
    setOptions(options.filter((_, n) => n !== i), correct === i ? -1 : correct > i ? correct - 1 : correct)

  const save = handleSubmit(async (values) => {
    if (onKeep) {
      onKeep(values)
      onClose()
      return
    }
    try {
      const { data } = question
        ? await api.patch(`/exam-bank/questions/${question.id}`, values)
        : await api.post("/exam-bank/questions", values)
      toast.success(question ? "Question saved" : "Question added")
      onSaved?.(data)
      onClose()
    } catch (err) {
      toast.error(errorText(err, "Could not save the question"))
    }
  })

  const optionErrors = errors.options as (NonNullable<typeof errors.options> & { message?: string; root?: { message?: string } }) | undefined
  const optionsMessage = optionErrors?.message ?? optionErrors?.root?.message
    ?? (Array.isArray(optionErrors) ? optionErrors.find(Boolean)?.message : undefined)
    ?? errors.correct_index?.message

  return (
    <>
      <ModalForm title={question ? "Edit Question" : "Add Question"} isOpen onClose={onClose} onSubmit={save}
        description={onKeep ? "Changes only this exam. The original question stays as it is." : question?.papers ? `Used in ${question.papers} paper${question.papers === 1 ? "" : "s"}. They will all get this change.` : undefined}
        isLoading={isSubmitting || uploading} submitLabel={onKeep ? "Keep changes" : "Save question"}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="q-category">Category</Label>
            <Controller control={control} name="category" render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="q-category" className="w-full" aria-invalid={!!errors.category}><SelectValue placeholder="Choose" /></SelectTrigger>
                <SelectContent>{(meta?.categories ?? CATEGORIES).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            )} />
            {errors.category && <p className="text-xs text-destructive">{errors.category.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="q-difficulty">Difficulty</Label>
            <Controller control={control} name="difficulty" render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="q-difficulty" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{DIFFICULTIES.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
              </Select>
            )} />
          </div>
          <TextField id="q-topic" label="Topic" placeholder="Percentages" list="q-topics" autoComplete="off"
            error={errors.topic?.message} {...register("topic")} />
          <datalist id="q-topics">
            {(meta?.topics ?? []).filter((t) => t.category === category).map((t) => <option key={t.topic} value={t.topic} />)}
          </datalist>
          <TextField id="q-subtopic" label="Sub-topic (optional)" error={errors.sub_topic?.message} {...register("sub_topic")} />
        </div>

        {!onKeep && <div className="space-y-1.5">
          <Label htmlFor="q-passage">Shared passage</Label>
          <div className="flex gap-2">
            <Controller control={control} name="set_id" render={({ field }) => (
              <Select value={field.value === null ? NO_PASSAGE : String(field.value)}
                // Radix sends "" when the chosen passage isn't in the list yet (just created): ignore it
                onValueChange={(v) => v && field.onChange(v === NO_PASSAGE ? null : Number(v))}>
                <SelectTrigger id="q-passage" className="min-w-0 flex-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_PASSAGE}>None</SelectItem>
                  {passages.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.title}</SelectItem>)}
                </SelectContent>
              </Select>
            )} />
            <Button type="button" variant="outline" className="border-border" onClick={() => setAddingPassage(true)}>
              <Plus className="h-4 w-4 mr-1" />New
            </Button>
          </div>
        </div>}

        <div className="space-y-1.5">
          <Label htmlFor="q-question">Question</Label>
          <Textarea id="q-question" rows={4} className="bg-secondary/50" aria-invalid={!!errors.question} {...register("question")} />
          {errors.question && <p className="text-xs text-destructive">{errors.question.message}</p>}
        </div>
        <ImageField value={watch("image_url")} onChange={(url) => setValue("image_url", url)} onBusy={setUploading} />

        <div className="space-y-2">
          <Label id="q-options">Options (select the correct one)</Label>
          <RadioGroup aria-labelledby="q-options" value={String(correct)} className="gap-2"
            onValueChange={(v) => setValue("correct_index", Number(v), { shouldValidate: isSubmitted })}>
            {options.map((text, i) => (
              <div key={i} className="flex items-center gap-2">
                <RadioGroupItem value={String(i)} aria-label={`Option ${letter(i)} is correct`} />
                <span className="w-4 text-sm text-muted-foreground">{letter(i)}</span>
                <Input value={text} aria-label={`Option ${letter(i)}`} className="bg-secondary/50"
                  onChange={(e) => setOptions(options.map((o, n) => (n === i ? e.target.value : o)), correct)} />
                <Button type="button" size="icon" variant="ghost" className="h-8 w-8 flex-shrink-0" disabled={i === 0}
                  aria-label={`Move option ${letter(i)} up`} onClick={() => move(i, i - 1)}><ArrowUp className="h-3.5 w-3.5" /></Button>
                <Button type="button" size="icon" variant="ghost" className="h-8 w-8 flex-shrink-0" disabled={i === options.length - 1}
                  aria-label={`Move option ${letter(i)} down`} onClick={() => move(i, i + 1)}><ArrowDown className="h-3.5 w-3.5" /></Button>
                <Button type="button" size="icon" variant="ghost" className="h-8 w-8 flex-shrink-0 hover:text-danger" disabled={options.length <= 2}
                  aria-label={`Remove option ${letter(i)}`} onClick={() => remove(i)}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            ))}
          </RadioGroup>
          {optionsMessage && <p className="text-xs text-destructive">{optionsMessage}</p>}
          {options.length < MAX_OPTIONS && (
            <Button type="button" variant="outline" size="sm" className="border-border" onClick={() => setOptions([...options, ""], correct)}>
              <Plus className="h-4 w-4 mr-1" />Add option
            </Button>
          )}
          <label htmlFor="q-keep" className="flex items-start gap-2 text-sm text-foreground cursor-pointer">
            <Controller control={control} name="keep_option_order" render={({ field }) => (
              <Checkbox id="q-keep" className="mt-0.5" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
            )} />
            <span>Keep options in this order
              <span className="block text-xs text-muted-foreground">Tick this for options like &quot;All of the above&quot;</span>
            </span>
          </label>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="q-explanation">Explanation (optional)</Label>
          <Textarea id="q-explanation" rows={3} className="bg-secondary/50" {...register("explanation")} />
        </div>
      </ModalForm>

      {/* Outside the form above: a submit inside it would also submit the question */}
      {addingPassage && (
        <PassageDialog passage={null} onClose={() => setAddingPassage(false)}
          onSaved={(p) => { setPassages((all) => [...all, p]); setValue("set_id", p.id) }} />
      )}
    </>
  )
}
