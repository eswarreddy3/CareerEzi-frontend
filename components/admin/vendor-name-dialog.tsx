"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { ModalForm } from "@/components/modal-form"
import { TextField } from "@/components/admin/text-field"
import { apiMessage } from "@/lib/admin-students"

const schema = z.object({ name: z.string().trim().min(1, "Enter the vendor's name").max(255) })

/** Add or rename a vendor. Stays open with the typed name when `onSave` fails. Mounted only while open. */
export function VendorNameDialog({ title, description, submitLabel, name = "", onSave, onClose }: {
  title: string; description?: string; submitLabel: string; name?: string
  onSave: (name: string) => Promise<void>; onClose: () => void
}) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema), defaultValues: { name },
  })
  const save = handleSubmit(async (values) => {
    try {
      await onSave(values.name)
    } catch (err) {
      toast.error(apiMessage(err, "Could not save"))
    }
  })
  return (
    <ModalForm title={title} description={description} isOpen onClose={onClose} onSubmit={save}
      isLoading={isSubmitting} submitLabel={submitLabel}>
      <TextField id="vendor-name" label="Vendor name" autoFocus maxLength={255} error={errors.name?.message} {...register("name")} />
    </ModalForm>
  )
}
