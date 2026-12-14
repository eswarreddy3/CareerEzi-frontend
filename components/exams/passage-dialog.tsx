"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { ModalForm } from "@/components/modal-form"
import { TextField } from "@/components/admin/text-field"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ImageField } from "@/components/exams/image-field"
import { errorText, type Passage } from "@/lib/exams"
import api from "@/lib/api"

const schema = z.object({
  title: z.string().trim().min(1, "Enter a title").max(200),
  passage: z.string().max(15000, "Up to 15,000 characters"),
  image_url: z.string().nullable(),
}).refine((v) => v.passage.trim() || v.image_url, { path: ["passage"], message: "Add the passage text or a picture" })
type Values = z.infer<typeof schema>

/** Create when `passage` is null, otherwise edit. Mounted only while open. */
export function PassageDialog({ passage, onClose, onSaved }: {
  passage: Passage | null
  onClose: () => void
  onSaved: (p: Passage) => void
}) {
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { title: passage?.title ?? "", passage: passage?.passage ?? "", image_url: passage?.image_url ?? null },
  })
  const [uploading, setUploading] = useState(false)

  const save = handleSubmit(async (values) => {
    try {
      const { data } = passage
        ? await api.patch(`/exam-bank/sets/${passage.id}`, values)
        : await api.post("/exam-bank/sets", values)
      onSaved(data)
      onClose()
    } catch (err) {
      toast.error(errorText(err, "Could not save the passage"))
    }
  })

  return (
    <ModalForm title={passage ? "Edit Passage" : "Add Passage"} isOpen onClose={onClose} onSubmit={save}
      description="Text, a table or a picture that several questions share. They always stay together in a paper."
      isLoading={isSubmitting || uploading} submitLabel="Save passage">
      <TextField id="passage-title" label="Title (students don't see it)" error={errors.title?.message} {...register("title")} />
      <div className="space-y-1.5">
        <Label htmlFor="passage-text">Passage</Label>
        <Textarea id="passage-text" rows={8} className="bg-secondary/50" aria-invalid={!!errors.passage} {...register("passage")} />
        {errors.passage
          ? <p className="text-xs text-destructive">{errors.passage.message}</p>
          : <p className="text-xs text-muted-foreground">For a table, write rows like <code>| Year | Sales |</code></p>}
      </div>
      <ImageField value={watch("image_url")} onBusy={setUploading}
        onChange={(url) => setValue("image_url", url, { shouldValidate: !!errors.passage })} />
    </ModalForm>
  )
}
