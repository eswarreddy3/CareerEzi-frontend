"use client"

import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { ModalForm } from "@/components/modal-form"
import { TextField } from "@/components/admin/text-field"
import { Label } from "@/components/ui/label"
import { NumberInput } from "@/components/exams/number-input"
import { errorText, fromLocalInput } from "@/lib/exams"
import api from "@/lib/api"

export type StudentAction = "time" | "allow"

/** Extra time, a late start or a retake for one student. Mounted only while open. */
export function StudentExamDialog({ url, name, status, action, closed, onClose, onDone }: {
  /** /exam-live/exams/<id>/students/<user id> */
  url: string
  name: string
  status: "not_started" | "in_progress" | "submitted"
  action: StudentAction
  /** The exam's closing time has passed */
  closed: boolean
  onClose: () => void
  onDone: () => void
}) {
  const [minutes, setMinutes] = useState<number | null>(10)
  const [until, setUntil] = useState("")
  const [saving, setSaving] = useState(false)
  const writing = status === "in_progress", retake = status === "submitted"

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (action === "time" ? minutes === null : closed && !until) {
      toast.error(action === "time" ? "Enter the minutes" : "Choose until when they can start")
      return
    }
    setSaving(true)
    try {
      const { data } = action === "time"
        ? await api.post(`${url}/extra-time`, { minutes })
        : await api.post(`${url}/allow`, { open_until: fromLocalInput(until) })
      toast.success(data.message)
      onDone()
      onClose()
    } catch (err) {
      toast.error(errorText(err, "Could not save. Please try again."))
      setSaving(false)
    }
  }

  return action === "time" ? (
    <ModalForm title={`Extra time for ${name}`} isOpen onClose={onClose} onSubmit={save} isLoading={saving} submitLabel="Give extra time"
      description={writing ? "Added to the time they have left, within half a minute." : "They get this on top of the normal time when they start. It replaces any extra time set before; 0 removes it."}>
      <div className="space-y-1.5">
        <Label htmlFor="extra-minutes">Minutes (up to 120)</Label>
        <NumberInput id="extra-minutes" className="bg-secondary/50" value={minutes} onChange={setMinutes} />
      </div>
    </ModalForm>
  ) : (
    <ModalForm title={retake ? `Let ${name} take it again?` : `Let ${name} start late?`} isOpen onClose={onClose} onSubmit={save} isLoading={saving}
      submitLabel={retake ? "Allow retake" : "Allow late start"}
      description={retake ? "A new attempt with the full time. Their present marks count until they start it; after that only the new attempt counts."
        : "They get the full time from when they start. Results open after they have finished."}>
      <TextField id="open-until" label={closed ? "Can start until" : "Can start until (empty = until the exam closes)"} type="datetime-local"
        value={until} onChange={(e) => setUntil(e.target.value)} />
    </ModalForm>
  )
}
