"use client"

import { useEffect, useState, type FormEvent } from "react"
import { AlertTriangle, ArrowRight, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { ModalForm } from "@/components/modal-form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import api from "@/lib/api"
import { invalidateBranches } from "@/lib/branches"
import { BranchSelect } from "@/components/admin/branch-select"

export interface EditableStudent {
  id: number
  name: string
  email: string
  phone?: string | null
  college_id: number | null
  college_name: string | null
  branch: string | null
  section?: string | null
  roll_number: string | null
  passout_year?: number | null
}

interface CollegeSide {
  id: number
  name: string
  is_active: boolean
  package: string | null
  ai_feature_keys: string[]
  domains: "all" | number
  courses: "all" | number
}

interface TransferImpact {
  from: CollegeSide | null
  to: CollegeSide
  cancel_drive_registrations: number
  cancel_edit_requests: number
  move_off_campus_pending: number
  clear_drive_target: boolean
  posts_stay: number
  applications_stay: number
}

const SECTIONS = ["A", "B", "C", "D", "E", "F"]
const YEARS = ["2024", "2025", "2026", "2027", "2028", "2029", "2030"]
const AI_LABELS: Record<string, string> = {
  ai_coach: "Saarthi coach",
  mock_interview: "Mock interview",
  job_assist: "Job Assist",
  exam_ai: "Exam AI marking",
}

/** Keep the student's current value selectable even if it isn't in the standard list. */
function withCurrent(list: string[], current: string) {
  return current && !list.includes(current) ? [current, ...list] : list
}

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`
}

function access(side: CollegeSide | null) {
  if (!side) return "—"
  const ai = side.ai_feature_keys.length
    ? side.ai_feature_keys.map((k) => AI_LABELS[k] ?? k).join(", ")
    : "No AI"
  const domains = side.domains === "all" ? "all domains" : plural(side.domains, "domain")
  const courses = side.courses === "all" ? "all courses" : plural(side.courses, "course")
  return `${side.package ?? "No plan"} · ${domains} · ${courses} · ${ai}`
}

export function EditStudentDialog({
  student,
  colleges,
  onClose,
  onSaved,
}: {
  student: EditableStudent | null
  colleges: { id: number; name: string }[]
  onClose: () => void
  onSaved: () => void
}) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [roll, setRoll] = useState("")
  const [branch, setBranch] = useState("")
  const [section, setSection] = useState("")
  const [year, setYear] = useState("")
  const [collegeId, setCollegeId] = useState("")
  const [impact, setImpact] = useState<TransferImpact | null>(null)
  const [impactLoading, setImpactLoading] = useState(false)
  const [confirmEmail, setConfirmEmail] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!student) return
    setName(student.name)
    setEmail(student.email)
    setPhone(student.phone ?? "")
    setRoll(student.roll_number ?? "")
    setBranch(student.branch ?? "")
    setSection(student.section ?? "")
    setYear(student.passout_year ? String(student.passout_year) : "")
    setCollegeId(student.college_id ? String(student.college_id) : "")
    setImpact(null)
    setConfirmEmail("")
  }, [student])

  const moving = !!student && !!collegeId && collegeId !== String(student.college_id ?? "")

  // Load the preview whenever a different college is picked
  useEffect(() => {
    if (!student || !moving) { setImpact(null); return }
    let cancelled = false
    setImpactLoading(true)
    setConfirmEmail("")
    api.post(`/super-admin/students/${student.id}/transfer-preview`, { college_id: Number(collegeId) })
      .then((r) => { if (!cancelled) setImpact(r.data.impact) })
      .catch((err) => {
        if (!cancelled) toast.error(err?.response?.data?.error || "Could not load the move preview")
      })
      .finally(() => { if (!cancelled) setImpactLoading(false) })
    return () => { cancelled = true }
  }, [student, moving, collegeId])

  const confirmed = !moving || confirmEmail.trim().toLowerCase() === student?.email.toLowerCase()

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!student) return
    if (moving && !impact) { toast.error("Wait for the move preview to load"); return }
    if (!confirmed) { toast.error("Type the student's current email to confirm the move"); return }
    setSaving(true)
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        roll_number: roll.trim(),
        branch,
        section,
        passout_year: year ? Number(year) : null,
      }
      if (moving) {
        payload.college_id = Number(collegeId)
        payload.confirm_transfer = confirmEmail.trim()
      }
      const res = await api.patch(`/super-admin/students/${student.id}`, payload)
      toast.success(
        moving ? `${name.trim()} moved to ${impact?.to.name}` : "Student updated",
        res.data.transfer?.cancel_drive_registrations
          ? { description: `${plural(res.data.transfer.cancel_drive_registrations, "upcoming drive registration")} removed` }
          : undefined,
      )
      if (res.data.email_sent === false) {
        toast.warning("The login email could not be sent to the new address", {
          description: "Use the resend button (key icon) on the student to send it again.",
        })
      } else if (res.data.email_sent) {
        toast.info("New login details are on the way to the new email")
      }
      invalidateBranches()   // a new branch or a transfer changes the lists
      onSaved()
      onClose()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.response?.data?.error || "Failed to update student")
    } finally {
      setSaving(false)
    }
  }

  const fieldClass = "bg-secondary/50 border-border text-foreground"

  return (
    <ModalForm
      title="Edit Student"
      description={student ? `Currently at ${student.college_name ?? "no college"}` : undefined}
      isOpen={!!student}
      onClose={onClose}
      onSubmit={handleSubmit}
      isLoading={saving}
      submitLabel={moving ? "Move & Save" : "Save Changes"}
      submitClassName={moving ? "bg-warning hover:bg-warning/90 text-white" : undefined}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-foreground">Full Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} required />
          </div>
          <div className="space-y-1.5">
            <Label className="text-foreground">Email</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldClass} required />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-foreground">Roll Number</Label>
            <Input value={roll} onChange={(e) => setRoll(e.target.value)} className={fieldClass} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-foreground">Phone</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} className={fieldClass} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-foreground">Branch</Label>
            {/* The college's branches (from its students); follows a transfer to another college. */}
            <BranchSelect
              value={branch}
              onChange={setBranch}
              collegeId={collegeId ? Number(collegeId) : null}
              needsCollege
              allowNew
              placeholder="Branch"
              className={fieldClass}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-foreground">Section</Label>
            <Select value={section} onValueChange={setSection}>
              <SelectTrigger className={`w-full ${fieldClass}`}><SelectValue placeholder="Section" /></SelectTrigger>
              <SelectContent>
                {withCurrent(SECTIONS, section).map((s) => <SelectItem key={s} value={s}>Section {s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-foreground">Passout Year</Label>
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger className={`w-full ${fieldClass}`}><SelectValue placeholder="Year" /></SelectTrigger>
              <SelectContent>
                {withCurrent(YEARS, year).map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-foreground">College</Label>
          <Select value={collegeId} onValueChange={setCollegeId}>
            <SelectTrigger className={`w-full ${fieldClass}`}><SelectValue placeholder="Select college" /></SelectTrigger>
            <SelectContent>
              {colleges.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          {moving && (
            <p className="text-xs text-muted-foreground">
              Changing the college moves the student. Check the branch and section exist at the new college.
            </p>
          )}
        </div>

        {moving && (
          <div className="rounded-xl border border-warning/30 bg-warning/10 p-3 space-y-3 text-sm">
            <div className="flex items-center gap-2 font-medium text-warning">
              <AlertTriangle className="h-4 w-4" />
              Moving this student to another college
            </div>

            {impactLoading || !impact ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Checking what changes…
              </div>
            ) : (
              <>
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-1.5 text-foreground font-medium">
                    {impact.from?.name ?? "No college"} <ArrowRight className="h-3 w-3" /> {impact.to.name}
                  </div>
                  <p className="text-soft-foreground">Now: {access(impact.from)}</p>
                  <p className="text-soft-foreground">After: {access(impact.to)}</p>
                  {!impact.to.is_active && (
                    <p className="text-danger">The new college is not active, so this student won't be able to log in until it is.</p>
                  )}
                </div>

                <ul className="list-disc pl-5 space-y-0.5 text-xs text-soft-foreground">
                  <li>Progress, points, streaks, certificates, Career Profile and resumes move with the student.</li>
                  <li>Content the new college's plan doesn't include is hidden. The student's progress in it is kept.</li>
                  <li>The old college admin and branch admin lose access straight away.</li>
                  {impact.cancel_drive_registrations > 0 && (
                    <li className="text-warning">{plural(impact.cancel_drive_registrations, "upcoming drive registration")} at the old college will be removed.</li>
                  )}
                  {impact.cancel_edit_requests > 0 && (
                    <li className="text-warning">{plural(impact.cancel_edit_requests, "pending academic edit request")} will be cancelled.</li>
                  )}
                  {impact.move_off_campus_pending > 0 && (
                    <li>{plural(impact.move_off_campus_pending, "pending off-campus placement report")} will go to the new college for review.</li>
                  )}
                  {impact.clear_drive_target && <li>Their Saarthi drive target will be cleared.</li>}
                  {(impact.posts_stay > 0 || impact.applications_stay > 0) && (
                    <li>
                      {[
                        impact.posts_stay > 0 && plural(impact.posts_stay, "feed post"),
                        impact.applications_stay > 0 && plural(impact.applications_stay, "job application"),
                      ].filter(Boolean).join(" and ")}{" "}
                      stay with the old college as history.
                    </li>
                  )}
                </ul>

                <div className="space-y-1.5">
                  <Label className="text-foreground text-xs">
                    Type <span className="font-mono">{student?.email}</span> to confirm
                  </Label>
                  <Input
                    value={confirmEmail}
                    onChange={(e) => setConfirmEmail(e.target.value)}
                    placeholder={student?.email}
                    autoComplete="off"
                    className={fieldClass}
                  />
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </ModalForm>
  )
}
