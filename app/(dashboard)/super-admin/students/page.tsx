"use client"

import { useState, useEffect, useCallback, useRef, type FormEvent } from "react"
import { Plus, Upload, UserCheck, UserX, Trash2, Download, KeyRound, Pencil, X } from "lucide-react"
import { toast } from "sonner"
import { GlassCard } from "@/components/glass-card"
import { ModalForm } from "@/components/modal-form"
import { DataTable, type Column } from "@/components/data-table"
import type { SortState } from "@/components/sort-button"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { cn } from "@/lib/utils"
import api from "@/lib/api"
import { EditStudentDialog } from "@/components/admin/edit-student-dialog"
import { BranchSelect } from "@/components/admin/branch-select"
import { BulkUploadDialog, downloadSampleCsv } from "@/components/admin/bulk-upload-dialog"
import { FilterSelect } from "@/components/admin/filter-select"
import { invalidateBranches, useBranches, withCurrent } from "@/lib/branches"
import { apiMessage, welcomeLabel, WELCOME_TONE_CLASS, type WelcomeStatus } from "@/lib/admin-students"

interface Student {
  id: number
  name: string
  email: string
  phone: string | null
  college_id: number | null
  college_name: string | null
  branch: string | null
  section: string | null
  roll_number: string | null
  passout_year: number | null
  is_active: boolean
  onboarded: boolean
  last_active: string | null
  is_inactive: boolean
  streak: number
  points: number
  /** Vendor who uploaded the student; only the super admin ever sees this. */
  added_by_vendor: string | null
  welcome_requested_at?: WelcomeStatus["welcome_requested_at"]
  welcome_sent_at?: WelcomeStatus["welcome_sent_at"]
  welcome_error?: WelcomeStatus["welcome_error"]
}

interface College {
  id: number
  name: string
}

const STATUS_OPTIONS = [
  { value: "active", label: "Active (last 3 days)" },
  { value: "inactive", label: "Inactive (3+ days)" },
  { value: "onboarded", label: "Onboarded" },
  { value: "pending", label: "Not onboarded" },
  { value: "disabled", label: "Account disabled" },
]

type StudentAction = { type: "activate" | "deactivate" | "delete"; student: Student }

function formatLastActive(iso: string | null): string {
  if (!iso) return "Never"
  const d = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 60) return diffMins <= 1 ? "Just now" : `${diffMins}m ago`
  const diffHrs = Math.floor(diffMins / 60)
  if (diffHrs < 24) return `${diffHrs}h ago`
  const diffDays = Math.floor(diffHrs / 24)
  if (diffDays === 1) return "Yesterday"
  return `${diffDays}d ago`
}

export default function SuperAdminStudentsPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [colleges, setColleges] = useState<College[]>([])
  const [loading, setLoading] = useState(true)
  const [collegeFilter, setCollegeFilter] = useState("all")
  const [branchFilter, setBranchFilter] = useState("all")
  const [sectionFilter, setSectionFilter] = useState("all")
  const [yearFilter, setYearFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [options, setOptions] = useState<{ sections: string[]; passout_years: number[] }>({ sections: [], passout_years: [] })
  const { names: branchNames } = useBranches(collegeFilter === "all" ? null : Number(collegeFilter))
  const lastRequest = useRef(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [sort, setSort] = useState<SortState>({ key: "created_at", dir: "desc" })
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedCollegeId, setSelectedCollegeId] = useState("")
  const [selectedBranch, setSelectedBranch] = useState("")
  const [selectedSection, setSelectedSection] = useState("")
  const [selectedPassoutYear, setSelectedPassoutYear] = useState("")
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false)
  const [actionLoading, setActionLoading] = useState<number | null>(null)
  const [confirm, setConfirm] = useState<StudentAction | null>(null)
  const [editing, setEditing] = useState<Student | null>(null)

  // Debounce typing; any filter change goes back to page 1
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1) }, 300)
    return () => clearTimeout(t)
  }, [searchInput])

  const fetchStudents = useCallback(async () => {
    const request = ++lastRequest.current   // a slow older answer must not replace a newer one
    setLoading(true)
    try {
      const params: Record<string, string | number> = {
        page, per_page: pageSize, sort: sort.key, order: sort.dir,
      }
      if (collegeFilter !== "all") params.college_id = collegeFilter
      if (branchFilter !== "all") params.branch = branchFilter
      if (sectionFilter !== "all") params.section = sectionFilter
      if (yearFilter !== "all") params.passout_year = yearFilter
      if (statusFilter !== "all") params.status = statusFilter
      if (search) params.search = search
      const res = await api.get("/super-admin/students", { params })
      if (request !== lastRequest.current) return
      setOptions(res.data.filter_options ?? { sections: [], passout_years: [] })
      setStudents(res.data.students)
      setTotal(res.data.total)
      setPages(res.data.pages)
      // A delete can empty the last page — step back instead of showing nothing
      if (res.data.students.length === 0 && page > 1 && res.data.pages > 0) setPage(res.data.pages)
    } catch {
      if (request === lastRequest.current) toast.error("Failed to load students")
    } finally {
      if (request === lastRequest.current) setLoading(false)
    }
  }, [collegeFilter, branchFilter, sectionFilter, yearFilter, statusFilter, page, pageSize, sort, search])

  useEffect(() => { fetchStudents() }, [fetchStudents])

  useEffect(() => {
    api.get("/super-admin/colleges", { params: { per_page: 100 } })
      .then((r) => setColleges(r.data.colleges))
      .catch(() => {})
  }, [])

  const pickCollege = (value: string) => {
    setCollegeFilter(value)
    // Branches, sections and years belong to the college
    setBranchFilter("all"); setSectionFilter("all"); setYearFilter("all")
    setPage(1)
  }
  const hasFilters = [collegeFilter, branchFilter, sectionFilter, yearFilter, statusFilter].some((f) => f !== "all")

  const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const data: Record<string, string | number> = Object.fromEntries(new FormData(form)) as Record<string, string>
    if (selectedCollegeId) data.college_id = Number(selectedCollegeId)
    if (selectedBranch.trim()) data.branch = selectedBranch.trim()
    if (selectedSection) data.section = selectedSection
    if (selectedPassoutYear) data.passout_year = Number(selectedPassoutYear)
    if (!selectedCollegeId) { toast.error("Please select a college"); return }
    if (!selectedBranch.trim()) { toast.error("Please select a branch"); return }
    if (!selectedSection) { toast.error("Please select a section"); return }
    if (!selectedPassoutYear) { toast.error("Please select a passout year"); return }
    setIsSubmitting(true)
    try {
      const res = await api.post("/super-admin/students", data)
      if (res.data.email_sent === false) {
        toast.warning("Student created, but the login email could not be sent", {
          description: "Use the resend button (key icon) on the student once the issue is fixed.",
        })
      } else {
        toast.success("Student created! Welcome email sent.")
      }
      invalidateBranches()   // a new branch joins the college's list
      setIsCreateOpen(false)
      setSelectedCollegeId("")
      setSelectedBranch("")
      setSelectedSection("")
      setSelectedPassoutYear("")
      form.reset()
      fetchStudents()
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to create student")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResendLogin = async (student: Student) => {
    if (!window.confirm(`Send ${student.name} new login details? They get a new temporary password at ${student.email}; any earlier one stops working.`)) return
    setActionLoading(student.id)
    try {
      const res = await api.post(`/super-admin/students/${student.id}/resend-welcome`)
      toast.success(res.data.message ?? "New login details are on the way")
      fetchStudents()
    } catch (err) {
      toast.error(apiMessage(err, "Failed to resend login details"))
    } finally {
      setActionLoading(null)
    }
  }

  const handleConfirmedAction = async () => {
    if (!confirm) return
    const { type, student } = confirm
    setConfirm(null)
    setActionLoading(student.id)
    try {
      if (type === "activate") {
        await api.patch(`/super-admin/students/${student.id}`, { is_active: true })
        toast.success(`${student.name} activated`)
        setStudents((prev) => prev.map((s) => s.id === student.id ? { ...s, is_active: true } : s))
      } else if (type === "deactivate") {
        await api.patch(`/super-admin/students/${student.id}`, { is_active: false })
        toast.success(`${student.name} deactivated`)
        setStudents((prev) => prev.map((s) => s.id === student.id ? { ...s, is_active: false } : s))
      } else if (type === "delete") {
        await api.delete(`/super-admin/students/${student.id}`)
        toast.success(`${student.name} deleted`)
        fetchStudents()
      }
    } catch {
      toast.error(`Failed to ${type} student`)
    } finally {
      setActionLoading(null)
    }
  }

  const confirmConfig = confirm ? {
    activate: {
      title: "Activate Student?",
      description: `"${confirm.student.name}" will regain access to the platform.`,
      actionLabel: "Activate",
      actionClass: "bg-success hover:bg-success/90 text-white",
    },
    deactivate: {
      title: "Deactivate Student?",
      description: `"${confirm.student.name}" will be blocked from logging in until reactivated.`,
      actionLabel: "Deactivate",
      actionClass: "bg-warning hover:bg-warning/90 text-white",
    },
    delete: {
      title: "Delete Student?",
      description: `This will permanently delete "${confirm.student.name}" (${confirm.student.email}) and all their data. This cannot be undone.`,
      actionLabel: "Delete",
      actionClass: "bg-danger hover:bg-danger/90 text-white",
    },
  }[confirm.type] : null

  const columns: Column<Student>[] = [
    {
      key: "name",
      header: "Name",
      sortable: true,
      render: (row) => (
        <div>
          <p className="text-sm font-medium text-foreground">{row.name}</p>
          <p className="text-xs text-muted-foreground">{row.email}</p>
        </div>
      ),
    },
    {
      key: "college_name",
      header: "College",
      sortable: true,
      render: (row) => (
        <div>
          <p className="text-sm text-muted-foreground">{row.college_name || "—"}</p>
          {row.added_by_vendor && <p className="text-xs text-muted-foreground">Added by {row.added_by_vendor}</p>}
        </div>
      ),
    },
    {
      key: "branch",
      header: "Branch",
      sortable: true,
      render: (row) => <span className="text-sm text-muted-foreground">{row.branch || "—"}</span>,
    },
    {
      key: "roll_number",
      header: "Roll No",
      sortable: true,
      render: (row) => <span className="text-sm text-muted-foreground">{row.roll_number || "—"}</span>,
    },
    {
      key: "points",
      header: "Points",
      sortable: true,
      firstDir: "desc",
      render: (row) => <span className="text-sm text-foreground">{row.points.toLocaleString()}</span>,
    },
    {
      key: "onboarded",
      header: "Onboarding",
      sortable: true,
      render: (row) => (
        <div>
        <Badge
          variant="outline"
          className={cn(
            "text-xs whitespace-nowrap",
            row.onboarded
              ? "bg-success/20 text-success border-success/30"
              : "bg-warning/20 text-warning border-warning/30"
          )}
        >
          {row.onboarded ? "Onboarded" : "Not Onboarded"}
        </Badge>
        {(() => {
          const w = welcomeLabel(row)
          return w ? (
            <p className={cn("text-[11px] mt-0.5 whitespace-nowrap", WELCOME_TONE_CLASS[w.tone])} title={row.welcome_error ?? undefined}>
              {w.text}
            </p>
          ) : null
        })()}
        </div>
      ),
    },
    {
      key: "is_inactive",
      header: "Activity",
      sortable: true,
      sortKey: "last_active",
      firstDir: "desc",
      render: (row) => (
        <span
          className={cn(
            "text-sm whitespace-nowrap",
            row.is_inactive ? "text-danger" : "text-success"
          )}
        >
          {formatLastActive(row.last_active)}
        </span>
      ),
    },
    {
      key: "is_active",
      header: "Account",
      sortable: true,
      render: (row) => (
        <Badge
          variant="outline"
          className={cn(
            "text-xs",
            row.is_active
              ? "bg-success/20 text-success border-success/30"
              : "bg-danger/20 text-danger border-danger/30"
          )}
        >
          {row.is_active ? "Enabled" : "Disabled"}
        </Badge>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif text-foreground">Students</h1>
          <p className="text-muted-foreground mt-1">Manage students across all colleges</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="border-border text-muted-foreground hover:text-foreground hover:bg-secondary/80"
            onClick={() => downloadSampleCsv(true)}
            title="Download sample CSV template"
          >
            <Download className="h-4 w-4 mr-2" />
            Sample CSV
          </Button>
          <Button
            variant="outline"
            className="border-primary/30 text-primary hover:bg-primary/10"
            onClick={() => setIsBulkModalOpen(true)}
          >
            <Upload className="h-4 w-4 mr-2" />
            Bulk Upload CSV
          </Button>
          <Button
            className="bg-primary hover:brightness-110 text-primary-foreground"
            onClick={() => setIsCreateOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Student
          </Button>
        </div>
      </div>

      {/* Filters */}
      <GlassCard className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect
            label="Colleges" value={collegeFilter} onChange={pickCollege} className="w-64"
            options={colleges.map((c) => ({ value: String(c.id), label: c.name }))}
          />
          <FilterSelect
            label="Branches" value={branchFilter} onChange={(v) => { setBranchFilter(v); setPage(1) }}
            options={withCurrent(branchNames, branchFilter === "all" ? null : branchFilter).map((b) => ({ value: b, label: b }))}
          />
          <FilterSelect
            label="Sections" value={sectionFilter} onChange={(v) => { setSectionFilter(v); setPage(1) }}
            options={options.sections.map((x) => ({ value: x, label: `Section ${x}` }))}
          />
          <FilterSelect
            label="Passout Years" value={yearFilter} onChange={(v) => { setYearFilter(v); setPage(1) }}
            options={options.passout_years.map((y) => ({ value: String(y), label: String(y) }))}
          />
          <FilterSelect
            label="Statuses" value={statusFilter} onChange={(v) => { setStatusFilter(v); setPage(1) }} className="w-52"
            options={STATUS_OPTIONS}
          />
          {hasFilters && (
            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => { pickCollege("all"); setStatusFilter("all") }}>
              <X className="h-4 w-4 mr-1" /> Clear filters
            </Button>
          )}
        </div>
      </GlassCard>

      {/* Table */}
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
            page, pages, total, pageSize,
            onPageChange: setPage,
            onPageSizeChange: (n) => { setPageSize(n); setPage(1) },
            sort,
            onSortChange: (next) => { setSort(next); setPage(1) },
            onSearchChange: setSearchInput,
          }}
          actions={(row) => (
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                disabled={actionLoading === row.id}
                className="h-7 px-2 text-muted-foreground hover:text-primary"
                onClick={() => setEditing(row)}
                title="Edit student / move college"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              {!row.onboarded && row.is_active && (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={actionLoading === row.id}
                  className="h-7 px-2 text-muted-foreground hover:text-warning"
                  onClick={() => handleResendLogin(row)}
                  title="Resend login details"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                </Button>
              )}
              {row.is_active ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={actionLoading === row.id}
                  className="h-7 px-2 text-muted-foreground hover:text-warning"
                  onClick={() => setConfirm({ type: "deactivate", student: row })}
                  title="Deactivate student"
                >
                  <UserX className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={actionLoading === row.id}
                  className="h-7 px-2 text-muted-foreground hover:text-success"
                  onClick={() => setConfirm({ type: "activate", student: row })}
                  title="Activate student"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                disabled={actionLoading === row.id}
                className="h-7 px-2 text-muted-foreground hover:text-danger"
                onClick={() => setConfirm({ type: "delete", student: row })}
                title="Delete student"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        />
      </GlassCard>

      {/* Confirmation Dialog */}
      <AlertDialog open={!!confirm} onOpenChange={(open) => { if (!open) setConfirm(null) }}>
        <AlertDialogContent className="bg-secondary border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">{confirmConfig?.title}</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              {confirmConfig?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-transparent border-border text-foreground hover:bg-secondary/80">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className={confirmConfig?.actionClass}
              onClick={handleConfirmedAction}
            >
              {confirmConfig?.actionLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <EditStudentDialog
        student={editing}
        colleges={colleges}
        onClose={() => setEditing(null)}
        onSaved={fetchStudents}
      />

      {/* Create Student Modal */}
      <ModalForm
        title="Create Student"
        description="Enter the basics — the student will complete their profile during onboarding."
        isOpen={isCreateOpen}
        onClose={() => { setIsCreateOpen(false); setSelectedCollegeId(""); setSelectedBranch(""); setSelectedSection(""); setSelectedPassoutYear("") }}
        onSubmit={handleCreate}
        isLoading={isSubmitting}
        submitLabel="Create & Send Welcome Email"
      >
        <div className="space-y-4">
          {/* Name + Email */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-foreground">Full Name <span className="text-destructive">*</span></Label>
              <Input name="name" placeholder="Rahul Kumar" className="bg-secondary/50 border-border text-foreground" required />
            </div>
            <div className="space-y-1.5">
              <Label className="text-foreground">Email <span className="text-destructive">*</span></Label>
              <Input name="email" type="email" placeholder="student@college.edu" className="bg-secondary/50 border-border text-foreground" required />
            </div>
          </div>

          {/* College first — the branch list is the college's own */}
          <div className="space-y-1.5">
            <Label className="text-foreground">College <span className="text-destructive">*</span></Label>
            <Select value={selectedCollegeId} onValueChange={(v) => { setSelectedCollegeId(v); setSelectedBranch("") }}>
              <SelectTrigger className="bg-secondary/50 border-border text-foreground">
                <SelectValue placeholder="Select college" />
              </SelectTrigger>
              <SelectContent>
                {colleges.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Roll Number + Branch */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-foreground">Roll Number <span className="text-destructive">*</span></Label>
              <Input name="roll_number" placeholder="21CS001" className="bg-secondary/50 border-border text-foreground" required />
            </div>
            <div className="space-y-1.5">
              <Label className="text-foreground">Branch <span className="text-destructive">*</span></Label>
              <BranchSelect
                key={selectedCollegeId || "none"}
                value={selectedBranch}
                onChange={setSelectedBranch}
                collegeId={selectedCollegeId ? Number(selectedCollegeId) : null}
                needsCollege
                allowNew
                className="bg-secondary/50 border-border text-foreground"
              />
            </div>
          </div>

          {/* Section + Passout Year */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-foreground">Section <span className="text-destructive">*</span></Label>
              <Select value={selectedSection} onValueChange={setSelectedSection}>
                <SelectTrigger className="bg-secondary/50 border-border text-foreground">
                  <SelectValue placeholder="Select section" />
                </SelectTrigger>
                <SelectContent>
                  {["A", "B", "C", "D", "E", "F"].map((s) => (
                    <SelectItem key={s} value={s}>Section {s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-foreground">Passout Year <span className="text-destructive">*</span></Label>
              <Select value={selectedPassoutYear} onValueChange={setSelectedPassoutYear}>
                <SelectTrigger className="bg-secondary/50 border-border text-foreground">
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  {["2025", "2026", "2027", "2028", "2029"].map((y) => (
                    <SelectItem key={y} value={y}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Info note */}
          <div className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl bg-primary/8 border border-primary/20 text-xs text-muted-foreground">
            <span className="text-primary mt-0.5">ℹ️</span>
            <span>Profile photo, DOB, phone, LinkedIn and GitHub will be set by the student during onboarding. Password is set on first login.</span>
          </div>
        </div>
      </ModalForm>

      {isBulkModalOpen && (
        <BulkUploadDialog
          url="/super-admin/students/bulk-upload"
          onClose={() => setIsBulkModalOpen(false)}
          onUploaded={fetchStudents}
        />
      )}
    </div>
  )
}
