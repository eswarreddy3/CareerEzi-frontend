"use client"

// Student file upload. Super admin: each row names its college. Vendor: pass
// `college`, and every row goes there (backend app/services/student_import.py).
import { useRef, useState, type FormEvent } from "react"
import { FileText, Upload, X } from "lucide-react"
import { toast } from "sonner"
import { ModalForm } from "@/components/modal-form"
import { Label } from "@/components/ui/label"
import {
  NewBranchesReview, branchMapFor, newBranchKey, KEEP_NEW, type NewBranch,
} from "@/components/admin/new-branches-review"
import { invalidateBranches } from "@/lib/branches"
import api from "@/lib/api"

const COLUMNS = ["name", "email", "roll_number", "branch", "section", "passout_year"]
const SAMPLE = [
  ["Arjun Sharma", "arjun@example.com", "21CS001", "CSE", "A", "2027"],
  ["Priya Menon", "priya@example.com", "21EC042", "ECE", "B", "2028"],
  ["Rahul Kumar", "rahul@example.com", "21ME015", "MECH", "A", "2027"],
]

export function downloadSampleCsv(withCollege: boolean) {
  const extra = (v: string) => (withCollege ? [v] : [])
  const rows = [
    [...COLUMNS, ...extra("college")],
    ...SAMPLE.map((r) => [...r, ...extra("Sri Venkateswara Engineering College")]),
  ]
  const csv = rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n")
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }))
  const a = document.createElement("a")
  a.href = url
  a.download = "students_sample.csv"
  a.click()
  URL.revokeObjectURL(url)
}

const students = (n: number) => `${n} student${n !== 1 ? "s" : ""}`
const Code = ({ children }: { children: string }) => <code className="text-primary">{children}</code>

/** Mounted only while open. */
export function BulkUploadDialog({ url, college, onClose, onUploaded }: {
  url: string
  /** The one college this upload is for, and how many more students fit. */
  college?: { name: string; left: number }
  onClose: () => void
  onUploaded: () => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  // Branches the file would add (backend 409 `new_branches`) and what to do with each
  const [newBranches, setNewBranches] = useState<NewBranch[] | null>(null)
  const [branchChoice, setBranchChoice] = useState<Record<string, string>>({})
  const [problem, setProblem] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const pick = (f: File | null) => {
    setFile(f)
    setNewBranches(null)
    setProblem(null)
    if (!f && inputRef.current) inputRef.current.value = ""
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!file) { toast.error("Please select a CSV or XLSX file"); return }
    const formData = new FormData()
    formData.append("file", file)
    if (newBranches) {
      // Second submit, after the new branches were reviewed
      formData.append("confirm_branches", "1")
      formData.append("branch_map", JSON.stringify(branchMapFor(newBranches, branchChoice)))
    }
    setUploading(true)
    setProblem(null)
    try {
      const { data } = await api.post(url, formData)
      const skipped = data.skipped?.length ?? 0
      const emailFailed: string[] = data.email_failed ?? []
      const rowErrors: string[] = data.parse_errors ?? []
      toast[data.created ? "success" : "warning"](`${students(data.created)} created`, {
        description: skipped ? `${skipped} skipped (already registered, or a problem in the row)` : undefined,
      })
      if (rowErrors.length) {
        toast.warning(`${rowErrors.length} row${rowErrors.length !== 1 ? "s" : ""} not imported`, {
          description: rowErrors.slice(0, 3).join(" · ") + (rowErrors.length > 3 ? ` · and ${rowErrors.length - 3} more` : ""),
          duration: 15000,
        })
      }
      if (emailFailed.length) {
        // Usually the mail provider's daily limit — the accounts exist, only the email is missing
        toast.warning(`Login email failed for ${students(emailFailed.length)}`, {
          description: "They show “Login email failed” in the list. Use the key icon there to send it again.",
          duration: 15000,
        })
      }
      invalidateBranches()
      onUploaded()
      onClose()
    } catch (err: any) {
      const data = err?.response?.data
      if (err?.response?.status === 409 && data?.error === "new_branches") {
        // Nothing was created: show the new branches and let them be mapped or confirmed
        const rows: NewBranch[] = data.new_branches ?? []
        setNewBranches(rows)
        setBranchChoice(Object.fromEntries(rows.map((r) => [newBranchKey(r), KEEP_NEW])))
        return
      }
      const detail = Array.isArray(data?.details) ? data.details[0] : data?.details
      setProblem([data?.error || "Failed to upload file", detail].filter(Boolean).join(": "))
    } finally {
      setUploading(false)
    }
  }

  return (
    <ModalForm
      title={college ? "Upload Students" : "Bulk Upload Students"}
      description={college
        ? `Students are added to ${college.name}. You can add ${college.left.toLocaleString()} more.`
        : "Upload a CSV or XLSX file with student data."}
      isOpen
      // The result is only shown here, so it must not be closed before the answer arrives
      onClose={() => !uploading && onClose()}
      onSubmit={submit}
      isLoading={uploading}
      submitLabel={newBranches ? "Confirm branches & upload" : "Upload"}
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label className="text-foreground">File <span className="text-destructive">*</span></Label>
          <div
            className="rounded-lg border border-dashed border-border p-5 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
            onClick={() => inputRef.current?.click()}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => pick(e.target.files?.[0] ?? null)}
            />
            {file ? (
              <div className="flex items-center justify-center gap-2">
                <FileText className="h-5 w-5 text-primary flex-shrink-0" />
                <span className="text-sm text-foreground font-medium truncate max-w-[220px]">{file.name}</span>
                <button
                  type="button"
                  aria-label="Remove file"
                  className="text-muted-foreground hover:text-destructive transition-colors"
                  onClick={(e) => { e.stopPropagation(); pick(null) }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <Upload className="h-7 w-7 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Click to select a <span className="text-foreground font-medium">CSV</span> or <span className="text-foreground font-medium">XLSX</span> file</p>
              </>
            )}
          </div>
        </div>

        {problem && (
          <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2.5 text-sm text-danger">{problem}</p>
        )}

        {newBranches && newBranches.length > 0 && (
          <NewBranchesReview
            rows={newBranches}
            choice={branchChoice}
            onChoice={(k, v) => setBranchChoice((c) => ({ ...c, [k]: v }))}
          />
        )}

        <div className="rounded-lg bg-secondary/40 border border-border px-3 py-2.5 text-xs text-muted-foreground space-y-1">
          <p className="font-medium text-foreground">Required columns:</p>
          <p>
            {[...COLUMNS, ...(college ? [] : ["college"])].map((c, i) => (
              <span key={c}>{i > 0 && ", "}<Code>{c}</Code></span>
            ))}
          </p>
          <p className="mt-1">Each college&apos;s branch list is built from its students, so write branches the same way every time (e.g. <Code>CSE</Code>). Spelling is tidied automatically (<Code>cse</Code>, <Code>C.S.E</Code> → <Code>CSE</Code>); a branch the college doesn&apos;t have yet is shown for confirmation before anything is saved. Rows without a branch are skipped.</p>
          <p className="mt-1">
            {!college && "College must match the exact name in the system. "}
            Profile photo, DOB, phone, LinkedIn and GitHub are filled by the student during onboarding. Existing emails are skipped.
            {college && " Each new student gets their login details by email."}
          </p>
        </div>
      </div>
    </ModalForm>
  )
}
