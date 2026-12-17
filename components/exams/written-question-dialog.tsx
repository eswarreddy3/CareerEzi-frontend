"use client"

import { useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { ModalForm } from "@/components/modal-form"
import { TextField } from "@/components/admin/text-field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { ImageField } from "@/components/exams/image-field"
import {
  CRITERION_LABEL, DEFAULT_WEIGHTS, DIFFICULTIES, errorText,
  type Criterion, type ExamMeta, type ExamQuestion, type QuestionFields, type WrittenTask,
} from "@/lib/exams"
import api from "@/lib/api"

const whole = (label: string, low: number, high: number) =>
  z.number({ invalid_type_error: `${label}: enter a number` }).int(`${label}: a whole number`).min(low, `${label}: at least ${low}`).max(high, `${label}: at most ${high}`)

const schema = z.object({
  kind: z.enum(["essay", "speaking"]),
  mode: z.enum(["talk", "read"]),
  topic: z.string().trim().min(1, "Enter a topic").max(100),
  sub_topic: z.string().trim().max(100),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  question: z.string().trim().min(1, "Enter the question").max(5000),
  image_url: z.string().nullable(),
  passage: z.string().trim().max(3000),
  min_words: whole("Fewest words", 0, 2000),
  max_words: whole("Most words", 20, 3000),
  prep_seconds: whole("Time to prepare", 0, 300),
  speak_seconds: whole("Time to speak", 15, 300),
  points: z.string().trim().max(2000),
  weights: z.record(z.number().int().min(0).max(100)),
  explanation: z.string().trim().max(5000),
}).superRefine((v, ctx) => {
  if (v.kind === "essay" && v.min_words >= v.max_words) ctx.addIssue({ code: "custom", path: ["max_words"], message: "The most words must be above the fewest" })
  if (v.kind === "speaking" && v.mode === "read" && !v.passage) ctx.addIssue({ code: "custom", path: ["passage"], message: "Enter the passage to read" })
  const total = Object.values(v.weights).reduce((a, b) => a + b, 0)
  if (total !== 100) ctx.addIssue({ code: "custom", path: ["weights"], message: `The shares add up to ${total}; they must add up to 100` })
})
type Values = z.infer<typeof schema>

const scheme = (kind: Values["kind"], mode: Values["mode"]) => (kind === "essay" ? "essay" : mode)

/** The fields the server takes: everything else of the form goes into `task`. */
function fields(v: Values): QuestionFields & { kind: Values["kind"] } {
  const task: WrittenTask = v.kind === "essay"
    ? { min_words: v.min_words, max_words: v.max_words, points: v.points || null, weights: v.weights }
    : { mode: v.mode, prep_seconds: v.prep_seconds, speak_seconds: v.speak_seconds, weights: v.weights,
        ...(v.mode === "read" ? { passage: v.passage } : { points: v.points || null }) }
  return {
    kind: v.kind, category: v.kind === "essay" ? "Writing" : "Speaking", topic: v.topic, sub_topic: v.sub_topic || null,
    difficulty: v.difficulty, question: v.question, image_url: v.image_url, explanation: v.explanation || null,
    options: [], correct_index: null, keep_option_order: false, set_id: null, task,
  }
}

/**
 * An essay or spoken-English question, marked by AI after the exam. Create when `question` is null.
 * Saves to the bank, unless `onKeep` takes the fields (an exam's own copy of the question).
 */
export function WrittenQuestionDialog({ question, kind: startKind = "essay", meta, onClose, onSaved, onKeep }: {
  question: ExamQuestion | null
  kind?: "essay" | "speaking"
  meta: ExamMeta | null
  onClose: () => void
  onSaved?: (q: ExamQuestion) => void
  onKeep?: (fields: QuestionFields) => void
}) {
  const task = question?.task ?? {}
  const kind0 = (question?.kind as Values["kind"]) ?? startKind
  const mode0 = task.mode ?? "talk"
  const { register, control, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      kind: kind0, mode: mode0, topic: question?.topic ?? "", sub_topic: question?.sub_topic ?? "",
      difficulty: question?.difficulty ?? "Medium", question: question?.question ?? "", image_url: question?.image_url ?? null,
      passage: task.passage ?? "", min_words: task.min_words ?? 150, max_words: task.max_words ?? 300,
      prep_seconds: task.prep_seconds ?? (mode0 === "read" ? 15 : 30), speak_seconds: task.speak_seconds ?? (mode0 === "read" ? 90 : 60),
      points: task.points ?? "", weights: (task.weights ?? DEFAULT_WEIGHTS[scheme(kind0, mode0)]) as Record<string, number>,
      explanation: question?.explanation ?? "",
    },
  })
  const [uploading, setUploading] = useState(false)
  const kind = watch("kind"), mode = watch("mode"), weights = watch("weights")
  // Another kind of answer is marked on other parts
  const reshare = (k: Values["kind"], m: Values["mode"]) => {
    setValue("weights", { ...DEFAULT_WEIGHTS[scheme(k, m)] } as Record<string, number>)
    // Reading needs less time to prepare and more to speak
    setValue("prep_seconds", m === "read" ? 15 : 30)
    setValue("speak_seconds", m === "read" ? 90 : 60)
  }

  const save = handleSubmit(async (values) => {
    const body = fields(values)
    if (onKeep) { const { kind: _kind, ...edit } = body; onKeep(edit); onClose(); return }
    try {
      const { data } = question
        ? await api.patch(`/exam-bank/questions/${question.id}`, body)
        : await api.post("/exam-bank/questions", body)
      toast.success(question ? "Question saved" : "Question added")
      onSaved?.(data)
      onClose()
    } catch (err) {
      toast.error(errorText(err, "Could not save the question"))
    }
  })

  const total = Object.values(weights).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0)
  const firstError = Object.values(errors).map((e) => (e as { message?: string })?.message).find(Boolean)
  const number = (name: "min_words" | "max_words" | "prep_seconds" | "speak_seconds", label: string) => (
    <TextField id={`w-${name}`} label={label} type="number" inputMode="numeric" error={errors[name]?.message}
      {...register(name, { valueAsNumber: true })} />
  )

  return (
    <ModalForm title={question ? "Edit question" : kind === "essay" ? "Add essay question" : "Add spoken English question"} isOpen onClose={onClose} onSubmit={save}
      description={onKeep ? "Changes only this exam. The original question stays as it is."
        : "Marked by AI after the exam, which costs a little for each student who answers. The conductor can change any mark."}
      isLoading={isSubmitting || uploading} submitLabel={onKeep ? "Keep changes" : "Save question"}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {!question && !onKeep && (
          <div className="space-y-1.5">
            <Label htmlFor="w-kind">Kind</Label>
            <Controller control={control} name="kind" render={({ field }) => (
              <Select value={field.value} onValueChange={(v: Values["kind"]) => { field.onChange(v); reshare(v, mode) }}>
                <SelectTrigger id="w-kind" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="essay">Essay</SelectItem><SelectItem value="speaking">Spoken English</SelectItem></SelectContent>
              </Select>
            )} />
          </div>
        )}
        {kind === "speaking" && (
          <div className="space-y-1.5">
            <Label htmlFor="w-mode">The student</Label>
            <Controller control={control} name="mode" render={({ field }) => (
              <Select value={field.value} onValueChange={(v: Values["mode"]) => { field.onChange(v); reshare(kind, v) }}>
                <SelectTrigger id="w-mode" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="talk">Speaks on a topic</SelectItem>
                  <SelectItem value="read">Reads a passage aloud</SelectItem>
                </SelectContent>
              </Select>
            )} />
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="w-difficulty">Difficulty</Label>
          <Controller control={control} name="difficulty" render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="w-difficulty" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{DIFFICULTIES.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
            </Select>
          )} />
        </div>
        <TextField id="w-topic" label="Topic" placeholder={kind === "essay" ? "Opinion essay" : "Self-introduction"} list="w-topics" autoComplete="off"
          error={errors.topic?.message} {...register("topic")} />
        <datalist id="w-topics">
          {(meta?.topics ?? []).filter((t) => t.category === (kind === "essay" ? "Writing" : "Speaking")).map((t) => <option key={t.topic} value={t.topic} />)}
        </datalist>
        <TextField id="w-subtopic" label="Sub-topic (optional)" error={errors.sub_topic?.message} {...register("sub_topic")} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="w-question">{kind === "speaking" && mode === "read" ? "Instruction" : "Question"}</Label>
        <Textarea id="w-question" rows={3} className="bg-secondary/50" aria-invalid={!!errors.question}
          placeholder={kind === "essay" ? "Should coding be taught in every school? Give reasons and examples."
            : mode === "read" ? "Read the passage aloud at a natural pace." : "Introduce yourself: your studies, strengths and goals."}
          {...register("question")} />
        {errors.question && <p className="text-xs text-destructive">{errors.question.message}</p>}
      </div>
      {kind === "essay" && <ImageField value={watch("image_url")} onChange={(url) => setValue("image_url", url)} onBusy={setUploading} />}

      {kind === "speaking" && mode === "read" && (
        <div className="space-y-1.5">
          <Label htmlFor="w-passage">The passage to read</Label>
          <Textarea id="w-passage" rows={5} className="bg-secondary/50" aria-invalid={!!errors.passage} {...register("passage")} />
          {errors.passage && <p className="text-xs text-destructive">{errors.passage.message}</p>}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {kind === "essay" ? <>{number("min_words", "Fewest words")}{number("max_words", "Most words")}</>
          : <>{number("prep_seconds", "Seconds to prepare")}{number("speak_seconds", "Seconds to speak")}</>}
      </div>

      {!(kind === "speaking" && mode === "read") && (
        <div className="space-y-1.5">
          <Label htmlFor="w-points">What a good answer covers (optional)</Label>
          <Textarea id="w-points" rows={3} className="bg-secondary/50" placeholder="Points the AI should look for. Students never see this."
            {...register("points")} />
        </div>
      )}

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-foreground">How the mark is shared</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(Object.keys(DEFAULT_WEIGHTS[scheme(kind, mode)]) as Criterion[]).map((c) => (
            <div key={c} className="space-y-1">
              <Label htmlFor={`w-weight-${c}`} className="text-xs text-muted-foreground">{CRITERION_LABEL[c]} %</Label>
              <Input id={`w-weight-${c}`} type="number" inputMode="numeric" min={0} max={100} className="bg-secondary/50"
                value={Number.isFinite(weights[c]) ? weights[c] : ""}
                onChange={(e) => setValue("weights", { ...weights, [c]: e.target.value === "" ? NaN : Number(e.target.value) })} />
            </div>
          ))}
        </div>
        <p className={total === 100 ? "text-xs text-muted-foreground" : "text-xs text-destructive"}>
          {total === 100 ? "Adds up to 100." : `Adds up to ${total}; it must add up to 100.`}
          {kind === "speaking" && " Fluency and reading accuracy are measured, not judged by AI."}
        </p>
      </fieldset>

      <div className="space-y-1.5">
        <Label htmlFor="w-explanation">Notes or a model answer (optional)</Label>
        <Textarea id="w-explanation" rows={3} className="bg-secondary/50" placeholder="Shown with the answers after the exam, when the exam shows answers."
          {...register("explanation")} />
      </div>
      {firstError && !errors.question && !errors.topic && <p className="text-xs text-destructive" role="alert">{firstError}</p>}
    </ModalForm>
  )
}
