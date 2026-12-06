"use client"

// Answers the student saved from the extension ("Save this answer for next
// time"). Listed here so they can fix or remove one; the backend
// (app/services/autofill_answers.py) refuses sensitive and company-specific ones.

import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { MessageSquareText, Pencil, Trash2 } from "lucide-react"
import { ModalForm } from "@/components/modal-form"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { apiError } from "@/lib/career-profile"
import { deleteSavedAnswer, fetchSavedAnswers, updateSavedAnswer, type SavedAnswer } from "@/lib/autofill"

const schema = z.object({
  question: z.string().trim().min(3, "Enter the question").max(300, "Up to 300 characters"),
  answer: z.string().trim().min(1, "Enter an answer").max(1000, "Up to 1000 characters"),
})
type Values = z.infer<typeof schema>

export function SavedAnswers() {
  const [items, setItems] = useState<SavedAnswer[] | null>(null)
  const [editing, setEditing] = useState<SavedAnswer | null>(null)
  const [removing, setRemoving] = useState<SavedAnswer | null>(null)

  useEffect(() => {
    fetchSavedAnswers().then(setItems, () => {
      setItems([])
      toast.error("Couldn't load your saved answers")
    })
  }, [])

  async function remove(item: SavedAnswer) {
    try {
      await deleteSavedAnswer(item.id)
      setItems((list) => list?.filter((a) => a.id !== item.id) ?? null)
      toast.success("Answer removed")
    } catch (e) {
      toast.error(apiError(e, "Couldn't remove the answer"))
    } finally {
      setRemoving(null)
    }
  }

  if (items === null) {
    return <div className="space-y-2">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
  }
  if (!items.length) {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-dashed border-border p-4 text-sm text-soft-foreground">
        <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <p>
          None yet. When you answer a question the extension couldn&apos;t fill and then submit, it offers to save your
          answer, and fills similar questions on other forms from then on.
        </p>
      </div>
    )
  }

  return (
    <>
      <ul className="divide-y divide-border">
        {items.map((item) => (
          <li key={item.id} className="flex items-start justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{item.question}</p>
              <p className="whitespace-pre-wrap break-words text-sm text-soft-foreground">{item.answer}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button size="icon" variant="ghost" aria-label={`Edit answer to ${item.question}`} onClick={() => setEditing(item)}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" aria-label={`Remove answer to ${item.question}`} onClick={() => setRemoving(item)}>
                <Trash2 className="h-4 w-4 text-danger" />
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {editing && (
        <EditAnswer
          item={editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setItems((list) => list?.map((a) => (a.id === saved.id ? saved : a)) ?? null)
            setEditing(null)
          }}
        />
      )}

      <AlertDialog open={!!removing} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this answer?</AlertDialogTitle>
            <AlertDialogDescription>
              The extension will stop filling &ldquo;{removing?.question}&rdquo;. You can save it again from any form.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => removing && void remove(removing)}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function EditAnswer({ item, onClose, onSaved }: { item: SavedAnswer; onClose: () => void; onSaved: (a: SavedAnswer) => void }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { question: item.question, answer: item.answer },
  })

  const submit = handleSubmit(async (values) => {
    try {
      onSaved(await updateSavedAnswer(item.id, values))
      toast.success("Answer updated")
    } catch (e) {
      toast.error(apiError(e, "Couldn't update the answer"))
    }
  })

  return (
    <ModalForm
      title="Edit saved answer"
      description="Similar questions on other forms get this answer."
      isOpen
      onClose={onClose}
      onSubmit={submit}
      isLoading={isSubmitting}
      submitLabel="Save"
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="saved-question">Question</Label>
          <Textarea id="saved-question" rows={2} {...register("question")} />
          {errors.question && <p className="text-xs text-danger">{errors.question.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="saved-answer">Answer</Label>
          <Textarea id="saved-answer" rows={4} {...register("answer")} />
          {errors.answer && <p className="text-xs text-danger">{errors.answer.message}</p>}
        </div>
      </div>
    </ModalForm>
  )
}
