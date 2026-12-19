"use client"

import { useState } from "react"
import { ModalForm } from "@/components/modal-form"
import type { ExamDetail } from "@/lib/exams"
import api from "@/lib/api"
import { cn } from "@/lib/utils"

/** Close an open exam now: only for new starts, or for everyone who is writing too. Mounted only while open. */
export function CloseExamDialog({ exam, busy, run, onClose }: {
  exam: ExamDetail
  busy: boolean
  run: (request: Promise<{ data: ExamDetail }>, done: string) => Promise<boolean>
  onClose: () => void
}) {
  const writing = exam.started - exam.finished
  const closed = exam.phase === "ended"                 // only those still writing are left
  const [endAll, setEndAll] = useState(closed)
  const choices = [
    ...(closed ? [] : [{ all: false, title: "Stop new starts", text: writing ? "Students who are writing finish with their full time." : "Nobody can start from now on." }]),
    ...(writing ? [{ all: true, title: "End for everyone now", text: `${writing === 1 ? "1 student is" : `${writing} students are`} still writing. Their papers are submitted with the answers they have given, within about a minute. Late starts and retakes not used yet are taken back. This can't be undone.` }] : []),
  ]
  return (
    <ModalForm title={closed ? "End the exam for everyone?" : "Close the exam now?"} isOpen onClose={onClose} isLoading={busy}
      submitLabel={endAll ? "End for everyone" : "Close exam"} submitClassName="flex-1 bg-danger text-white hover:bg-danger/90"
      description="A closed exam can't be opened again. To give it on another date, use Conduct again."
      onSubmit={async (e) => {
        e.preventDefault()
        await run(api.post(`/exam-manage/exams/${exam.id}/close`, { end_all: endAll, version: exam.version }), endAll ? "Exam ended. Papers are being submitted" : "Exam closed")
        onClose()
      }}>
      <div role="radiogroup" aria-label="How to close it" className="space-y-2">
        {choices.map((c) => (
          <label key={c.title} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors",
            endAll === c.all ? "border-primary bg-primary/5" : "border-border hover:border-primary/40")}>
            <input type="radio" name="close-how" className="mt-1 accent-primary" checked={endAll === c.all} onChange={() => setEndAll(c.all)} />
            <span>
              <span className="block text-sm font-medium text-foreground">{c.title}</span>
              <span className="block text-xs text-muted-foreground">{c.text}</span>
            </span>
          </label>
        ))}
      </div>
      {endAll && exam.settings.results_open !== "manual" && (
        <p className="text-sm text-warning">Students can see their results{exam.settings.show_answers && " and the correct answers"} as soon as everything is marked, because of this exam&apos;s rules.</p>
      )}
    </ModalForm>
  )
}
