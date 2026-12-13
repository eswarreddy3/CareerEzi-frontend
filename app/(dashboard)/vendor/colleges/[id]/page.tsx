"use client"

import { useCallback, useEffect, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft, Download, KeyRound, Moon, Pencil, Upload, Users, Zap } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { AdminStatCard } from "@/components/admin-stat-card"
import { DataTable, type Column } from "@/components/data-table"
import type { SortState } from "@/components/sort-button"
import { ModalForm } from "@/components/modal-form"
import { BranchSelect } from "@/components/admin/branch-select"
import { BulkUploadDialog, downloadSampleCsv } from "@/components/admin/bulk-upload-dialog"
import { CollegeAccess } from "@/components/vendor/college-access"
import { TextField } from "@/components/admin/text-field"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import api from "@/lib/api"
import { invalidateBranches } from "@/lib/branches"
import { apiMessage, welcomeLabel, WELCOME_TONE_CLASS, type WelcomeStatus } from "@/lib/admin-students"
import { formatDuration } from "@/lib/time-spent"
import { placesLeft, type MyCollege } from "@/lib/vendors"
import { cn } from "@/lib/utils"

interface Student extends WelcomeStatus {
  id: number
  name: string
  email: string
  branch: string | null
  section: string | null
  roll_number: string | null
  passout_year: number | null
  points: number
  streak: number
  is_active: boolean
  is_inactive: boolean
  last_active: string | null
  can_edit: boolean
  lessons_completed: number
  mcq_attempts: number
  mcq_accuracy: number
  coding_solved: number
  assignments_completed: number
  assignment_avg_score: number
  time_week_seconds: number
}

const STATUSES = { all: "All students", active: "Active", inactive: "Inactive", pending: "Not logged in yet" }

function activity(s: Student) {
  if (!s.is_active) return { text: "Account off", tone: "text-danger" }
  if (!s.last_active) return { text: "Never", tone: "text-muted-foreground" }
  const days = Math.floor((Date.now() - new Date(s.last_active).getTime()) / 864e5)
  return {
    text: days < 1 ? "In the last day" : days === 1 ? "Yesterday" : `${days} days ago`,
    tone: s.is_inactive ? "text-danger" : "text-success",
  }
}

const muted = (v: string | number | null) => <span className="text-sm text-muted-foreground">{v || "—"}</span>

const columns: Column<Student>[] = [
  {
    key: "name", header: "Student", sortable: true,
    render: (s) => {
      const w = welcomeLabel(s)
      return (
        <div>
          <p className="text-sm font-medium text-foreground">{s.name}</p>
          <p className="text-xs text-muted-foreground">{s.email}</p>
          {w && <p className={cn("text-[11px] mt-0.5", WELCOME_TONE_CLASS[w.tone])}>{w.text}</p>}
        </div>
      )
    },
  },
  { key: "roll_number", header: "Roll No", sortable: true, render: (s) => muted(s.roll_number) },
  {
    key: "branch", header: "Branch", sortable: true,
    render: (s) => muted([s.branch, s.section, s.passout_year].filter(Boolean).join(" · ")),
  },
  {
    key: "points", header: "Points", sortable: true, firstDir: "desc",
    render: (s) => (
      <div>
        <p className="text-sm text-foreground">{s.points.toLocaleString()}</p>
        <p className="text-xs text-muted-foreground whitespace-nowrap">{s.streak} day streak</p>
      </div>
    ),
  },
  {
    key: "progress", header: "Progress",
    render: (s) => (
      <div className="text-xs text-muted-foreground whitespace-nowrap">
        <p>{s.lessons_completed} lessons · {s.coding_solved} coding solved</p>
        <p>
          MCQ {s.mcq_attempts ? `${s.mcq_accuracy}% of ${s.mcq_attempts}` : "none"} · Assignments{" "}
          {s.assignments_completed ? `${s.assignment_avg_score}% avg` : "none"}
        </p>
      </div>
    ),
  },
  {
    key: "last_active", header: "Last active", sortable: true, firstDir: "desc",
    render: (s) => {
      const a = activity(s)
      return (
        <div className="whitespace-nowrap">
          <p className={cn("text-sm", a.tone)}>{a.text}</p>
          <p className="text-xs text-muted-foreground">{formatDuration(s.time_week_seconds)} this week</p>
        </div>
      )
    },
  },
]

const studentSchema = (emailFixed: boolean) => z.object({
  name: z.string().trim().min(1, "Enter a name").max(255),
  email: emailFixed ? z.string() : z.string().trim().toLowerCase().email("Enter a valid email"),
  roll_number: z.string().trim().max(50),
  branch: z.string().min(1, "Select a branch"),
  section: z.string().trim().max(50),
  passout_year: z.string().trim().regex(/^(20\d\d)?$/, "Use a year like 2027"),
})

/** Correct a student this vendor added. Mounted only while open. */
function EditDialog({ student, collegeId, onClose, onSaved }: {
  student: Student; collegeId: number; onClose: () => void; onSaved: () => void
}) {
  const { register, control, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<z.infer<ReturnType<typeof studentSchema>>>({
    resolver: zodResolver(studentSchema(student.onboarded)),
    defaultValues: {
      name: student.name, email: student.email, roll_number: student.roll_number ?? "",
      branch: student.branch ?? "", section: student.section ?? "", passout_year: String(student.passout_year ?? ""),
    },
  })
  const emailChanged = watch("email").trim().toLowerCase() !== student.email

  const save = handleSubmit(async (values) => {
    try {
      const res = await api.patch(`/vendor/students/${student.id}`, values)
      if (res.data.email_sent === false) toast.warning("Saved, but the login email could not be sent. Use the key icon to send it again.")
      else toast.success(res.data.email_sent ? "Saved. Login details are on the way to the new email." : "Changes saved")
      invalidateBranches()   // the college's list is built from its students
      onSaved()
      onClose()
    } catch (err) {
      toast.error(apiMessage(err, "Could not save"))
    }
  })

  return (
    <ModalForm title="Edit Student" isOpen onClose={onClose} onSubmit={save} isLoading={isSubmitting} submitLabel="Save">
      <TextField id="edit-name" label="Full Name" error={errors.name?.message} {...register("name")} />
      <TextField id="edit-email" label="Email" type="email" error={errors.email?.message}
        hint={student.onboarded ? "The email can't be changed once the student has signed in."
          : emailChanged ? "New login details will be sent to this address." : undefined}
        {...(student.onboarded ? { value: student.email, disabled: true } : register("email"))} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TextField id="edit-roll_number" label="Roll Number" error={errors.roll_number?.message} {...register("roll_number")} />
        <div className="space-y-1.5">
          <Label>Branch</Label>
          <Controller control={control} name="branch" render={({ field }) => (
            <BranchSelect value={field.value} onChange={field.onChange} collegeId={collegeId} className="bg-secondary/50 border-border" />
          )} />
          {errors.branch && <p className="text-xs text-destructive">{errors.branch.message}</p>}
        </div>
        <TextField id="edit-section" label="Section" error={errors.section?.message} {...register("section")} />
        <TextField id="edit-passout_year" label="Passout Year" inputMode="numeric" maxLength={4}
          error={errors.passout_year?.message} {...register("passout_year")} />
      </div>
    </ModalForm>
  )
}

function Filter({ label, value, options, onChange }: {
  label: string; value: string; options: Record<string, string>; onChange: (v: string) => void
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full sm:w-48 bg-secondary/50 border-border" aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>
        {Object.entries(options).map(([k, text]) => <SelectItem key={k} value={k}>{text}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

const TABS = { students: "Students", access: "Access" } as const

const NO_FILTERS = { status: "all", branch: "all", section: "all", mine: false }

export default function VendorCollegePage() {
  const id = Number(useParams<{ id: string }>().id)
  const [college, setCollege] = useState<MyCollege | null>(null)
  const [failed, setFailed] = useState<"missing" | "error" | null>(null)
  const [students, setStudents] = useState<Student[]>([])
  const [options, setOptions] = useState<{ branches: string[]; sections: string[] }>({ branches: [], sections: [] })
  const [loading, setLoading] = useState(true)
  const [paging, setPaging] = useState({ page: 1, pages: 1, total: 0, size: 25 })
  const [sort, setSort] = useState<SortState>({ key: "points", dir: "desc" })
  const [filters, setFilters] = useState(NO_FILTERS)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [tab, setTab] = useState<keyof typeof TABS>("students")
  const [uploading, setUploading] = useState(false)
  const [editing, setEditing] = useState<Student | null>(null)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)
  // Refetches with the page and filters of that moment, not of when an action started
  const [reloads, setReloads] = useState(0)
  const reloadStudents = useCallback(() => setReloads((n) => n + 1), [])
  const { page, size } = paging
  const toPage = (p: number) => setPaging((s) => ({ ...s, page: p }))

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); toPage(1) }, 300)
    return () => clearTimeout(t)
  }, [searchInput])

  const loadCollege = useCallback(() => {
    api.get(`/vendor/colleges/${id}`)
      .then((r) => { setCollege(r.data); setFailed(null) })
      .catch((err) => {
        if (err?.response?.status === 404) { setFailed("missing"); return }
        setFailed("error")
        toast.error("Could not load the college details")
      })
  }, [id])

  useEffect(() => { loadCollege() }, [loadCollege])
  useEffect(() => {
    const request = new AbortController()     // a newer request replaces this one
    setLoading(true)
    api.get(`/vendor/colleges/${id}/students`, {
      signal: request.signal,
      params: {
        page, per_page: size, sort: sort.key, order: sort.dir, search: search || undefined,
        status: filters.status === "all" ? undefined : filters.status,
        branch: filters.branch === "all" ? undefined : filters.branch,
        section: filters.section === "all" ? undefined : filters.section,
        mine: filters.mine ? 1 : undefined,
      },
    }).then(({ data }) => {
      if (request.signal.aborted) return
      setStudents(data.students)
      setOptions(data.filter_options)
      // An edit can empty the last page: step back to the last one that exists
      setPaging((s) => ({ ...s, pages: data.pages, total: data.total, page: Math.min(s.page, Math.max(data.pages, 1)) }))
      setLoading(false)
    }).catch(() => {
      if (request.signal.aborted) return
      toast.error("Failed to load students")
      setLoading(false)
    })
    return () => request.abort()
  }, [id, page, size, sort, search, filters, reloads])

  const setFilter = (change: Partial<typeof filters>) => { setFilters((f) => ({ ...f, ...change })); toPage(1) }

  const resend = (s: Student) => setConfirm({
    title: "Send new login details?", label: "Send", tone: "success",
    text: `${s.name} gets a new temporary password at ${s.email}. Any earlier one stops working.`,
    run: async () => {
      setConfirm(null)
      try {
        const res = await api.post(`/vendor/students/${s.id}/resend-welcome`)
        toast.success(res.data.message ?? "New login details are on the way")
        reloadStudents()
      } catch (err) {
        toast.error(apiMessage(err, "Could not send the login details"))
      }
    },
  })

  const back = (
    <Link href="/vendor" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="h-4 w-4 mr-1" />My Colleges
    </Link>
  )
  // A failed refresh keeps the page that is already open; only "not yours" closes it
  if (failed === "missing" || (failed && !college)) {
    return (
      <div className="space-y-4">
        {back}
        <p className="text-muted-foreground">
          {failed === "missing" ? "This college isn't available to you." : "This college could not be loaded. Please refresh the page."}
        </p>
      </div>
    )
  }
  if (!college) return <div className="space-y-6">{back}<Skeleton className="h-10 w-72" /><Skeleton className="h-28 w-full" /><Skeleton className="h-96 w-full" /></div>

  const left = placesLeft(college)
  const asOptions = (all: string, values: string[]) => ({ all, ...Object.fromEntries(values.map((v) => [v, v])) })

  return (
    <div className="space-y-6">
      {back}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold font-serif text-foreground">{college.name}</h1>
          {college.location && <p className="text-muted-foreground mt-1">{college.location}</p>}
        </div>
        {college.can_upload && (
          <div className="sm:text-right">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="border-border" onClick={() => downloadSampleCsv(false)}><Download className="h-4 w-4 mr-2" />Sample CSV</Button>
              <Button disabled={!left || !college.is_active} onClick={() => setUploading(true)}><Upload className="h-4 w-4 mr-2" />Upload Students</Button>
            </div>
            <p className={cn("text-xs mt-1.5", left ? "text-muted-foreground" : "text-warning")}>
              {!college.is_active ? "This college is not active yet"
                : left ? `${left.toLocaleString()} of ${college.student_limit.toLocaleString()} left`
                : `All ${college.student_limit.toLocaleString()} used. Ask CareerEzi to raise your limit.`}
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard index={0} icon={Users} label="Students" value={college.students.total.toLocaleString()} />
        <AdminStatCard index={2} icon={Zap} label="Active" value={college.students.active.toLocaleString()} />
        <AdminStatCard index={3} icon={Moon} label="Inactive" value={college.students.inactive.toLocaleString()} />
        <AdminStatCard index={1} icon={KeyRound} label="Not logged in yet" value={college.students.not_logged_in.toLocaleString()} />
      </div>

      <div className="inline-flex rounded-lg border border-border bg-secondary/30 p-1">
        {(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}
            className={cn("rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
              tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
            {TABS[t]}
          </button>
        ))}
      </div>

      {tab === "access" && <CollegeAccess collegeId={id} />}

      {/* Hidden, not removed: the table keeps its search text and place */}
      <div className={cn("space-y-6", tab !== "students" && "hidden")}>
      <GlassCard className="p-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
        <Filter label="Status" value={filters.status} options={STATUSES} onChange={(status) => setFilter({ status })} />
        <Filter label="Branch" value={filters.branch} options={asOptions("All branches", options.branches)} onChange={(branch) => setFilter({ branch })} />
        <Filter label="Section" value={filters.section} options={asOptions("All sections", options.sections)} onChange={(section) => setFilter({ section })} />
        {(college.used > 0 || filters.mine) && (
          <label htmlFor="mine" className="flex items-center gap-2 text-sm text-soft-foreground cursor-pointer">
            <Checkbox id="mine" checked={filters.mine} onCheckedChange={(v) => setFilter({ mine: v === true })} />
            Added by us
          </label>
        )}
      </GlassCard>

      <GlassCard>
        <DataTable
          columns={columns}
          data={students}
          keyField="id"
          searchPlaceholder="Search by name, email or roll no..."
          isLoading={loading}
          emptyMessage="No students found"
          itemLabel="students"
          server={{
            page, pages: paging.pages, total: paging.total, pageSize: size,
            onPageChange: toPage,
            onPageSizeChange: (n) => setPaging((s) => ({ ...s, size: n, page: 1 })),
            sort,
            onSortChange: (next) => { setSort(next); toPage(1) },
            onSearchChange: setSearchInput,
          }}
          actions={(s) => s.can_edit && (
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" title="Edit student" aria-label={`Edit ${s.name}`}
                className="h-7 px-2 text-muted-foreground hover:text-primary" onClick={() => setEditing(s)}>
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              {!s.onboarded && s.is_active && (
                <Button size="sm" variant="ghost" title="Resend login details" aria-label={`Resend login details to ${s.name}`}
                  className="h-7 px-2 text-muted-foreground hover:text-warning" onClick={() => resend(s)}>
                  <KeyRound className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          )}
        />
      </GlassCard>
      </div>

      {uploading && (
        <BulkUploadDialog
          url={`/vendor/colleges/${id}/students/upload`}
          college={{ name: college.name, left }}
          onClose={() => setUploading(false)}
          onUploaded={() => { loadCollege(); reloadStudents() }}
        />
      )}
      {editing && (
        <EditDialog student={editing} collegeId={id} onClose={() => setEditing(null)} onSaved={reloadStudents} />
      )}
      <ConfirmDialog confirm={confirm} onClose={() => setConfirm(null)} />
    </div>
  )
}
