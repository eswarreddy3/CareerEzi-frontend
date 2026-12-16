"use client"

import { useState, type FormEvent } from "react"
import { Download } from "lucide-react"
import { toast } from "sonner"
import { ModalForm } from "@/components/modal-form"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { errorText } from "@/lib/exams"
import api from "@/lib/api"

const TEMPLATE = [
  "category,topic,sub_topic,difficulty,passage,question,option_a,option_b,option_c,option_d,option_e,option_f,correct_option,keep_option_order,explanation,image_url",
  "Quantitative,Percentages,,Easy,,What is 20% of 150?,20,25,30,35,,,C,,20/100 x 150 = 30,",
  'Verbal,Reading Comprehension,,Medium,"Write the passage here. Repeat the same text for each of its questions.",What is the main idea?,First idea,Second idea,Both A and B,None of these,,,A,yes,,',
].join("\n")

export interface RowNote { row: number; question: string; reason: string }
interface Result { added: number; skipped: RowNote[]; errors: RowNote[] }

export function Notes({ title, rows, unit = "Row" }: { title: string; rows: RowNote[]; unit?: string }) {
  if (!rows.length) return null
  return (
    <div className="space-y-1">
      <p className="text-sm font-medium text-foreground">{title} ({rows.length})</p>
      <ul className="max-h-40 overflow-y-auto rounded-lg border border-border divide-y divide-border text-xs">
        {rows.map((r) => (
          <li key={r.row} className="px-3 py-2">
            <span className="text-foreground">{unit} {r.row}: {r.reason}</span>
            <span className="block truncate text-muted-foreground">{r.question}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Mounted only while open. */
export function UploadQuestionsDialog({ onClose, onUploaded }: { onClose: () => void; onUploaded: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<Result | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (result) return onClose()
    if (!file) { toast.error("Choose a CSV file"); return }
    const body = new FormData()
    body.append("file", file)
    setUploading(true)
    try {
      const { data } = await api.post("/exam-bank/questions/upload", body)
      setResult(data)
      onUploaded()
    } catch (err) {
      toast.error(errorText(err, "Could not upload the file"))
    } finally {
      setUploading(false)
    }
  }

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob(["﻿" + TEMPLATE], { type: "text/csv" }))
    const a = document.createElement("a")
    a.href = url
    a.download = "exam_questions_template.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <ModalForm title="Upload Questions" isOpen onClose={() => !uploading && onClose()} onSubmit={submit}
      isLoading={uploading} submitLabel={result ? "Done" : "Upload"}>
      {result ? (
        <div className="space-y-4">
          <p className="text-sm text-foreground">
            <span className="font-semibold">{result.added}</span> question{result.added === 1 ? "" : "s"} added.
          </p>
          <Notes title="Not added: fix and upload again" rows={result.errors} />
          <Notes title="Skipped" rows={result.skipped} />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="questions-file">CSV file</Label>
            <Input id="questions-file" type="file" accept=".csv" className="bg-secondary/50"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <Button type="button" variant="outline" size="sm" className="border-border" onClick={downloadTemplate}>
            <Download className="h-4 w-4 mr-2" />Download template
          </Button>
          <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
            <li>Category is Quantitative, Logical, Verbal or Technical.</li>
            <li>Use 2 to 6 options. <code>correct_option</code> is a letter, A to F.</li>
            <li>Questions with the same <code>passage</code> text share it.</li>
            <li>Up to 2,000 questions per file. Questions you already have are skipped.</li>
          </ul>
        </div>
      )}
    </ModalForm>
  )
}
